import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		sveltekit({
			// O dono acessa pelo IP da LAN, pelo nome do tailnet e pelo nome curto
			// da máquina, e a checagem nativa do Kit só aceita UM `ORIGIN` fixo: por
			// qualquer outro nome, todo POST voltava 403. Ela fica desligada aqui e é
			// SUBSTITUÍDA pela de `src/hooks.server.ts` (`$lib/server/origem`), que
			// aceita qualquer nome desde que a página que enviou seja do mesmo
			// endereço que recebeu. Não remova uma sem a outra.
			csrf: { trustedOrigins: ['*'] },

			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			// Adapter fixo (Node), sem auto-detecção.
			// See https://svelte.dev/docs/kit/adapters for more information about adapters.
			adapter: adapter()
		})
	],
	test: {
		// `scripts/**` deixa o vitest achar testes dos geradores de catálogo, se houver.
		include: ['src/**/*.test.ts', 'scripts/**/*.test.ts']
	}
});
