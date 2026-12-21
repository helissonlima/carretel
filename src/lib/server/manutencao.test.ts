import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { beforeEach, describe, expect, it } from 'vitest';
import * as schema from './db/schema';
import {
	excluirManutencao,
	listarManutencoes,
	registrarManutencao,
	resumoDasManutencoes
} from './manutencao';
import { colunasDeCusto, registrarImpressao } from './repo';

const INICIO = 1_754_700_000_000;

function montar() {
	const sqlite = new Database(':memory:');
	sqlite.pragma('foreign_keys = ON');
	const db = drizzle(sqlite, { schema });
	migrate(db, { migrationsFolder: './drizzle' });
	db.insert(schema.config).values({ id: 1, tarifaKwhCents: 95 }).run();

	const [imp] = db
		.insert(schema.impressora)
		.values({
			nome: 'A1',
			modelo: 'A1',
			precoCompraCents: 250000,
			vidaUtilHoras: 5000,
			potenciaMediaW: 100
		})
		.returning()
		.all();
	const [rol] = db
		.insert(schema.rolo)
		.values({
			codigo: 'PLA-PRETO-01',
			marca: 'Bambu',
			material: 'PLA',
			cor: 'Preto',
			precoPagoCents: 12000,
			pesoLiquidoInicialG: 1000
		})
		.returning()
		.all();
	return { db, impressoraId: imp.id, roloId: rol.id };
}

type Ctx = ReturnType<typeof montar>;
let ctx: Ctx;

function imprimir(horas: number, inicio = INICIO) {
	return registrarImpressao(ctx.db, {
		nomeLivre: 'peça',
		impressoraId: ctx.impressoraId,
		roloId: ctx.roloId,
		inicioEm: inicio,
		fimEm: inicio + horas * 3_600_000,
		duracaoS: horas * 3600,
		gramas: 50,
		status: 'sucesso',
		finalidade: 'estudio',
		origem: 'manual'
	});
}

beforeEach(() => {
	ctx = montar();
});

describe('registrarManutencao', () => {
	it('grava o horímetro da máquina no momento do registro', () => {
		imprimir(3);
		imprimir(1.5, INICIO + 10 * 3_600_000);

		const r = registrarManutencao(ctx.db, {
			impressoraId: ctx.impressoraId,
			tipo: 'bico',
			descricao: '  bico 0,4 trocado ',
			custoCents: 2500
		});
		expect(r.ok).toBe(true);

		const [m] = listarManutencoes(ctx.db, ctx.impressoraId);
		expect(m.horimetroHoras).toBeCloseTo(4.5);
		expect(m.tipo).toBe('bico');
		expect(m.descricao).toBe('bico 0,4 trocado');
		expect(m.custoCents).toBe(2500);
		// Sem data informada, agora.
		expect(Math.abs(m.dataEm.getTime() - Date.now())).toBeLessThan(5000);
	});

	it('descrição em branco vira nulo e a data informada é respeitada', () => {
		const r = registrarManutencao(ctx.db, {
			impressoraId: ctx.impressoraId,
			tipo: 'lubrificacao',
			descricao: '   ',
			custoCents: 1000,
			dataEm: INICIO
		});
		expect(r.ok).toBe(true);
		const [m] = listarManutencoes(ctx.db, ctx.impressoraId);
		expect(m.descricao).toBeNull();
		expect(m.dataEm.getTime()).toBe(INICIO);
		expect(m.horimetroHoras).toBe(0);
	});

	it('recusa impressora inexistente', () => {
		const r = registrarManutencao(ctx.db, {
			impressoraId: 9999,
			tipo: 'bico',
			custoCents: 2500
		});
		expect(r).toEqual({ ok: false, erro: 'impressora não encontrada' });
		expect(ctx.db.select().from(schema.manutencao).all()).toHaveLength(0);
	});

	it('recusa tipo fora da lista e custo zero ou fracionário', () => {
		const base = { impressoraId: ctx.impressoraId, custoCents: 100 };
		expect(registrarManutencao(ctx.db, { ...base, tipo: 'xyz' })).toMatchObject({
			ok: false,
			campo: 'tipo'
		});
		expect(registrarManutencao(ctx.db, { ...base, tipo: 'bico', custoCents: 0 })).toMatchObject({
			ok: false,
			campo: 'custo'
		});
		expect(registrarManutencao(ctx.db, { ...base, tipo: 'bico', custoCents: 1.5 })).toMatchObject({
			ok: false,
			campo: 'custo'
		});
		expect(ctx.db.select().from(schema.manutencao).all()).toHaveLength(0);
	});
});

describe('listarManutencoes e resumo', () => {
	it('lista da mais recente para a mais antiga e resume por máquina', () => {
		registrarManutencao(ctx.db, {
			impressoraId: ctx.impressoraId,
			tipo: 'placa',
			custoCents: 6000,
			dataEm: INICIO
		});
		registrarManutencao(ctx.db, {
			impressoraId: ctx.impressoraId,
			tipo: 'bico',
			custoCents: 2500,
			dataEm: INICIO + 86_400_000
		});

		expect(listarManutencoes(ctx.db, ctx.impressoraId).map((m) => m.tipo)).toEqual([
			'bico',
			'placa'
		]);
		expect(resumoDasManutencoes(ctx.db).get(ctx.impressoraId)).toEqual({
			quantidade: 2,
			totalCents: 8500
		});
	});
});

describe('excluirManutencao', () => {
	it('apaga e devolve a máquina; id inexistente é recusado', () => {
		const r = registrarManutencao(ctx.db, {
			impressoraId: ctx.impressoraId,
			tipo: 'correia',
			custoCents: 3000
		});
		if (!r.ok) throw new Error(r.erro);

		expect(excluirManutencao(ctx.db, r.id)).toEqual({ ok: true, impressoraId: ctx.impressoraId });
		expect(listarManutencoes(ctx.db, ctx.impressoraId)).toHaveLength(0);
		expect(excluirManutencao(ctx.db, r.id)).toEqual({
			ok: false,
			erro: 'manutenção não encontrada'
		});
	});
});

describe('efeito no custo das impressões', () => {
	it('a impressão registrada DEPOIS leva parcela de manutenção; a anterior não muda', () => {
		const antes = imprimir(10);
		expect(antes.custoManutencaoCents).toBe(0);

		registrarManutencao(ctx.db, {
			impressoraId: ctx.impressoraId,
			tipo: 'bico',
			custoCents: 2500
		});

		const depois = imprimir(5, INICIO + 20 * 3_600_000);
		// R$ 25,00 rateados por no mínimo 100 h: 25 centavos por hora, 5 h.
		expect(depois.custoManutencaoCents).toBe(125);
		expect(depois.custoManutencaoCents).toBeGreaterThan(0);

		// A prévia do custo de hoje vê a mesma parcela.
		const previa = colunasDeCusto(ctx.db, {
			impressoraId: ctx.impressoraId,
			roloId: ctx.roloId,
			gramas: 50,
			duracaoS: 5 * 3600
		});
		expect(previa?.custoManutencaoCents).toBeGreaterThan(0);

		// O custo congelado da impressão anterior fica como estava.
		const linhaAntes = ctx.db
			.select()
			.from(schema.impressao)
			.all()
			.find((i) => i.id === antes.id);
		expect(linhaAntes?.custoManutencaoCents).toBe(0);
	});
});
