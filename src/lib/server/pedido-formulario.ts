import { campoPreco, ecoDoFormulario } from './formulario';
import { STATUS_PEDIDO, type DadosPedido } from './pedidos';

export const CAMPOS_PEDIDO = ['cliente', 'descricao', 'preco', 'status', 'observacoes'];

/**
 * Lê o formulário de pedido (criar e editar usam o mesmo). Preço em branco é
 * "ainda não combinado" (`null`), não zero: um pedido sem preço não pode
 * aparecer como prejuízo.
 */
export function lerFormularioDePedido(
	form: FormData
):
	| { ok: true; dados: DadosPedido }
	| { ok: false; erro: string; campo: string; valores: Record<string, string> } {
	const valores = ecoDoFormulario(form, CAMPOS_PEDIDO);
	const recusar = (erro: string, campo: string) => ({ ok: false as const, erro, campo, valores });

	const cliente = String(form.get('cliente') ?? '').trim();
	if (!cliente) return recusar('cliente é obrigatório', 'cliente');
	if (cliente.length > 120) return recusar('nome do cliente longo demais', 'cliente');

	const precoTexto = String(form.get('preco') ?? '').trim();
	let precoCobradoCents: number | null = null;
	if (precoTexto) {
		const p = campoPreco(precoTexto, 'preço cobrado');
		if (!p.ok) return recusar(p.erro, 'preco');
		precoCobradoCents = p.valor;
	}

	const status = String(form.get('status') ?? '').trim() || 'aberto';
	if (!(STATUS_PEDIDO as readonly string[]).includes(status)) {
		return recusar('situação inválida', 'status');
	}

	return {
		ok: true,
		dados: {
			cliente,
			descricao: String(form.get('descricao') ?? '').trim() || null,
			precoCobradoCents,
			status: status as DadosPedido['status'],
			observacoes: String(form.get('observacoes') ?? '').trim() || null
		}
	};
}
