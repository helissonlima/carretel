import { describe, expect, it } from 'vitest';
import { saturacao } from './render-cor';

describe('saturacao das cores do fundo', () => {
	it('preto, branco e cinza ficam abaixo do corte', () => {
		for (const c of ['#000000', '#ffffff', '#7c8798', '#17181a'])
			expect(saturacao(c)).toBeLessThan(0.25);
	});
	it('cores de filamento de verdade passam', () => {
		for (const c of ['#e63946', '#2a9d8f', '#f4a261', '#3a86ff'])
			expect(saturacao(c)).toBeGreaterThanOrEqual(0.25);
	});
});
