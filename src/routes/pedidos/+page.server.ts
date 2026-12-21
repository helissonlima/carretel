import { fail, redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { criarPedido, listarPedidos } from '$lib/server/pedidos';
import { lerFormularioDePedido } from '$lib/server/pedido-formulario';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = () => {
	const pedidos = listarPedidos(db);
	const abertos = pedidos.filter((p) => p.status === 'aberto');
	const entregues = pedidos.filter((p) => p.status === 'entregue');
	const soma = (lista: typeof pedidos, f: (p: (typeof pedidos)[number]) => number | null) =>
		lista.reduce((s, p) => s + (f(p) ?? 0), 0);
	return {
		pedidos: pedidos.map((p) => ({ ...p, criadoEm: p.criadoEm.getTime() })),
		resumo: {
			abertos: abertos.length,
			aReceberCents: soma(abertos, (p) => p.precoCobradoCents),
			entregues: entregues.length,
			faturadoCents: soma(entregues, (p) => p.precoCobradoCents),
			lucroCents: soma(entregues, (p) => p.conta.lucroCents)
		}
	};
};

export const actions: Actions = {
	criar: async ({ request }) => {
		const form = await request.formData();
		const lido = lerFormularioDePedido(form);
		if (!lido.ok) return fail(400, { erro: lido.erro, campo: lido.campo, valores: lido.valores });
		const r = criarPedido(db, lido.dados);
		if (!r.ok) return fail(400, { erro: r.erro });
		redirect(303, `/pedidos/${r.id}`);
	}
};
