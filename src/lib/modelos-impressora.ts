/**
 * Catálogo de modelos de impressora para o cadastro.
 *
 * É SUGESTÃO, não regra: o campo `modelo` continua sendo texto livre, e uma
 * máquina fora desta lista é cadastrada do mesmo jeito. O catálogo só serve
 * para oferecer o nome (num `<datalist>`) e pré-preencher a potência média e a
 * vida útil quando o modelo é reconhecido.
 *
 * Os números são ESTIMATIVAS de consumo médio imprimindo PLA com a mesa a
 * ~55–65 °C, não a potência nominal da fonte (que é o pico, com a mesa
 * esquentando). Vêm de fichas dos fabricantes e de medições publicadas com
 * medidor de tomada; variam com material, temperatura da mesa, câmara fechada e
 * ambiente. Quem tiver medidor deve trocar pelo valor medido: é ele que vira o
 * custo de energia. O preço nunca é sugerido — muda com loja, câmbio e
 * promoção, e um valor errado aqui vira depreciação errada sem ninguém notar.
 */
export interface ModeloImpressora {
	fabricante: string;
	/** O texto gravado no campo `modelo` da impressora. */
	modelo: string;
	/** Consumo médio típico imprimindo PLA, em watts (estimativa). */
	potenciaMediaW: number;
	/** Vida útil sugerida, em horas — o mesmo padrão do formulário. */
	vidaUtilHoras: number;
}

/** Os padrões do formulário de cadastro (e do servidor, quando o campo vem em branco). */
export const POTENCIA_PADRAO_W = 100;
export const VIDA_UTIL_PADRAO_HORAS = 5000;

export const MODELOS_IMPRESSORA: readonly ModeloImpressora[] = [
	// Bambu Lab A1 mini: mesa 180×180, sem câmara. Medições ficam por volta de 70–80 W.
	{
		fabricante: 'Bambu Lab',
		modelo: 'A1 mini',
		potenciaMediaW: 80,
		vidaUtilHoras: 5000
	},
	// Bambu Lab A1: mesa 256×256, sem câmara. Medições ficam por volta de 90–100 W.
	{
		fabricante: 'Bambu Lab',
		modelo: 'A1',
		potenciaMediaW: 95,
		vidaUtilHoras: 5000
	},
	// Bambu Lab A2L: versão grande da A1 (mesa 330×320 mm), fonte de até 1000 W.
	// Lançamento recente, sem medições publicadas que bastem: 150 W é ESTIMATIVA,
	// proporcional à área de mesa maior. Troque pelo medido assim que puder.
	{
		fabricante: 'Bambu Lab',
		modelo: 'A2L',
		potenciaMediaW: 150,
		vidaUtilHoras: 5000
	},
	// Bambu Lab P1P, P1S e X1C: mesa 256×256 (P1S e X1C fechadas). Medições
	// imprimindo PLA ficam por volta de 100–120 W; a nominal (350 W ou mais) é pico.
	{
		fabricante: 'Bambu Lab',
		modelo: 'P1P',
		potenciaMediaW: 110,
		vidaUtilHoras: 5000
	},
	{
		fabricante: 'Bambu Lab',
		modelo: 'P1S',
		potenciaMediaW: 110,
		vidaUtilHoras: 5000
	},
	{
		fabricante: 'Bambu Lab',
		modelo: 'X1C',
		potenciaMediaW: 110,
		vidaUtilHoras: 5000
	},
	// Creality Ender-3 S1 Pro: fonte de 350 W nominal; medições indicam ~70 W
	// imprimindo PLA. 100 W deixa margem para mesa mais quente e ambiente frio.
	{
		fabricante: 'Creality',
		modelo: 'Ender-3 S1 Pro',
		potenciaMediaW: 100,
		vidaUtilHoras: 5000
	}
];

/** Minúsculas, sem acento, sem espaço, hífen, sublinhado nem ponto. */
function normalizar(texto: string): string {
	return texto
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[\s\-_.]+/g, '');
}

/** "Fabricante Modelo", como a lista de sugestões mostra. */
export function nomeCompleto(m: ModeloImpressora): string {
	return `${m.fabricante} ${m.modelo}`;
}

/**
 * Acha o modelo do catálogo pelo que foi digitado, ou `null`.
 *
 * Ignora caixa, acento, espaços e hífens ("ender 3 s1 pro" = "Ender-3 S1 Pro")
 * e aceita o nome com o fabricante na frente ("Bambu Lab A1"). A comparação é
 * EXATA depois de normalizar: "A1" não casa com "A1 mini".
 */
export function buscarModelo(
	texto: string,
	catalogo: readonly ModeloImpressora[] = MODELOS_IMPRESSORA
): ModeloImpressora | null {
	const alvo = normalizar(texto);
	if (!alvo) return null;
	return (
		catalogo.find((m) => normalizar(m.modelo) === alvo || normalizar(nomeCompleto(m)) === alvo) ??
		null
	);
}

/**
 * Decide se um campo numérico pode receber o valor sugerido pelo modelo.
 *
 * Pode quando está vazio ou no valor padrão do formulário. Fora disso, só se
 * quem preenche ainda não mexeu nele E o valor atual é uma das sugestões do
 * catálogo — ou seja, veio de uma escolha de modelo anterior (trocar A1 por
 * A2L leva 95 W a 150 W). Um valor medido e guardado (87 W, digamos) nunca é
 * trocado só porque o modelo mudou.
 */
export function podeSugerir(
	atual: string,
	padrao: number,
	sugestoes: readonly number[],
	mexido: boolean
): boolean {
	const texto = atual.trim();
	if (!texto) return true;
	const n = Number(texto);
	if (n === padrao) return true;
	return !mexido && sugestoes.includes(n);
}
