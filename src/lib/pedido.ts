/**
 * Conta de um pedido de cliente, a partir das impressões ligadas a ele.
 *
 * O custo do pedido é a soma do custo congelado de cada impressão (impressão +
 * acabamento + insumos) — a placa inteira, todas as unidades. O preço sugerido
 * e o mínimo usam a mesma regra de `$lib/preco` sobre esse total. Quando o
 * preço cobrado está combinado, o lucro é o cobrado menos as taxas (sobre o
 * cobrado) e o custo.
 */
import { calcularPreco } from './preco';

export interface ImpressaoDoPedido {
	custoTotalCents: number;
	custoMaoDeObraCents: number;
	custoInsumosCents: number;
	unidades: number;
}

export interface ConfigVenda {
	margemPct: number;
	taxaVendaPct: number;
	impostoPct: number;
}

export interface ContaDoPedido {
	custoCents: number;
	unidades: number;
	/** `null` quando taxa + imposto somam 100% ou mais. */
	sugeridoCents: number | null;
	minimoCents: number | null;
	/** Só quando o preço cobrado foi informado. */
	taxasCents: number | null;
	lucroCents: number | null;
}

export function contaDoPedido(
	impressoes: ImpressaoDoPedido[],
	precoCobradoCents: number | null,
	cfg: ConfigVenda
): ContaDoPedido {
	const custoCents = impressoes.reduce(
		(s, i) => s + i.custoTotalCents + i.custoMaoDeObraCents + i.custoInsumosCents,
		0
	);
	const unidades = impressoes.reduce((s, i) => s + Math.max(1, i.unidades), 0);
	const preco = calcularPreco({
		impressaoCents: custoCents,
		maoDeObraCents: 0,
		insumosCents: 0,
		unidades: 1,
		...cfg
	});
	const fracaoTaxas = (Math.max(0, cfg.taxaVendaPct) + Math.max(0, cfg.impostoPct)) / 100;
	const taxasCents =
		precoCobradoCents === null ? null : Math.round(precoCobradoCents * fracaoTaxas);
	return {
		custoCents,
		unidades,
		sugeridoCents: preco.ok ? preco.sugeridoCents : null,
		minimoCents: preco.ok ? preco.minimoCents : null,
		taxasCents,
		lucroCents:
			precoCobradoCents === null || taxasCents === null
				? null
				: precoCobradoCents - taxasCents - custoCents
	};
}
