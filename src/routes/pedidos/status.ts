import type { Estado } from '$lib/formato';

/** A situação do pedido escrita por extenso, como a tela mostra. */
export const NOME_DO_STATUS: Record<'aberto' | 'entregue' | 'cancelado', string> = {
	aberto: 'Aberto',
	entregue: 'Entregue',
	cancelado: 'Cancelado'
};

/** O desenho de cada situação no componente `Estado` (ícone + palavra). */
export const ESTADO_DO_PEDIDO: Record<'aberto' | 'entregue' | 'cancelado', Estado> = {
	aberto: 'materia',
	entregue: 'ok',
	cancelado: 'falha'
};
