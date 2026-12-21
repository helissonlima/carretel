import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { beforeEach, describe, expect, it } from 'vitest';

process.env.DATABASE_PATH = join(mkdtempSync(join(tmpdir(), 'carretel-venda-')), 'teste.sqlite');

const { db, schema } = await import('$lib/server/db');
migrate(db, { migrationsFolder: './drizzle' });
const config = (await import('./config/+page.server')).actions;

type Retorno = { status?: number; data?: { campo?: string; erro?: string }; sucesso?: boolean };

async function salvar(campos: Record<string, string>): Promise<Retorno> {
	const corpo = new FormData();
	for (const [k, v] of Object.entries(campos)) corpo.set(k, v);
	const request = new Request('http://localhost/config?/salvarVenda', {
		method: 'POST',
		body: corpo
	});
	return (await config.salvarVenda!({ request } as never)) as Retorno;
}
const lida = () => db.select().from(schema.config).get()!;

beforeEach(() => {
	db.delete(schema.config).run();
	db.insert(schema.config).values({ id: 1 }).run();
});

describe('/config ?/salvarVenda', () => {
	it('grava margem, taxa, imposto e valor da hora com vírgula e %', async () => {
		const r = await salvar({ margem: '120', taxaVenda: '16,5%', imposto: '6', valorHora: '35,00' });
		expect(r.sucesso).toBe(true);
		expect(lida()).toMatchObject({
			margemPct: 120,
			taxaVendaPct: 16.5,
			impostoPct: 6,
			valorHoraCents: 3500
		});
	});

	it('padrões: margem de 100% e sem taxas', () => {
		expect(lida()).toMatchObject({
			margemPct: 100,
			taxaVendaPct: 0,
			impostoPct: 0,
			valorHoraCents: 0
		});
	});

	it('recusa taxa e imposto que somam 100% ou mais, sem gravar', async () => {
		const r = await salvar({ margem: '50', taxaVenda: '60', imposto: '40', valorHora: '' });
		expect(r.status).toBe(400);
		expect(r.data?.campo).toBe('imposto');
		expect(lida().taxaVendaPct).toBe(0);
	});

	it.each([
		['margem', '-5'],
		['taxaVenda', '100'],
		['valorHora', 'abc']
	])('recusa %s inválido (%s)', async (campo, valor) => {
		const r = await salvar({
			margem: '100',
			taxaVenda: '0',
			imposto: '0',
			valorHora: '',
			[campo]: valor
		});
		expect(r.status).toBe(400);
		expect(r.data?.campo).toBe(campo);
	});
});
