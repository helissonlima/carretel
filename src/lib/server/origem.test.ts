import { describe, expect, it } from 'vitest';
import { origemPermitida } from './origem';

const post = (headers: Record<string, string>, metodo = 'POST') =>
	new Request('http://carretel.local/rolos?/excluir', {
		method: metodo,
		headers: { 'content-type': 'application/x-www-form-urlencoded', ...headers },
		body: metodo === 'GET' ? undefined : 'id=1'
	});

// Regressão 2026-12-20: `csrf.trustedOrigins: ['*']` desligava a checagem de
// origem, e qualquer página aberta na mesma rede podia apagar dados.
describe('origemPermitida', () => {
	it('recusa formulário enviado por outro site', () => {
		expect(
			origemPermitida(post({ host: '192.168.0.10:3000', origin: 'http://malicioso.example' }))
		).toBe(false);
		expect(
			origemPermitida(post({ host: '192.168.0.10:3000', 'sec-fetch-site': 'cross-site' }))
		).toBe(false);
	});

	it('aceita qualquer nome da máquina, desde que seja o mesmo que recebeu', () => {
		for (const host of ['192.168.0.10:3000', 'zimacube:3000', 'zimacube.tailnet.ts.net']) {
			expect(origemPermitida(post({ host, origin: `http://${host}` }))).toBe(true);
		}
	});

	it('aceita atrás de proxy HTTPS pelo X-Forwarded-Host', () => {
		expect(
			origemPermitida(
				post({
					host: '127.0.0.1:3000',
					'x-forwarded-host': 'zimacube.tailnet.ts.net',
					origin: 'https://zimacube.tailnet.ts.net'
				})
			)
		).toBe(true);
	});

	it('confia no navegador quando ele diz que é a mesma origem', () => {
		expect(origemPermitida(post({ host: 'a', 'sec-fetch-site': 'same-origin' }))).toBe(true);
	});

	it('recusa formulário sem Origin nem Sec-Fetch-Site', () => {
		expect(origemPermitida(post({ host: 'zimacube:3000' }))).toBe(false);
	});

	it('não mexe em GET nem em requisição que não é formulário', () => {
		expect(origemPermitida(post({ host: 'a', origin: 'http://b' }, 'GET'))).toBe(true);
		const json = new Request('http://a/x', {
			method: 'POST',
			headers: { 'content-type': 'application/json', host: 'a', origin: 'http://b' },
			body: '{}'
		});
		expect(origemPermitida(json)).toBe(true);
	});
});
