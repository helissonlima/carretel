/**
 * Defesa contra envio de formulário por outro site (CSRF).
 *
 * O Carretel não tem login: qualquer página aberta num navegador da mesma rede
 * podia mandar um `<form method="POST">` para ele e apagar impressões, trocar
 * a tarifa ou o token da Bambu. A checagem nativa do SvelteKit compara o
 * `Origin` com UM endereço fixo (`ORIGIN`), e o dono acessa por vários nomes
 * (IP da LAN, nome curto, nome do tailnet) — por isso ela foi desligada em
 * `vite.config.ts` e substituída por esta, que aceita QUALQUER nome desde que
 * a página que enviou seja do mesmo endereço que recebeu.
 */

const METODOS_QUE_ESCREVEM = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const TIPOS_DE_FORMULARIO = [
	'application/x-www-form-urlencoded',
	'multipart/form-data',
	'text/plain'
];

function ehFormulario(request: Request): boolean {
	const tipo = (request.headers.get('content-type') ?? '').split(';', 1)[0].trim().toLowerCase();
	return TIPOS_DE_FORMULARIO.includes(tipo);
}

/** O host (nome:porta) de um endereço, ou null se não for um endereço. */
function hostDe(endereco: string): string | null {
	try {
		return new URL(endereco).host.toLowerCase();
	} catch {
		return null;
	}
}

/**
 * `true` quando a requisição pode seguir.
 *
 * Só interessa o que escreve e chega como formulário (o mesmo recorte da
 * checagem do SvelteKit). Passa quando o navegador diz que a origem é a mesma
 * (`Sec-Fetch-Site: same-origin`) ou quando o host do `Origin` é o host que
 * recebeu a requisição (`Host` ou, atrás de proxy, `X-Forwarded-Host`). Sem
 * `Origin` e sem `Sec-Fetch-Site`, recusa — é o que o SvelteKit também faz.
 */
export function origemPermitida(request: Request): boolean {
	if (!METODOS_QUE_ESCREVEM.has(request.method) || !ehFormulario(request)) return true;

	const site = request.headers.get('sec-fetch-site');
	if (site === 'same-origin') return true;
	if (site === 'cross-site' || site === 'same-site') return false;

	const origem = request.headers.get('origin');
	if (!origem) return false;
	const hostDaOrigem = hostDe(origem);
	if (!hostDaOrigem) return false;

	const recebidos = [request.headers.get('x-forwarded-host'), request.headers.get('host')]
		.flatMap((h) => (h ?? '').split(','))
		.map((h) => h.trim().toLowerCase())
		.filter(Boolean);
	return recebidos.includes(hostDaOrigem);
}
