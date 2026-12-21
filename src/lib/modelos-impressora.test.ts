import { describe, expect, it } from 'vitest';
import {
	MODELOS_IMPRESSORA,
	POTENCIA_PADRAO_W,
	buscarModelo,
	nomeCompleto,
	podeSugerir
} from './modelos-impressora';

describe('buscarModelo', () => {
	it('ignora caixa e espaços: "a1 mini" é a A1 mini, não a A1', () => {
		const m = buscarModelo('a1 mini');
		expect(m?.modelo).toBe('A1 mini');
		expect(m?.fabricante).toBe('Bambu Lab');
	});

	it('"A1" casa com a A1, sem confundir com a A1 mini', () => {
		expect(buscarModelo('A1')?.modelo).toBe('A1');
		expect(buscarModelo('  a1  ')?.modelo).toBe('A1');
	});

	it('ignora hífens e espaços na Ender-3 S1 Pro', () => {
		for (const texto of ['Ender 3 S1 Pro', 'ender-3 s1 pro', 'Ender-3 S1 Pro', 'ENDER3S1PRO']) {
			expect(buscarModelo(texto)?.modelo, texto).toBe('Ender-3 S1 Pro');
		}
	});

	it('aceita o nome com o fabricante na frente', () => {
		expect(buscarModelo('Bambu Lab A2L')?.modelo).toBe('A2L');
		expect(buscarModelo('creality ender 3 s1 pro')?.modelo).toBe('Ender-3 S1 Pro');
	});

	it('modelo desconhecido ou vazio devolve null', () => {
		expect(buscarModelo('Prusa MK4')).toBeNull();
		expect(buscarModelo('A1 max')).toBeNull();
		expect(buscarModelo('')).toBeNull();
		expect(buscarModelo('   ')).toBeNull();
	});
});

describe('catálogo', () => {
	it('tem os modelos pedidos', () => {
		const nomes = MODELOS_IMPRESSORA.map(nomeCompleto);
		expect(nomes).toEqual(
			expect.arrayContaining([
				'Bambu Lab A1 mini',
				'Bambu Lab A1',
				'Bambu Lab A2L',
				'Bambu Lab P1P',
				'Bambu Lab P1S',
				'Bambu Lab X1C',
				'Creality Ender-3 S1 Pro'
			])
		);
	});

	it('todo item tem potência e vida útil inteiras e positivas', () => {
		for (const m of MODELOS_IMPRESSORA) {
			expect(Number.isInteger(m.potenciaMediaW) && m.potenciaMediaW > 0, m.modelo).toBe(true);
			expect(Number.isInteger(m.vidaUtilHoras) && m.vidaUtilHoras > 0, m.modelo).toBe(true);
			expect(m.fabricante.trim() && m.modelo.trim(), m.modelo).toBeTruthy();
		}
	});

	it('não tem dois itens que a busca confunda', () => {
		for (const m of MODELOS_IMPRESSORA) expect(buscarModelo(m.modelo)).toBe(m);
	});
});

describe('podeSugerir', () => {
	const sugestoes = [80, 95, 150];

	it('preenche campo vazio ou no padrão, mesmo mexido', () => {
		expect(podeSugerir('', POTENCIA_PADRAO_W, sugestoes, true)).toBe(true);
		expect(podeSugerir('100', POTENCIA_PADRAO_W, sugestoes, true)).toBe(true);
	});

	it('troca uma sugestão anterior que ninguém mexeu (A1 → A2L)', () => {
		expect(podeSugerir('95', POTENCIA_PADRAO_W, sugestoes, false)).toBe(true);
	});

	it('não atropela valor medido nem o que foi digitado à mão', () => {
		expect(podeSugerir('87', POTENCIA_PADRAO_W, sugestoes, false)).toBe(false);
		expect(podeSugerir('95', POTENCIA_PADRAO_W, sugestoes, true)).toBe(false);
	});
});
