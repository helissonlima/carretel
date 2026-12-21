import Database from 'better-sqlite3';
import { existsSync } from 'node:fs';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import * as schema from './schema';

const dbFile = process.env.DATABASE_PATH ?? 'dev.sqlite';
const sqlite = new Database(dbFile);
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('foreign_keys = ON');
sqlite.pragma('busy_timeout = 5000');

export const db = drizzle(sqlite, { schema });
export { schema };

// As migrações rodam na subida. Antes dependiam de `npm run db:migrate`, que
// usa o drizzle-kit (dependência de desenvolvimento): uma instalação de
// produção (`npm ci --omit=dev`) não conseguia migrar, e esquecer o comando
// deixava o código novo falando com um banco velho. O migrador do drizzle-orm
// é de runtime e só aplica o que falta. `MIGRATIONS_PATH` muda a pasta; sem a
// pasta (build copiado sem `drizzle/`), segue sem migrar e avisa.
const pastaMigracoes = process.env.MIGRATIONS_PATH ?? 'drizzle';
if (existsSync(pastaMigracoes)) {
	migrate(db, { migrationsFolder: pastaMigracoes });
} else {
	console.warn(
		`[carretel] pasta de migrações "${pastaMigracoes}" não encontrada; banco não migrado`
	);
}
