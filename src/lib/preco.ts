/**
 * Preço de venda de uma peça a partir do custo congelado da impressão.
 *
 * O custo da peça é tudo o que ela consumiu: a impressão (filamento, energia,
 * máquina e manutenção, já em `custoTotalCents`), a mão de obra do acabamento
 * e os insumos (parafusos, ímãs, tinta, embalagem), dividido pelas unidades
 * que saíram da placa.
 *
 * A taxa do marketplace e o imposto incidem sobre o PREÇO, não sobre o custo:
 * quem soma "custo + 100% de margem + 15% de taxa" recebe menos do que
 * planejou, porque os 15% saem do preço inteiro. Por isso eles entram no
 * divisor:
 *
 *     mínimo   = custo ÷ (1 − taxas)              → empata, lucro zero
 *     sugerido = custo × (1 + margem) ÷ (1 − taxas) → sobra a margem sobre o custo
 *
 * Função pura, sem banco: a mesma conta roda no servidor e na tela.
 */

export interface EntradaPreco {
	/** Custo da impressão congelado (`custoTotalCents`). */
	impressaoCents: number;
	maoDeObraCents: number;
	insumosCents: number;
	unidades: number;
	/** Pontos percentuais: 100 = 100%. */
	margemPct: number;
	taxaVendaPct: number;
	impostoPct: number;
}

export type Preco =
	| {
			ok: true;
			/** Custo de UMA unidade, em centavos. */
			custoUnidadeCents: number;
			/** O menor preço que não dá prejuízo depois das taxas. */
			minimoCents: number;
			/** Preço com a margem, depois das taxas. */
			sugeridoCents: number;
			/** O que sobra por unidade ao vender pelo sugerido. */
			lucroCents: number;
			/** Quanto do sugerido vai para taxa do marketplace e imposto. */
			taxasCents: number;
	  }
	| { ok: false; erro: string };

const positivo = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

export function calcularPreco(e: EntradaPreco): Preco {
	const unidades = Number.isInteger(e.unidades) && e.unidades >= 1 ? e.unidades : 1;
	const taxas = (positivo(e.taxaVendaPct) + positivo(e.impostoPct)) / 100;
	if (taxas >= 1) {
		return {
			ok: false,
			erro: 'taxa do marketplace e imposto somam 100% ou mais; não existe preço que pague o custo'
		};
	}
	const margem = positivo(e.margemPct) / 100;

	const custoTotal =
		positivo(e.impressaoCents) + positivo(e.maoDeObraCents) + positivo(e.insumosCents);
	const custoUnidade = custoTotal / unidades;

	// Arredonda PARA CIMA: um centavo a menos no mínimo já é prejuízo. A
	// tolerância evita que 1250,0000000001 (resto de ponto flutuante) vire 1251.
	const paraCima = (n: number) => Math.ceil(n - 1e-9);
	const minimoCents = paraCima(custoUnidade / (1 - taxas));
	const sugeridoCents = paraCima((custoUnidade * (1 + margem)) / (1 - taxas));
	const taxasCents = Math.round(sugeridoCents * taxas);

	return {
		ok: true,
		custoUnidadeCents: Math.round(custoUnidade),
		minimoCents,
		sugeridoCents,
		taxasCents,
		lucroCents: sugeridoCents - taxasCents - Math.round(custoUnidade)
	};
}

/** Mão de obra do acabamento: minutos × valor da hora, em centavos. */
export function custoMaoDeObra(acabamentoMin: number, valorHoraCents: number): number {
	return Math.round((positivo(acabamentoMin) / 60) * positivo(valorHoraCents));
}
