/**
 * Actions de manutenção de /impressoras: registrar (com erro por campo e eco do
 * digitado) e excluir (só com a confirmação atravessada), e a folha montada pelo
 * `load` a partir de `?manutencao=<id>`.
 */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { beforeEach, describe, expect, it } from 'vitest';

// O módulo de banco resolve o arquivo na carga, então o caminho precisa estar
// no ambiente ANTES do import.
process.env.DATABASE_PATH = join(
	mkdtempSync(join(tmpdir(), 'carretel-manutencao-')),
	'teste.sqlite'
);

const { db, schema } = await import('$lib/server/db');
migrate(db, { migrationsFolder: './drizzle' });

const { registrarImpressao } = await import('$lib/server/repo');
const pagina = await import('./impressoras/+page.server');
const { actions } = pagina;

let impressoraId: number;
let roloId: number;

beforeEach(() => {
	db.delete(schema.impressao).run();
	db.delete(schema.afericao).run();
	db.delete(schema.manutencao).run();
	db.delete(schema.rolo).run();
	db.delete(schema.impressora).run();
	db.delete(schema.config).run();
	db.insert(schema.config).values({ id: 1, tarifaKwhCents: 95 }).run();

	impressoraId = db
		.insert(schema.impressora)
		.values({
			nome: 'A1',
			modelo: 'A1',
			precoCompraCents: 250000,
			vidaUtilHoras: 5000,
			potenciaMediaW: 100
		})
		.returning()
		.get().id;
	roloId = db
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
		.get().id;
	registrarImpressao(db, {
		nomeLivre: 'peça',
		impressoraId,
		roloId,
		inicioEm: 1_754_700_000_000,
		fimEm: 1_754_707_200_000,
		duracaoS: 7200,
		gramas: 50,
		status: 'sucesso',
		finalidade: 'estudio',
		origem: 'manual'
	});
});

function evento(campos: Record<string, string>) {
	const corpo = new FormData();
	for (const [chave, valor] of Object.entries(campos)) corpo.set(chave, valor);
	return { request: new Request('http://localhost/', { method: 'POST', body: corpo }) } as never;
}

type Retorno = {
	status?: number;
	location?: string;
	data?: {
		erro?: string;
		campo?: string;
		manutencaoDe?: number;
		valores?: Record<string, string>;
	};
	manutencaoRegistrada?: boolean;
};

async function chamar(
	action: (ev: never) => unknown,
	campos: Record<string, string>
): Promise<Retorno> {
	try {
		return (await action(evento(campos))) as Retorno;
	} catch (e) {
		// `redirect()` sobe como objeto, não como erro de verdade.
		if (e && typeof e === 'object' && 'status' in e && 'location' in e) return e as Retorno;
		throw e;
	}
}

const manutencoes = () => db.select().from(schema.manutencao).all();

describe('/impressoras ?/registrarManutencao', () => {
	it('grava com o horímetro atual e a data informada', async () => {
		const r = await chamar(actions.registrarManutencao, {
			id: String(impressoraId),
			tipo: 'bico',
			descricao: 'bico 0,4',
			custo: '25,00',
			dataEm: '2026-12-01T10:30'
		});
		expect(r.manutencaoRegistrada).toBe(true);
		const [m] = manutencoes();
		expect(m.custoCents).toBe(2500);
		expect(m.horimetroHoras).toBeCloseTo(2);
		expect(m.descricao).toBe('bico 0,4');
		expect(m.dataEm.getTime()).toBe(new Date('2026-12-01T10:30').getTime());
	});

	it.each([
		['', 'informe o custo'],
		['abc', 'custo inválido'],
		['0,00', 'maior que zero'],
		['-5', 'custo inválido']
	])('custo "%s" é recusado no campo, com o digitado de volta', async (custo, trecho) => {
		const r = await chamar(actions.registrarManutencao, {
			id: String(impressoraId),
			tipo: 'placa',
			descricao: 'placa PEI',
			custo,
			dataEm: ''
		});
		expect(r.status).toBe(400);
		expect(r.data?.campo).toBe('custo');
		expect(r.data?.erro).toContain(trecho);
		expect(r.data?.manutencaoDe).toBe(impressoraId);
		expect(r.data?.valores).toEqual({ tipo: 'placa', descricao: 'placa PEI', custo, dataEm: '' });
		expect(manutencoes()).toHaveLength(0);
	});

	it('tipo fora da lista e data malformada são recusados no campo', async () => {
		const tipo = await chamar(actions.registrarManutencao, {
			id: String(impressoraId),
			tipo: 'xyz',
			custo: '10,00'
		});
		expect(tipo.status).toBe(400);
		expect(tipo.data?.campo).toBe('tipo');

		const data = await chamar(actions.registrarManutencao, {
			id: String(impressoraId),
			tipo: 'bico',
			custo: '10,00',
			dataEm: 'ontem'
		});
		expect(data.status).toBe(400);
		expect(data.data?.campo).toBe('dataEm');
		expect(manutencoes()).toHaveLength(0);
	});

	it('impressora inexistente ou id malformado não grava', async () => {
		for (const id of ['9999', 'abc', '']) {
			const r = await chamar(actions.registrarManutencao, { id, tipo: 'bico', custo: '10,00' });
			expect(r.status).toBe(400);
		}
		expect(manutencoes()).toHaveLength(0);
	});
});

describe('/impressoras ?/excluirManutencao', () => {
	async function registrar() {
		await chamar(actions.registrarManutencao, {
			id: String(impressoraId),
			tipo: 'correia',
			custo: '30,00'
		});
		return manutencoes()[0].id;
	}

	it('sem confirmar=1 não apaga', async () => {
		const id = await registrar();
		const r = await chamar(actions.excluirManutencao, { id: String(id) });
		expect(r.status).toBe(400);
		expect(manutencoes()).toHaveLength(1);
	});

	it('confirmada, apaga e volta à folha da máquina', async () => {
		const id = await registrar();
		const r = await chamar(actions.excluirManutencao, { id: String(id), confirmar: '1' });
		expect(r.status).toBe(303);
		expect(r.location).toBe(`/impressoras?manutencao=${impressoraId}`);
		expect(manutencoes()).toHaveLength(0);
	});

	it('id inexistente é recusado', async () => {
		const r = await chamar(actions.excluirManutencao, { id: '9999', confirmar: '1' });
		expect(r.status).toBe(400);
	});
});

describe('/impressoras load com ?manutencao=', () => {
	it('monta a folha e o resumo do cartão', async () => {
		await chamar(actions.registrarManutencao, {
			id: String(impressoraId),
			tipo: 'bico',
			custo: '25,00'
		});
		const [m] = manutencoes();
		const url = new URL(
			`http://localhost/impressoras?manutencao=${impressoraId}&excluirManutencao=${m.id}`
		);
		const dados = (await pagina.load({ url } as never)) as {
			impressoras: { id: number; manutencoes: { quantidade: number; totalCents: number } }[];
			manutencao: { impressoraId: number; lista: { id: number }[]; excluindoId: number | null };
		};
		expect(dados.impressoras[0].manutencoes).toEqual({ quantidade: 1, totalCents: 2500 });
		expect(dados.manutencao.impressoraId).toBe(impressoraId);
		expect(dados.manutencao.lista.map((l) => l.id)).toEqual([m.id]);
		expect(dados.manutencao.excluindoId).toBe(m.id);
	});
});
