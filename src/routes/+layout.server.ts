import { db, schema } from '$lib/server/db';
import { notInArray } from 'drizzle-orm';
import { saturacao } from '$lib/render-cor';
import type { LayoutServerLoad } from './$types';

/** Quantas cores entram no campo de luz atrás do vidro. */
const CORES_NO_FUNDO = 5;

/**
 * As cores dos rolos em estoque, para o fundo do sistema inteiro: a luz que
 * atravessa os painéis de vidro é a do filamento que está na prateleira. Só
 * cores cadastradas (`corHex`) com cor de verdade: preto, branco e cinza não
 * tingem luz nenhuma e ficam de fora. Sem repetir, das mais recentes.
 */
export const load: LayoutServerLoad = () => {
	const cores = db
		.select({ corHex: schema.rolo.corHex })
		.from(schema.rolo)
		.where(notInArray(schema.rolo.status, ['vazio', 'descartado']))
		.all()
		.map((r) => r.corHex)
		.filter((c): c is string => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c))
		.filter((c) => saturacao(c) >= 0.25)
		.reverse();
	return {
		coresDoEstoque: [...new Set(cores.map((c) => c.toLowerCase()))].slice(0, CORES_NO_FUNDO)
	};
};
