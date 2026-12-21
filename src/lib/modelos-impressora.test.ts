import { describe, expect, it } from 'vitest';
import {
	FOTO_GENERICA,
	FOTOS_DISPONIVEIS,
	MODELOS_IMPRESSORA,
	OUTRO_MODELO,
	POTENCIA_PADRAO_W,
	buscarModelo,
	escolhaDoModelo,
	fotoDaImpressora,
	modeloDoCatalogo,
	nomeCompleto,
	podeSugerir,
	textoDoModelo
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

describe('ficha técnica', () => {
	it('ids são únicos, em minúsculas com hífen, e não colidem com "Outro modelo…"', () => {
		const ids = MODELOS_IMPRESSORA.map((m) => m.id);
		expect(new Set(ids).size).toBe(ids.length);
		for (const id of ids) {
			expect(id, id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
			expect(id).not.toBe(OUTRO_MODELO);
		}
	});

	it('todo item tem volume, temperaturas e câmara coerentes', () => {
		for (const m of MODELOS_IMPRESSORA) {
			const { largura, profundidade, altura } = m.volumeMm;
			for (const lado of [largura, profundidade, altura]) {
				expect(Number.isInteger(lado) && lado >= 100 && lado <= 500, m.modelo).toBe(true);
			}
			expect(m.bicoMaxC >= 240 && m.bicoMaxC <= 350, m.modelo).toBe(true);
			expect(m.mesaMaxC >= 60 && m.mesaMaxC <= 130, m.modelo).toBe(true);
			expect(m.mesaMaxC < m.bicoMaxC, m.modelo).toBe(true);
			expect(typeof m.camaraFechada, m.modelo).toBe('boolean');
		}
	});

	it('só P1S e X1C são fechadas', () => {
		const fechadas = MODELOS_IMPRESSORA.filter((m) => m.camaraFechada).map((m) => m.modelo);
		expect(fechadas.sort()).toEqual(['P1S', 'X1C']);
	});

	it('a foto de cada modelo segue o caminho da pasta de fotos', () => {
		for (const m of MODELOS_IMPRESSORA) {
			expect(m.foto === null || m.foto === `/midia/impressoras/${m.id}.webp`, m.id).toBe(true);
		}
	});
});

describe('fotoDaImpressora', () => {
	it('usa a foto oficial do fabricante quando não há foto local', () => {
		expect(fotoDaImpressora('A1')).toBe('https://portal.bblmw.com/nav/product/A1.png');
		expect(fotoDaImpressora('Bambu Lab A2L')).toMatch(
			/^https:\/\/portal\.bblmw\.com\/nav\/product\/a2l/
		);
		for (const m of MODELOS_IMPRESSORA) {
			if (FOTOS_DISPONIVEIS.includes(m.id)) continue;
			expect(fotoDaImpressora(m.modelo), m.id).toBe(m.fotoOficial ?? FOTO_GENERICA);
		}
	});

	it('a P1P, sem foto oficial, cai na genérica', () => {
		expect(fotoDaImpressora('P1P')).toBe(FOTO_GENERICA);
	});

	it('a Ender-3 S1 Pro usa a foto da página oficial da Creality', () => {
		expect(fotoDaImpressora('Ender-3 S1 Pro')).toMatch(/^https:\/\/cdn\.creality\.com\//);
	});

	it('foto oficial é sempre https', () => {
		for (const m of MODELOS_IMPRESSORA) {
			if (m.fotoOficial) expect(m.fotoOficial, m.id).toMatch(/^https:\/\//);
		}
	});

	it('cai na genérica fora do catálogo ou sem modelo', () => {
		expect(fotoDaImpressora('Prusa MK4')).toBe(FOTO_GENERICA);
		expect(fotoDaImpressora('')).toBe(FOTO_GENERICA);
	});

	it('todo id em FOTOS_DISPONIVEIS é um modelo do catálogo', () => {
		const ids = MODELOS_IMPRESSORA.map((m) => m.id);
		for (const id of FOTOS_DISPONIVEIS) expect(ids).toContain(id);
	});
});

describe('da lista para o texto gravado', () => {
	it('o id do catálogo vira o texto do modelo', () => {
		expect(textoDoModelo('bambu-a1-mini')).toBe('A1 mini');
		expect(textoDoModelo('creality-ender-3-s1-pro')).toBe('Ender-3 S1 Pro');
	});

	it('"Outro modelo…" grava o texto livre, sem os espaços das pontas', () => {
		expect(textoDoModelo(OUTRO_MODELO, '  Prusa MK4 ')).toBe('Prusa MK4');
		expect(textoDoModelo(OUTRO_MODELO, '')).toBe('');
	});

	it('texto que é do catálogo grava a grafia do catálogo', () => {
		expect(textoDoModelo('ender 3 s1 pro')).toBe('Ender-3 S1 Pro');
		expect(textoDoModelo(OUTRO_MODELO, 'bambu lab p1s')).toBe('P1S');
	});

	it('modeloDoCatalogo aceita id e texto', () => {
		expect(modeloDoCatalogo('bambu-x1c')?.modelo).toBe('X1C');
		expect(modeloDoCatalogo('X1C')?.id).toBe('bambu-x1c');
		expect(modeloDoCatalogo('Prusa MK4')).toBeNull();
	});

	it('escolhaDoModelo: do catálogo seleciona a opção; fora dele abre em "Outro modelo…"', () => {
		expect(escolhaDoModelo('A1')).toEqual({ escolha: 'bambu-a1', outro: '' });
		expect(escolhaDoModelo('bambu-p1p')).toEqual({ escolha: 'bambu-p1p', outro: '' });
		expect(escolhaDoModelo('Prusa MK4')).toEqual({ escolha: OUTRO_MODELO, outro: 'Prusa MK4' });
		expect(escolhaDoModelo(OUTRO_MODELO, 'Voron')).toEqual({
			escolha: OUTRO_MODELO,
			outro: 'Voron'
		});
		expect(escolhaDoModelo('')).toEqual({ escolha: '', outro: '' });
	});
});
