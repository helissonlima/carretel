import { error, fail, redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { campoId, campoIds } from '$lib/server/formulario';
import {
	desvincularImpressao,
	editarPedido,
	excluirPedido,
	impressoesSemPedido,
	lerPedido,
	vincularImpressoes
} from '$lib/server/pedidos';
import { lerFormularioDePedido } from '$lib/server/pedido-formulario';
import type { Actions, PageServerLoad } from './$types';

function idDoPedido(bruto: string) {
	const id = campoId(bruto, 'pedido inválido');
	return id.ok ? id.valor : null;
}

export const load: PageServerLoad = ({ params, url }) => {
	const id = idDoPedido(params.id);
	const lido = id === null ? null : lerPedido(db, id);
	if (!lido) error(404, 'Pedido não encontrado');
	const comData = <T extends { inicioEm: Date }>(i: T) => ({
		...i,
		inicioEm: i.inicioEm.getTime()
	});
	return {
		pedido: {
			...lido.pedido,
			criadoEm: lido.pedido.criadoEm.getTime(),
			entregueEm: lido.pedido.entregueEm ? lido.pedido.entregueEm.getTime() : null
		},
		impressoes: lido.impressoes.map(comData),
		conta: lido.conta,
		venda: lido.venda,
		candidatas: impressoesSemPedido(db).map(comData),
		editando: url.searchParams.has('editar'),
		excluindo: url.searchParams.has('excluir')
	};
};

export const actions: Actions = {
	editar: async ({ request, params }) => {
		const id = idDoPedido(params.id);
		if (id === null) return fail(400, { erro: 'pedido inválido' });
		const form = await request.formData();
		const lido = lerFormularioDePedido(form);
		if (!lido.ok) return fail(400, { erro: lido.erro, campo: lido.campo, valores: lido.valores });
		const r = editarPedido(db, id, lido.dados);
		if (!r.ok) return fail(400, { erro: r.erro });
		redirect(303, `/pedidos/${id}`);
	},

	vincular: async ({ request, params }) => {
		const id = idDoPedido(params.id);
		if (id === null) return fail(400, { erro: 'pedido inválido' });
		const r = vincularImpressoes(db, id, campoIds(await request.formData(), 'impressao'));
		if (!r.ok) return fail(400, { erro: r.erro });
		return { sucesso: true, aviso: 'Impressões adicionadas ao pedido.' };
	},

	desvincular: async ({ request, params }) => {
		const id = idDoPedido(params.id);
		if (id === null) return fail(400, { erro: 'pedido inválido' });
		const impressao = campoId((await request.formData()).get('impressao'), 'impressão inválida');
		if (!impressao.ok) return fail(400, { erro: impressao.erro });
		const r = desvincularImpressao(db, id, impressao.valor);
		if (!r.ok) return fail(400, { erro: r.erro });
		return { sucesso: true, aviso: 'Impressão retirada do pedido.' };
	},

	excluir: async ({ request, params }) => {
		const id = idDoPedido(params.id);
		if (id === null) return fail(400, { erro: 'pedido inválido' });
		if ((await request.formData()).get('confirmar') !== '1') {
			return fail(400, { erro: 'exclusão não confirmada' });
		}
		const r = excluirPedido(db, id);
		if (!r.ok) return fail(400, { erro: r.erro });
		redirect(303, '/pedidos');
	}
};
