import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { beforeEach, describe, expect, it } from 'vitest';

process.env.DATABASE_PATH = join(mkdtempSync(join(tmpdir(), 'carretel-pedidos-')), 'teste.sqlite');

const { db, schema } = await import('$lib/server/db');
migrate(db, { migrationsFolder: './drizzle' });
const { registrarImpressao } = await import('$lib/server/repo');
const lista = (await import('./pedidos/+page.server')).actions;
const detalhe = (await import('./pedidos/[id]/+page.server')).actions;

type Retorno = {
	status?: number;
	location?: string;
	data?: { erro?: string; campo?: string };
	redirecionou?: boolean;
	sucesso?: boolean;
};

async function chamar(
	action: (ev: never) => unknown,
	campos: Record<string, string | string[]>,
	params: Record<string, string> = {}
): Promise<Retorno> {
	const corpo = new FormData();
	for (const [k, v] of Object.entries(campos)) {
		for (const x of Array.isArray(v) ? v : [v]) corpo.append(k, x);
	}
	const request = new Request('http://localhost/pedidos', { method: 'POST', body: corpo });
	try {
		return (await action({ request, params } as never)) as Retorno;
	} catch (e) {
		if (e && typeof e === 'object' && 'location' in e)
			return { redirecionou: true, ...(e as object) };
		throw e;
	}
}

let impressaoId: number;
beforeEach(() => {
	db.delete(schema.impressao).run();
	db.delete(schema.pedido).run();
	db.delete(schema.rolo).run();
	db.delete(schema.impressora).run();
	const imp = db.insert(schema.impressora).values({ nome: 'A1', modelo: 'A1' }).returning().get();
	const rol = db
		.insert(schema.rolo)
		.values({
			codigo: 'X-1',
			marca: 'X',
			material: 'PLA',
			cor: 'Azul',
			precoPagoCents: 10000,
			pesoLiquidoInicialG: 1000
		})
		.returning()
		.get();
	impressaoId = registrarImpressao(db, {
		nomeLivre: 'chaveiro',
		impressoraId: imp.id,
		roloId: rol.id,
		inicioEm: Date.now(),
		duracaoS: 0,
		gramas: 50,
		status: 'sucesso',
		finalidade: 'outro',
		origem: 'manual'
	}).id;
});

describe('pedidos pelas telas', () => {
	it('criar leva para o pedido; preço em branco fica a combinar', async () => {
		const r = await chamar(lista.criar!, {
			cliente: 'Ana',
			descricao: 'chaveiros',
			preco: '',
			status: 'aberto'
		});
		expect(r.redirecionou).toBe(true);
		const ped = db.select().from(schema.pedido).get()!;
		expect(r.location).toBe(`/pedidos/${ped.id}`);
		expect(ped).toMatchObject({ cliente: 'Ana', precoCobradoCents: null, status: 'aberto' });
	});

	it('recusa pedido sem cliente e preço inválido, com o campo marcado', async () => {
		expect((await chamar(lista.criar!, { cliente: ' ' })).data?.campo).toBe('cliente');
		expect((await chamar(lista.criar!, { cliente: 'Ana', preco: 'abc' })).data?.campo).toBe(
			'preco'
		);
		expect(db.select().from(schema.pedido).all()).toHaveLength(0);
	});

	it('vincular, desvincular e excluir com confirmação', async () => {
		await chamar(lista.criar!, { cliente: 'Ana', preco: '30,00' });
		const id = String(db.select().from(schema.pedido).get()!.id);
		expect(
			(await chamar(detalhe.vincular!, { impressao: [String(impressaoId)] }, { id })).sucesso
		).toBe(true);
		expect(db.select().from(schema.impressao).get()!.pedidoId).toBe(Number(id));
		expect(
			(await chamar(detalhe.desvincular!, { impressao: String(impressaoId) }, { id })).sucesso
		).toBe(true);
		expect(db.select().from(schema.impressao).get()!.pedidoId).toBeNull();
		expect((await chamar(detalhe.excluir!, {}, { id })).status).toBe(400);
		expect((await chamar(detalhe.excluir!, { confirmar: '1' }, { id })).redirecionou).toBe(true);
		expect(db.select().from(schema.pedido).all()).toHaveLength(0);
	});

	it('editar muda a situação e marca a entrega', async () => {
		await chamar(lista.criar!, { cliente: 'Ana' });
		const id = String(db.select().from(schema.pedido).get()!.id);
		await chamar(detalhe.editar!, { cliente: 'Ana', preco: '40', status: 'entregue' }, { id });
		const ped = db.select().from(schema.pedido).get()!;
		expect(ped).toMatchObject({ status: 'entregue', precoCobradoCents: 4000 });
		expect(ped.entregueEm).not.toBeNull();
		expect(
			(await chamar(detalhe.editar!, { cliente: 'Ana', status: 'perdido' }, { id })).data?.campo
		).toBe('status');
	});
});
