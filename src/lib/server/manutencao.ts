import { count, desc, eq, sum } from 'drizzle-orm';
import { ehTipoManutencao, type TipoManutencao } from '$lib/manutencao';
import * as schema from './db/schema';
import { horasAcumuladas, type Db } from './repo';

/**
 * Manutenção de impressora: bico, placa, correia, lubrificação.
 *
 * O total gasto entra no custo de cada impressão registrada DEPOIS, rateado
 * pelas horas da máquina (`custoManutencaoAcumulado` em `repo.ts` e a fórmula
 * em `custo.ts`). As impressões já registradas guardam o custo congelado e só
 * mudam se forem recalculadas (opção "Recalcular" da edição da impressora).
 */

export type ResultadoManutencao =
	{ ok: true; id: number } | { ok: false; erro: string; campo?: 'tipo' | 'custo' | 'dataEm' };

export interface DadosManutencao {
	impressoraId: number;
	tipo: string;
	descricao?: string | null;
	custoCents: number;
	/** Em milissegundos. Ausente: agora. */
	dataEm?: number;
}

/**
 * Grava uma manutenção com o horímetro da máquina NESTE momento (as horas de
 * todas as impressões registradas nela). É a leitura que diz, depois, quantas
 * horas a peça trocada durou.
 */
export function registrarManutencao(db: Db, dados: DadosManutencao): ResultadoManutencao {
	const impressora = db
		.select({ id: schema.impressora.id })
		.from(schema.impressora)
		.where(eq(schema.impressora.id, dados.impressoraId))
		.get();
	if (!impressora) return { ok: false, erro: 'impressora não encontrada' };

	if (!ehTipoManutencao(dados.tipo)) {
		return { ok: false, erro: 'escolha o tipo de manutenção', campo: 'tipo' };
	}
	const tipo: TipoManutencao = dados.tipo;

	if (!Number.isInteger(dados.custoCents) || dados.custoCents <= 0) {
		return { ok: false, erro: 'custo deve ser maior que zero', campo: 'custo' };
	}

	const dataEm = dados.dataEm ?? Date.now();
	if (!Number.isFinite(dataEm)) return { ok: false, erro: 'data inválida', campo: 'dataEm' };

	const descricao = dados.descricao?.trim() || null;

	const linha = db
		.insert(schema.manutencao)
		.values({
			impressoraId: dados.impressoraId,
			tipo,
			descricao,
			custoCents: dados.custoCents,
			horimetroHoras: horasAcumuladas(db, dados.impressoraId),
			dataEm: new Date(dataEm)
		})
		.returning({ id: schema.manutencao.id })
		.get();
	return { ok: true, id: linha.id };
}

/** As manutenções de uma máquina, da mais recente para a mais antiga. */
export function listarManutencoes(db: Db, impressoraId: number) {
	return db
		.select()
		.from(schema.manutencao)
		.where(eq(schema.manutencao.impressoraId, impressoraId))
		.orderBy(desc(schema.manutencao.dataEm), desc(schema.manutencao.id))
		.all();
}

/** Quantas manutenções e quanto gasto em cada máquina que tem alguma. */
export function resumoDasManutencoes(
	db: Db
): Map<number, { quantidade: number; totalCents: number }> {
	const linhas = db
		.select({
			impressoraId: schema.manutencao.impressoraId,
			quantidade: count(),
			total: sum(schema.manutencao.custoCents)
		})
		.from(schema.manutencao)
		.groupBy(schema.manutencao.impressoraId)
		.all();
	return new Map(
		linhas.map((l) => [
			l.impressoraId,
			{ quantidade: Number(l.quantidade), totalCents: Number(l.total ?? 0) }
		])
	);
}

/** Uma manutenção pelo id, ou `undefined`. */
export function lerManutencao(db: Db, id: number) {
	return db.select().from(schema.manutencao).where(eq(schema.manutencao.id, id)).get();
}

export function excluirManutencao(
	db: Db,
	id: number
): { ok: true; impressoraId: number } | { ok: false; erro: string } {
	const atual = lerManutencao(db, id);
	if (!atual) return { ok: false, erro: 'manutenção não encontrada' };

	db.delete(schema.manutencao).where(eq(schema.manutencao.id, id)).run();
	return { ok: true, impressoraId: atual.impressoraId };
}
