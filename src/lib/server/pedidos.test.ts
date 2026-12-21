import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { beforeEach, describe, expect, it } from 'vitest';
import * as schema from './db/schema';
import {
	criarPedido,
	desvincularImpressao,
	editarPedido,
	excluirPedido,
	impressoesSemPedido,
	lerPedido,
	listarPedidos,
	vincularImpressoes
} from './pedidos';
import { registrarImpressao } from './repo';

function montar() {
	const sqlite = new Database(':memory:');
	sqlite.pragma('foreign_keys = ON');
	const db = drizzle(sqlite, { schema });
	migrate(db, { migrationsFolder: './drizzle' });
	db.insert(schema.config).values({ id: 1, tarifaKwhCents: 0, taxaVendaPct: 10 }).run();
	const imp = db.insert(schema.impressora).values({ nome: 'A1', modelo: 'A1' }).returning().get();
	const rol = db
		.insert(schema.rolo)
		.values({
			codigo: 'PLA-01',
			marca: 'X',
			material: 'PLA',
			cor: 'Preto',
			precoPagoCents: 10000,
			pesoLiquidoInicialG: 1000
		})
		.returning()
		.get();
	const imprimir = (gramas: number, extra = {}) =>
		registrarImpressao(db, {
			nomeLivre: 'peça',
			impressoraId: imp.id,
			roloId: rol.id,
			inicioEm: Date.now(),
			duracaoS: 0,
			gramas,
			status: 'sucesso',
			finalidade: 'outro',
			origem: 'manual',
			...extra
		});
	return { db, imprimir };
}

let ctx: ReturnType<typeof montar>;
beforeEach(() => {
	ctx = montar();
});

const dados = (extra = {}) => ({
	cliente: 'Ana',
	descricao: '10 chaveiros',
	precoCobradoCents: 5000,
	status: 'aberto' as const,
	observacoes: null,
	...extra
});

describe('pedidos', () => {
	it('liga impressões e soma o custo completo delas', () => {
		const a = ctx.imprimir(100, { custoInsumosCents: 300, unidades: 5 }); // 1000 de filamento
		const b = ctx.imprimir(50, { unidades: 5 }); // 500
		const { id } = criarPedido(ctx.db, dados()) as { id: number };
		expect(vincularImpressoes(ctx.db, id, [a.id, b.id]).ok).toBe(true);
		const lido = lerPedido(ctx.db, id)!;
		expect(lido.impressoes).toHaveLength(2);
		expect(lido.conta).toMatchObject({
			custoCents: 1800,
			unidades: 10,
			taxasCents: 500,
			lucroCents: 2700
		});
		expect(impressoesSemPedido(ctx.db)).toHaveLength(0);
	});

	it('não muda uma impressão de pedido em silêncio', () => {
		const a = ctx.imprimir(10);
		const p1 = criarPedido(ctx.db, dados()) as { id: number };
		const p2 = criarPedido(ctx.db, dados({ cliente: 'Bruno' })) as { id: number };
		vincularImpressoes(ctx.db, p1.id, [a.id]);
		expect(vincularImpressoes(ctx.db, p2.id, [a.id]).ok).toBe(false);
		expect(desvincularImpressao(ctx.db, p1.id, a.id).ok).toBe(true);
		expect(vincularImpressoes(ctx.db, p2.id, [a.id]).ok).toBe(true);
	});

	it('excluir o pedido solta as impressões, que continuam no histórico', () => {
		const a = ctx.imprimir(10);
		const p = criarPedido(ctx.db, dados()) as { id: number };
		vincularImpressoes(ctx.db, p.id, [a.id]);
		expect(excluirPedido(ctx.db, p.id).ok).toBe(true);
		const linha = ctx.db.select().from(schema.impressao).get()!;
		expect(linha.pedidoId).toBeNull();
		expect(listarPedidos(ctx.db)).toHaveLength(0);
	});

	it('marca a data de entrega na primeira vez e a apaga ao reabrir', () => {
		const p = criarPedido(ctx.db, dados()) as { id: number };
		editarPedido(ctx.db, p.id, dados({ status: 'entregue' }));
		const entregue = lerPedido(ctx.db, p.id)!.pedido.entregueEm;
		expect(entregue).not.toBeNull();
		editarPedido(ctx.db, p.id, dados({ status: 'entregue', cliente: 'Ana Maria' }));
		expect(lerPedido(ctx.db, p.id)!.pedido.entregueEm?.getTime()).toBe(entregue!.getTime());
		editarPedido(ctx.db, p.id, dados({ status: 'aberto' }));
		expect(lerPedido(ctx.db, p.id)!.pedido.entregueEm).toBeNull();
	});

	it('sem preço cobrado, mostra só o sugerido', () => {
		const a = ctx.imprimir(100);
		const p = criarPedido(ctx.db, dados({ precoCobradoCents: null })) as { id: number };
		vincularImpressoes(ctx.db, p.id, [a.id]);
		expect(lerPedido(ctx.db, p.id)!.conta).toMatchObject({
			custoCents: 1000,
			lucroCents: null,
			sugeridoCents: 2223
		});
	});
});
