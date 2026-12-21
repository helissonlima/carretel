/**
 * Catálogo de modelos de impressora para o cadastro.
 *
 * O cadastro oferece estes modelos numa LISTA (`<select>`); escolher um
 * preenche a potência média e a vida útil e mostra a foto e a ficha técnica.
 * Não é regra: "Outro modelo…" aceita texto livre, e o campo `modelo` da
 * impressora continua sendo texto — o que se grava é o `modelo` daqui
 * ("A1 mini"), nunca o `id`.
 *
 * Os números são ESTIMATIVAS de consumo médio imprimindo PLA com a mesa a
 * ~55–65 °C, não a potência nominal da fonte (que é o pico, com a mesa
 * esquentando). Vêm de fichas dos fabricantes e de medições publicadas com
 * medidor de tomada; variam com material, temperatura da mesa, câmara fechada e
 * ambiente. Quem tiver medidor deve trocar pelo valor medido: é ele que vira o
 * custo de energia. O preço nunca é sugerido — muda com loja, câmbio e
 * promoção, e um valor errado aqui vira depreciação errada sem ninguém notar.
 *
 * A ficha técnica (volume de impressão, temperaturas máximas de bico e mesa,
 * câmara) vem das especificações publicadas pelos fabricantes, e é só
 * referência para quem escolhe o modelo: nada no custo depende dela. A A2L é
 * lançamento recente; confira na página da Bambu Lab se algo mudar.
 */
export interface ModeloImpressora {
	/** Chave estável do catálogo: é o valor da opção na lista e o nome da foto. */
	id: string;
	fabricante: string;
	/** O texto gravado no campo `modelo` da impressora. */
	modelo: string;
	/** Consumo médio típico imprimindo PLA, em watts (estimativa). */
	potenciaMediaW: number;
	/** Vida útil sugerida, em horas — o mesmo padrão do formulário. */
	vidaUtilHoras: number;
	/** Volume de impressão em mm: largura × profundidade × altura. */
	volumeMm: { largura: number; profundidade: number; altura: number };
	/** Temperatura máxima do bico, em °C. */
	bicoMaxC: number;
	/** Temperatura máxima da mesa, em °C. */
	mesaMaxC: number;
	/** Câmara fechada (P1S, X1C) ou aberta. */
	camaraFechada: boolean;
	/**
	 * Caminho público da foto do modelo, ou `null`. Só é usada quando o id está
	 * em `FOTOS_DISPONIVEIS` — ver `fotoDaImpressora`.
	 */
	foto: string | null;
	/**
	 * Foto oficial do produto no site do fabricante (endereço `https://`), ou
	 * `null` quando ele não publica mais uma. É exibida direto da origem, como
	 * as fotos oficiais do catálogo de filamentos: o arquivo não é copiado para
	 * o repositório. Sem internet, a `<img>` cai na genérica (`trocarPelaGenerica`).
	 */
	fotoOficial: string | null;
}

/** Os padrões do formulário de cadastro (e do servidor, quando o campo vem em branco). */
export const POTENCIA_PADRAO_W = 100;
export const VIDA_UTIL_PADRAO_HORAS = 5000;

/** O valor da opção "Outro modelo…" na lista, que revela o campo de texto livre. */
export const OUTRO_MODELO = '__outro';

/** A foto de quando o modelo não tem a sua (ou não está no catálogo). */
export const FOTO_GENERICA = '/midia/impressora.webp';

/**
 * Os ids que JÁ têm foto em `static/midia/impressoras/<id>.webp`.
 *
 * A lista é explícita porque `fotoDaImpressora` roda também no navegador, onde
 * não dá para perguntar ao disco se o arquivo existe — e uma `<img>` apontando
 * para arquivo ausente é ícone quebrado no cartão. Para dar foto a um modelo:
 * coloque o arquivo em `static/midia/impressoras/<id>.webp` (quadrado, fundo
 * neutro, como a genérica) e acrescente o id aqui.
 */
export const FOTOS_DISPONIVEIS: readonly string[] = [];

/** Caminho padrão da foto de um modelo do catálogo. */
const foto = (id: string) => `/midia/impressoras/${id}.webp`;

/**
 * Fotos de produto dos sites oficiais, conferidas em 20/12/2026: as da Bambu
 * Lab vêm do menu de produtos de bambulab.com; a da Ender-3 S1 Pro vem da
 * página dela em creality.com (o modelo saiu de linha, mas a página e a foto
 * continuam no ar). A P1P saiu de linha e a página dela hoje mostra a P1S, então
 * fica com a genérica, ou com a foto local.
 */
const fotoBambu = (arquivo: string) => `https://portal.bblmw.com/nav/product/${arquivo}`;

export const MODELOS_IMPRESSORA: readonly ModeloImpressora[] = [
	// Bambu Lab A1 mini: mesa 180×180, sem câmara. Medições ficam por volta de 70–80 W.
	{
		id: 'bambu-a1-mini',
		fabricante: 'Bambu Lab',
		modelo: 'A1 mini',
		potenciaMediaW: 80,
		vidaUtilHoras: 5000,
		volumeMm: { largura: 180, profundidade: 180, altura: 180 },
		bicoMaxC: 300,
		mesaMaxC: 80,
		camaraFechada: false,
		foto: foto('bambu-a1-mini'),
		fotoOficial: fotoBambu('A1mini.png')
	},
	// Bambu Lab A1: mesa 256×256, sem câmara. Medições ficam por volta de 90–100 W.
	{
		id: 'bambu-a1',
		fabricante: 'Bambu Lab',
		modelo: 'A1',
		potenciaMediaW: 95,
		vidaUtilHoras: 5000,
		volumeMm: { largura: 256, profundidade: 256, altura: 256 },
		bicoMaxC: 300,
		mesaMaxC: 100,
		camaraFechada: false,
		foto: foto('bambu-a1'),
		fotoOficial: fotoBambu('A1.png')
	},
	// Bambu Lab A2L: versão grande da A1 (mesa 330×320 mm), fonte de até 1000 W.
	// Lançamento recente, sem medições publicadas que bastem: 150 W é ESTIMATIVA,
	// proporcional à área de mesa maior. Troque pelo medido assim que puder.
	{
		id: 'bambu-a2l',
		fabricante: 'Bambu Lab',
		modelo: 'A2L',
		potenciaMediaW: 150,
		vidaUtilHoras: 5000,
		volumeMm: { largura: 330, profundidade: 320, altura: 325 },
		bicoMaxC: 300,
		mesaMaxC: 80,
		camaraFechada: false,
		foto: foto('bambu-a2l'),
		fotoOficial: fotoBambu('a2l-hl38wbwrmum.png')
	},
	// Bambu Lab P1P, P1S e X1C: mesa 256×256 (P1S e X1C fechadas). Medições
	// imprimindo PLA ficam por volta de 100–120 W; a nominal (350 W ou mais) é pico.
	{
		id: 'bambu-p1p',
		fabricante: 'Bambu Lab',
		modelo: 'P1P',
		potenciaMediaW: 110,
		vidaUtilHoras: 5000,
		volumeMm: { largura: 256, profundidade: 256, altura: 256 },
		bicoMaxC: 300,
		mesaMaxC: 100,
		camaraFechada: false,
		foto: foto('bambu-p1p'),
		fotoOficial: null
	},
	{
		id: 'bambu-p1s',
		fabricante: 'Bambu Lab',
		modelo: 'P1S',
		potenciaMediaW: 110,
		vidaUtilHoras: 5000,
		volumeMm: { largura: 256, profundidade: 256, altura: 256 },
		bicoMaxC: 300,
		mesaMaxC: 100,
		camaraFechada: true,
		foto: foto('bambu-p1s'),
		fotoOficial: fotoBambu('P1S.png')
	},
	{
		id: 'bambu-x1c',
		fabricante: 'Bambu Lab',
		modelo: 'X1C',
		potenciaMediaW: 110,
		vidaUtilHoras: 5000,
		volumeMm: { largura: 256, profundidade: 256, altura: 256 },
		bicoMaxC: 300,
		mesaMaxC: 110,
		camaraFechada: true,
		foto: foto('bambu-x1c'),
		fotoOficial: fotoBambu('X1C.png')
	},
	// Creality Ender-3 S1 Pro: fonte de 350 W nominal; medições indicam ~70 W
	// imprimindo PLA. 100 W deixa margem para mesa mais quente e ambiente frio.
	{
		id: 'creality-ender-3-s1-pro',
		fabricante: 'Creality',
		modelo: 'Ender-3 S1 Pro',
		potenciaMediaW: 100,
		vidaUtilHoras: 5000,
		volumeMm: { largura: 220, profundidade: 220, altura: 270 },
		bicoMaxC: 300,
		mesaMaxC: 110,
		camaraFechada: false,
		foto: foto('creality-ender-3-s1-pro'),
		fotoOficial:
			'https://cdn.creality.com/product-detial/us/creality-ender-3-s1-pro-fdm-3d-printer/48ea6b1fe03f8ff09b655f273ef8a498_1080x.jpg'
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

/** O modelo do catálogo pelo `id` (o valor da opção na lista), ou `null`. */
export function modeloPorId(id: string): ModeloImpressora | null {
	return MODELOS_IMPRESSORA.find((m) => m.id === id.trim()) ?? null;
}

/**
 * O modelo do catálogo a partir do que o formulário mandou, ou `null`.
 *
 * Aceita o `id` (o que a lista envia) e também o texto ("A1 mini", "Bambu Lab
 * A1"), que é o que vem de um formulário antigo ou do campo "Outro modelo…".
 */
export function modeloDoCatalogo(valor: string): ModeloImpressora | null {
	return modeloPorId(valor) ?? buscarModelo(valor);
}

/**
 * O texto a gravar no campo `modelo` da impressora.
 *
 * `escolha` é o valor da lista; com `OUTRO_MODELO`, vale o texto livre de
 * `outro`. Se o texto (de um ou de outro) for um modelo do catálogo, grava a
 * grafia do catálogo ("ender 3 s1 pro" → "Ender-3 S1 Pro"); senão, o texto como
 * veio, sem os espaços das pontas. Vazio continua vazio — quem recusa é a
 * action.
 */
export function textoDoModelo(escolha: string, outro = ''): string {
	const valor = (escolha.trim() === OUTRO_MODELO ? outro : escolha).trim();
	return modeloDoCatalogo(valor)?.modelo ?? valor;
}

/**
 * O estado inicial da lista a partir de um modelo guardado ou de um eco.
 *
 * Um modelo do catálogo seleciona a opção dele; qualquer outro texto abre em
 * "Outro modelo…" com o texto no campo livre. Vazio é "nada escolhido".
 */
export function escolhaDoModelo(valor: string, outro = ''): { escolha: string; outro: string } {
	const v = valor.trim();
	if (!v) return { escolha: '', outro: '' };
	if (v === OUTRO_MODELO) return { escolha: OUTRO_MODELO, outro };
	const m = modeloDoCatalogo(v);
	return m ? { escolha: m.id, outro: '' } : { escolha: OUTRO_MODELO, outro: v };
}

/**
 * A foto de uma impressora pelo texto do modelo dela.
 *
 * Na ordem: a foto local do modelo (quando o id está em `FOTOS_DISPONIVEIS`,
 * para quem quer a própria foto ou usa o Carretel sem internet), a foto
 * oficial do fabricante, e por fim a genérica.
 */
export function fotoDaImpressora(modelo: string): string {
	const m = modeloDoCatalogo(modelo);
	if (!m) return FOTO_GENERICA;
	if (m.foto && FOTOS_DISPONIVEIS.includes(m.id)) return m.foto;
	return m.fotoOficial ?? FOTO_GENERICA;
}

/**
 * `onerror` das fotos de impressora: se a foto oficial não carregar (sem
 * internet, endereço mudou), mostra a genérica em vez de um ícone quebrado.
 */
export function trocarPelaGenerica(evento: Event): void {
	const img = evento.currentTarget as HTMLImageElement | null;
	if (img && !img.src.endsWith(FOTO_GENERICA)) img.src = FOTO_GENERICA;
}

/** "256 × 256 × 256 mm". */
export function volumeTexto(m: ModeloImpressora): string {
	const { largura, profundidade, altura } = m.volumeMm;
	return `${largura} × ${profundidade} × ${altura} mm`;
}
