import { describe, expect, it } from 'vitest';
import { calcularPreco, custoMaoDeObra } from './preco';

const base = {
	impressaoCents: 1095,
	maoDeObraCents: 0,
	insumosCents: 0,
	unidades: 1,
	margemPct: 100,
	taxaVendaPct: 0,
	impostoPct: 0
};

describe('calcularPreco', () => {
	it('sem taxas: mínimo é o custo e o sugerido é custo + margem', () => {
		const p = calcularPreco(base);
		expect(p).toMatchObject({
			ok: true,
			custoUnidadeCents: 1095,
			minimoCents: 1095,
			sugeridoCents: 2190
		});
		if (p.ok) expect(p.lucroCents).toBe(1095);
	});

	it('taxas incidem sobre o preço: o lucro continua sendo a margem sobre o custo', () => {
		// custo 1000, margem 100%, taxa 15% + imposto 5% → 2000 / 0,8 = 2500
		const p = calcularPreco({ ...base, impressaoCents: 1000, taxaVendaPct: 15, impostoPct: 5 });
		expect(p).toMatchObject({ ok: true, minimoCents: 1250, sugeridoCents: 2500, taxasCents: 500 });
		if (p.ok) expect(p.lucroCents).toBe(1000);
	});

	it('soma mão de obra e insumos e divide pelas unidades da placa', () => {
		const p = calcularPreco({
			...base,
			impressaoCents: 1000,
			maoDeObraCents: 600,
			insumosCents: 400,
			unidades: 4,
			margemPct: 50
		});
		// (1000 + 600 + 400) / 4 = 500 por unidade; × 1,5 = 750
		expect(p).toMatchObject({
			ok: true,
			custoUnidadeCents: 500,
			minimoCents: 500,
			sugeridoCents: 750
		});
	});

	it('arredonda para cima, para o mínimo nunca ficar abaixo do custo', () => {
		const p = calcularPreco({ ...base, impressaoCents: 1000, unidades: 3, margemPct: 0 });
		expect(p).toMatchObject({ ok: true, minimoCents: 334 });
	});

	it('recusa taxas que somam 100% ou mais', () => {
		expect(calcularPreco({ ...base, taxaVendaPct: 60, impostoPct: 40 }).ok).toBe(false);
	});

	it('unidades inválidas valem 1 e valores negativos valem 0', () => {
		const p = calcularPreco({ ...base, unidades: 0, insumosCents: -500, margemPct: -10 });
		expect(p).toMatchObject({ ok: true, custoUnidadeCents: 1095, sugeridoCents: 1095 });
	});
});

describe('custoMaoDeObra', () => {
	it('minutos × valor da hora', () => {
		expect(custoMaoDeObra(30, 4000)).toBe(2000);
		expect(custoMaoDeObra(0, 4000)).toBe(0);
		expect(custoMaoDeObra(15, 0)).toBe(0);
	});
});
