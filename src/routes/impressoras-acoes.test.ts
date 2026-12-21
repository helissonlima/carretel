/**
 * Actions de /impressoras com a LISTA de modelos.
 *
 * O formulário passou a mandar o id do catálogo (`bambu-a1-mini`) ou
 * `__outro` + `modeloOutro`, e o que se grava continua sendo o texto do modelo.
 * Também trava a regressão do cadastro em branco: potência e vida útil vazias
 * caem nos valores do modelo escolhido, e só fora do catálogo nos 100 W /
 * 5000 h.
 */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

// O módulo de banco resolve o arquivo na carga, então o caminho precisa estar
// no ambiente ANTES do import.
process.env.DATABASE_PATH = join(
	mkdtempSync(join(tmpdir(), 'carretel-impressoras-')),
	'teste.sqlite'
);

const { db, schema } = await import('$lib/server/db');
migrate(db, { migrationsFolder: './drizzle' });

const { actions } = await import('./impressoras/+page.server');

beforeEach(() => {
	db.delete(schema.impressao).run();
	db.delete(schema.manutencao).run();
	db.delete(schema.impressora).run();
});

function evento(campos: Record<string, string>) {
	const corpo = new FormData();
	for (const [chave, valor] of Object.entries(campos)) corpo.set(chave, valor);
	return { request: new Request('http://localhost/', { method: 'POST', body: corpo }) } as never;
}

type Retorno = {
	status?: number;
	data?: { erro?: string; campo?: string; valores?: Record<string, string> };
	sucesso?: boolean;
};

const chamar = async (action: (ev: never) => unknown, campos: Record<string, string>) =>
	(await action(evento(campos))) as Retorno;

const todas = () => db.select().from(schema.impressora).all();

describe('/impressoras ?/criar com a lista de modelos', () => {
	it('o id do catálogo grava o TEXTO do modelo', async () => {
		const r = await chamar(actions.criar, {
			nome: 'Pequena',
			modelo: 'bambu-a1-mini',
			vidaUtilHoras: '6000',
			potenciaMediaW: '75'
		});
		expect(r.sucesso).toBe(true);
		const [i] = todas();
		expect(i.modelo).toBe('A1 mini');
		expect(i.potenciaMediaW).toBe(75);
		expect(i.vidaUtilHoras).toBe(6000);
	});

	it('"Outro modelo…" grava o texto livre de modeloOutro', async () => {
		const r = await chamar(actions.criar, {
			nome: 'Prusa',
			modelo: '__outro',
			modeloOutro: '  Prusa MK4 ',
			vidaUtilHoras: '',
			potenciaMediaW: ''
		});
		expect(r.sucesso).toBe(true);
		const [i] = todas();
		expect(i.modelo).toBe('Prusa MK4');
		// Fora do catálogo, os padrões do formulário.
		expect(i.potenciaMediaW).toBe(100);
		expect(i.vidaUtilHoras).toBe(5000);
	});

	it('potência e vida útil em branco usam o modelo do catálogo, não 100 W / 5000 h', async () => {
		const r = await chamar(actions.criar, {
			nome: 'Grande',
			modelo: 'bambu-a2l',
			vidaUtilHoras: '',
			potenciaMediaW: ''
		});
		expect(r.sucesso).toBe(true);
		const [i] = todas();
		expect(i.modelo).toBe('A2L');
		expect(i.potenciaMediaW).toBe(150);
		expect(i.vidaUtilHoras).toBe(5000);
	});

	it('aceita o texto do modelo (formulário antigo) e grava a grafia do catálogo', async () => {
		const r = await chamar(actions.criar, { nome: 'Ender', modelo: 'ender 3 s1 pro' });
		expect(r.sucesso).toBe(true);
		expect(todas()[0].modelo).toBe('Ender-3 S1 Pro');
	});

	it('"Outro modelo…" sem texto recusa e aponta o campo livre, com eco', async () => {
		const r = await chamar(actions.criar, {
			nome: 'Sem modelo',
			modelo: '__outro',
			modeloOutro: '   ',
			potenciaMediaW: '87'
		});
		expect(r.status).toBe(400);
		expect(r.data?.campo).toBe('modeloOutro');
		expect(r.data?.valores?.modelo).toBe('__outro');
		expect(r.data?.valores?.potenciaMediaW).toBe('87');
		expect(todas()).toHaveLength(0);
	});

	it('lista sem escolha recusa e aponta a lista', async () => {
		const r = await chamar(actions.criar, { nome: 'Sem modelo', modelo: '' });
		expect(r.status).toBe(400);
		expect(r.data?.campo).toBe('modelo');
		expect(todas()).toHaveLength(0);
	});

	it('erro em outro campo devolve modeloOutro no eco', async () => {
		const r = await chamar(actions.criar, {
			nome: 'Voron',
			modelo: '__outro',
			modeloOutro: 'Voron 2.4',
			preco: 'abc'
		});
		expect(r.status).toBe(400);
		expect(r.data?.valores?.modeloOutro).toBe('Voron 2.4');
	});
});

describe('/impressoras ?/editar com a lista de modelos', () => {
	it('troca para um modelo do catálogo pelo id e grava o texto', async () => {
		const [imp] = db
			.insert(schema.impressora)
			.values({
				nome: 'Velha',
				modelo: 'Prusa MK4',
				precoCompraCents: 100000,
				vidaUtilHoras: 8000,
				potenciaMediaW: 120
			})
			.returning()
			.all();
		const r = await chamar(actions.editar, {
			id: String(imp.id),
			nome: 'Velha',
			modelo: 'bambu-p1s',
			preco: '1000,00',
			vidaUtilHoras: '8000',
			potenciaMediaW: '120',
			ativa: 'on'
		});
		expect(r.sucesso).toBe(true);
		const i = db.select().from(schema.impressora).where(eq(schema.impressora.id, imp.id)).get()!;
		expect(i.modelo).toBe('P1S');
		// A edição não troca número guardado pelo do catálogo.
		expect(i.potenciaMediaW).toBe(120);
	});
});
