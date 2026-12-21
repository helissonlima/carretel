import { text, type Handle } from '@sveltejs/kit';
import { origemPermitida } from '$lib/server/origem';

// As datas digitadas (`datetime-local`) chegam sem fuso e são lidas no fuso do
// processo. Um container sem `TZ` roda em UTC e gravaria todo horário 3 h
// adiantado. Só quando o processo está em UTC sem `TZ` definido é que o padrão
// vira o horário de Brasília; defina `TZ` para usar outro fuso.
if (!process.env.TZ && Intl.DateTimeFormat().resolvedOptions().timeZone === 'UTC') {
	process.env.TZ = 'America/Sao_Paulo';
	console.warn('[carretel] TZ não definido e processo em UTC; usando America/Sao_Paulo');
}

export const handle: Handle = async ({ event, resolve }) => {
	if (!origemPermitida(event.request)) {
		return text(`Envio de formulário de outro site recusado (${event.request.method}).`, {
			status: 403
		});
	}
	return resolve(event);
};
