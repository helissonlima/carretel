import { describe, expect, it } from 'vitest';
import { contaDoPedido } from './pedido';

const cfg = { margemPct: 100, taxaVendaPct: 10, impostoPct: 0 };
const imp = (custo: number, mao = 0, insumos = 0, unidades = 1) => ({
	custoTotalCents: custo,
	custoMaoDeObraCents: mao,
	custoInsumosCents: insumos,
	unidades
});

describe('contaDoPedido', () => {
	it('soma o custo completo das impressões e as unidades', () => {
		const c = contaDoPedido([imp(1000, 500, 200, 4), imp(800)], null, cfg);
		expect(c).toMatchObject({ custoCents: 2500, unidades: 5, taxasCents: null, lucroCents: null });
		// 2500 × 2 ÷ 0,9 = 5555,55… → 5556
		expect(c.sugeridoCents).toBe(5556);
		expect(c.minimoCents).toBe(2778);
	});

	it('com preço cobrado: lucro = cobrado − taxas sobre o cobrado − custo', () => {
		const c = contaDoPedido([imp(2000)], 5000, cfg);
		expect(c).toMatchObject({ taxasCents: 500, lucroCents: 2500 });
	});

	it('prejuízo aparece como lucro negativo', () => {
		expect(contaDoPedido([imp(3000)], 2000, cfg).lucroCents).toBe(-1200);
	});

	it('pedido sem impressões tem custo zero', () => {
		expect(contaDoPedido([], 1000, cfg)).toMatchObject({
			custoCents: 0,
			unidades: 0,
			lucroCents: 900
		});
	});
});
