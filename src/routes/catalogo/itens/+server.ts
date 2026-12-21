import { json } from '@sveltejs/kit';
import { itensDaBiblioteca } from '$lib/server/catalogo-arquivo';
import type { RequestHandler } from './$types';

/**
 * A biblioteca de filamentos sob demanda. O registro de impressão só precisa
 * dela quando o cadastro de filamento é aberto; antes ela ia inteira em toda
 * visita à tela, mesmo sem ninguém abrir o cadastro.
 */
export const GET: RequestHandler = () =>
	json(itensDaBiblioteca(), { headers: { 'cache-control': 'no-cache' } });
