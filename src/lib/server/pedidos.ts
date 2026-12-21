import { and, desc, eq, inArray, isNull } from 'drizzle-orm';
import { contaDoPedido } from '$lib/pedido';
import * as schema from './db/schema';
import { emTransacao, lerConfig, type Db } from './repo';

export type StatusPedido = (typeof schema.pedido.$inferSelect)['status'];
export const STATUS_PEDIDO = ['aberto', 'entregue', 'cancelado'] as const;

export type ResultadoPedido = { ok: true; id?: number } | { ok: false; erro: string };

export interface DadosPedido {
	cliente: string;
	descricao: string | null;
	precoCobradoCents: number | null;
	status: StatusPedido;
	observacoes: string | null;
}

/** As colunas de custo que a conta do pedido soma. */
const colunasDaConta = {
	id: schema.impressao.id,
	pedidoId: schema.impressao.pedidoId,
	nomeLivre: schema.impressao.nomeLivre,
	inicioEm: schema.impressao.inicioEm,
	status: schema.impressao.status,
	gramas: schema.impressao.gramas,
	unidades: schema.impressao.unidades,
	custoTotalCents: schema.impressao.custoTotalCents,
	custoMaoDeObraCents: schema.impressao.custoMaoDeObraCents,
	custoInsumosCents: schema.impressao.custoInsumosCents
};

function configDeVenda(db: Db) {
	const cfg = lerConfig(db);
	return { margemPct: cfg.margemPct, taxaVendaPct: cfg.taxaVendaPct, impostoPct: cfg.impostoPct };
}

export function criarPedido(db: Db, dados: DadosPedido): ResultadoPedido {
	const linha = db
		.insert(schema.pedido)
		.values({ ...dados, entregueEm: dados.status === 'entregue' ? new Date() : null })
		.returning({ id: schema.pedido.id })
		.get();
	return { ok: true, id: linha.id };
}

export function editarPedido(db: Db, id: number, dados: DadosPedido): ResultadoPedido {
	const atual = db.select().from(schema.pedido).where(eq(schema.pedido.id, id)).get();
	if (!atual) return { ok: false, erro: 'pedido não encontrado' };
	// A data de entrega é a da primeira vez que o pedido virou "entregue";
	// sair de "entregue" a apaga.
	const entregueEm = dados.status === 'entregue' ? (atual.entregueEm ?? new Date()) : null;
	db.update(schema.pedido)
		.set({ ...dados, entregueEm })
		.where(eq(schema.pedido.id, id))
		.run();
	return { ok: true, id };
}

/** Apaga o pedido e solta as impressões dele, que continuam no histórico. */
export function excluirPedido(db: Db, id: number): ResultadoPedido {
	const atual = db
		.select({ id: schema.pedido.id })
		.from(schema.pedido)
		.where(eq(schema.pedido.id, id))
		.get();
	if (!atual) return { ok: false, erro: 'pedido não encontrado' };
	emTransacao(db, () => {
		db.update(schema.impressao)
			.set({ pedidoId: null })
			.where(eq(schema.impressao.pedidoId, id))
			.run();
		db.delete(schema.pedido).where(eq(schema.pedido.id, id)).run();
	});
	return { ok: true };
}

/**
 * Liga impressões a um pedido. Uma impressão pertence a um pedido só: as que
 * já estão em OUTRO pedido são recusadas em vez de mudarem de dono em silêncio.
 */
export function vincularImpressoes(db: Db, pedidoId: number, ids: number[]): ResultadoPedido {
	if (ids.length === 0) return { ok: false, erro: 'escolha ao menos uma impressão' };
	const ped = db
		.select({ id: schema.pedido.id })
		.from(schema.pedido)
		.where(eq(schema.pedido.id, pedidoId))
		.get();
	if (!ped) return { ok: false, erro: 'pedido não encontrado' };
	const linhas = db
		.select({ id: schema.impressao.id, pedidoId: schema.impressao.pedidoId })
		.from(schema.impressao)
		.where(inArray(schema.impressao.id, ids))
		.all();
	if (linhas.length !== new Set(ids).size) return { ok: false, erro: 'impressão não encontrada' };
	if (linhas.some((l) => l.pedidoId !== null && l.pedidoId !== pedidoId)) {
		return { ok: false, erro: 'uma das impressões já está em outro pedido; tire-a de lá antes' };
	}
	db.update(schema.impressao).set({ pedidoId }).where(inArray(schema.impressao.id, ids)).run();
	return { ok: true, id: pedidoId };
}

export function desvincularImpressao(
	db: Db,
	pedidoId: number,
	impressaoId: number
): ResultadoPedido {
	const r = db
		.update(schema.impressao)
		.set({ pedidoId: null })
		.where(and(eq(schema.impressao.id, impressaoId), eq(schema.impressao.pedidoId, pedidoId)))
		.run();
	if (r.changes === 0) return { ok: false, erro: 'a impressão não está neste pedido' };
	return { ok: true, id: pedidoId };
}

/** Todos os pedidos, mais recentes primeiro, cada um com a sua conta. */
export function listarPedidos(db: Db) {
	const cfg = configDeVenda(db);
	const pedidos = db
		.select()
		.from(schema.pedido)
		.orderBy(desc(schema.pedido.criadoEm), desc(schema.pedido.id))
		.all();
	const impressoes = db
		.select(colunasDaConta)
		.from(schema.impressao)
		.where(inArray(schema.impressao.pedidoId, pedidos.map((p) => p.id).concat(-1)))
		.all();
	return pedidos.map((p) => {
		const dele = impressoes.filter((i) => i.pedidoId === p.id);
		return { ...p, impressoes: dele.length, conta: contaDoPedido(dele, p.precoCobradoCents, cfg) };
	});
}

/** Um pedido com as impressões dele e a conta; `null` se não existe. */
export function lerPedido(db: Db, id: number) {
	const ped = db.select().from(schema.pedido).where(eq(schema.pedido.id, id)).get();
	if (!ped) return null;
	const cfg = configDeVenda(db);
	const impressoes = db
		.select(colunasDaConta)
		.from(schema.impressao)
		.where(eq(schema.impressao.pedidoId, id))
		.orderBy(desc(schema.impressao.inicioEm))
		.all();
	return {
		pedido: ped,
		impressoes,
		conta: contaDoPedido(impressoes, ped.precoCobradoCents, cfg),
		venda: cfg
	};
}

/** Impressões ainda sem pedido, as mais recentes, para ligar a um pedido. */
export function impressoesSemPedido(db: Db, limite = 60) {
	return db
		.select(colunasDaConta)
		.from(schema.impressao)
		.where(isNull(schema.impressao.pedidoId))
		.orderBy(desc(schema.impressao.inicioEm))
		.limit(limite)
		.all();
}
