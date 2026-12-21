/**
 * Converte o texto de duração digitado no formulário em segundos.
 *
 * Formatos aceitos:
 * - Horas decimais com sufixo "h": "3.6h", "0.5h" (aceita "H" maiúsculo).
 * - hh:mm: "3:36", "0:45". Minutos precisam estar em 0-59 e só pode haver um
 *   ":" — "1:75" e "1:2:3" são rejeitados (viram `null`) em vez de interpretados
 *   em silêncio, porque são erro de digitação plausível, não duração real.
 * - Horas e minutos com "h": "3h30", "3h 30", "3h30min" (minutos em 0-59).
 * - Número puro, interpretado como minutos: "215".
 *
 * Vírgula é aceita como separador decimal, equivalente ao ponto — decisão
 * documentada aqui porque o brief só previa ponto: "3,6h" produz o mesmo
 * resultado que "3.6h". Diferente de `textoParaCentavos` (dinheiro.ts), não
 * há ambiguidade de separador de milhar a resolver, então a troca direta
 * vírgula→ponto é suficiente.
 *
 * Espaços ao redor do texto inteiro, entre o número e o "h", ou ao redor do
 * ":" em hh:mm são tolerados.
 *
 * Devolve `null` para texto vazio, não numérico, negativo ou malformado, e 0
 * só quando o texto realmente diz zero. Quem chama decide o que fazer com o
 * `null`: o registro aceita duração em branco como 0 (dado que se completa
 * depois), mas recusa texto que não entendeu; a edição recusa os dois. Um 0
 * silencioso zeraria energia e depreciação, tiraria a impressão do horímetro
 * e congelaria esse custo — por isso não existe mais a versão que "satura"
 * em zero.
 */
export function duracaoEmSegundos(textoBruto: string): number | null {
	const bruto = String(textoBruto ?? '').trim();
	if (!bruto) return null;

	const texto = bruto.replace(',', '.');

	// "3h30", "3h 30", "3h30min", "0h45m": horas inteiras seguidas de minutos.
	const horasEMinutos = /^(\d+)\s*h\s*(\d{1,2})\s*(?:min|m)?$/i.exec(texto);
	if (horasEMinutos) {
		const horas = Number(horasEMinutos[1]);
		const minutos = Number(horasEMinutos[2]);
		if (minutos >= 60) return null;
		return horas * 3600 + minutos * 60;
	}

	if (/h$/i.test(texto)) {
		const horas = Number(texto.slice(0, -1).trim());
		if (!Number.isFinite(horas) || horas < 0) return null;
		return Math.round(horas * 3600);
	}

	if (texto.includes(':')) {
		const partes = texto.split(':');
		// Mais de um ":" ("1:2:3") é formato malformado, não hh:mm — rejeita
		// em vez de descartar o terceiro segmento em silêncio.
		if (partes.length !== 2) return null;

		const [horaTexto, minutoTexto] = partes;
		const horasBrutas = Number(horaTexto.trim());
		const minutosBrutos = Number(minutoTexto.trim());
		const horas = Number.isFinite(horasBrutas) ? horasBrutas : 0;
		const minutos = Number.isFinite(minutosBrutos) ? minutosBrutos : 0;
		// Minutos fora de 0-59 são erro de digitação plausível ("1:75"), não
		// uma duração válida — rejeita em vez de deixar virar 2h15 silenciosamente.
		if (horas < 0 || minutos < 0 || minutos >= 60) return null;
		return Math.round(horas * 3600 + minutos * 60);
	}

	const minutos = Number(texto);
	if (!Number.isFinite(minutos) || minutos < 0) return null;
	return Math.round(minutos * 60);
}
