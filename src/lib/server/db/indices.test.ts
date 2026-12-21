import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { describe, expect, it } from 'vitest';
import * as schema from './schema';

// Regressão 2026-12-20: nenhuma chave estrangeira tinha índice; o saldo de cada
// rolo e o horímetro de cada impressora varriam a tabela `impressao` inteira.
describe('índices das chaves estrangeiras', () => {
	const sqlite = new Database(':memory:');
	migrate(drizzle(sqlite, { schema }), { migrationsFolder: './drizzle' });
	const nomes = (tabela: string) =>
		(sqlite.prepare(`PRAGMA index_list(${tabela})`).all() as { name: string }[]).map((i) => i.name);

	it.each([
		['impressao', 'impressao_rolo_id_idx'],
		['impressao', 'impressao_impressora_id_idx'],
		['impressao', 'impressao_inicio_em_idx'],
		['afericao', 'afericao_rolo_id_data_em_idx'],
		['manutencao', 'manutencao_impressora_id_idx']
	])('%s tem %s', (tabela, indice) => {
		expect(nomes(tabela)).toContain(indice);
	});

	it('a soma de impressões de um rolo usa o índice', () => {
		const plano = sqlite
			.prepare('EXPLAIN QUERY PLAN SELECT sum(gramas) FROM impressao WHERE rolo_id = ?')
			.all(1) as { detail: string }[];
		expect(plano.map((l) => l.detail).join(' ')).toMatch(
			/USING (COVERING )?INDEX impressao_rolo_id_idx/
		);
	});
});
