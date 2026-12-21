<script lang="ts">
	/**
	 * A lista de modelos do cadastro e da edição de impressora.
	 *
	 * Sem JavaScript ela já funciona: a `<select name="modelo">` envia o id do
	 * catálogo, e o campo "outro modelo" fica sempre à vista, para a máquina
	 * que não está na lista (o servidor só lê esse campo quando a lista vem com
	 * "Outro modelo…"). Com JavaScript, o campo livre só aparece com "Outro
	 * modelo…" escolhido, e a ficha do modelo (foto e dados técnicos) acompanha
	 * a escolha. Quem preenche os OUTROS campos do formulário é a página, pelo
	 * `onescolha`.
	 */
	import { onMount, untrack } from 'svelte';
	import type { ErroDeCampo } from '$lib/erro-campo';
	import { frase } from '$lib/formato';
	import Entrada from '$lib/componentes/Entrada.svelte';
	import {
		MODELOS_IMPRESSORA,
		OUTRO_MODELO,
		fotoDaImpressora,
		trocarPelaGenerica,
		modeloPorId,
		nomeCompleto,
		volumeTexto,
		type ModeloImpressora
	} from '$lib/modelos-impressora';

	interface Props {
		/** O valor inicial da lista: id do catálogo, `OUTRO_MODELO` ou vazio. */
		escolhaInicial: string;
		/** O texto inicial do campo livre (só vale com `OUTRO_MODELO`). */
		outroInicial: string;
		erro?: ErroDeCampo;
		/** Chamado quando quem preenche troca a escolha (não no carregamento). */
		onescolha?: (modelo: ModeloImpressora | null, form: HTMLFormElement) => void;
	}

	let { escolhaInicial, outroInicial, erro, onescolha }: Props = $props();

	const id = $props.id();
	const idErro = `${id}-erro`;

	let escolha = $state(untrack(() => escolhaInicial));
	let outro = $state(untrack(() => outroInicial));
	// O eco de um erro (ou a impressora aberta na edição) manda no estado.
	$effect.pre(() => {
		escolha = escolhaInicial;
		outro = outroInicial;
	});

	let interativo = $state(false);
	let lista = $state<HTMLSelectElement>();

	onMount(() => {
		interativo = true;
		// `form.reset()` (o `use:enhance` faz isso depois de salvar) volta a
		// lista à primeira opção sem avisar o Svelte: o estado é realinhado logo
		// depois, para a ficha e o campo livre não ficarem do modelo anterior.
		const form = lista?.form;
		if (!form) return;
		const aoLimpar = () =>
			setTimeout(() => {
				escolha = escolhaInicial;
				outro = outroInicial;
				if (lista) lista.value = escolha;
			});
		form.addEventListener('reset', aoLimpar);
		return () => form.removeEventListener('reset', aoLimpar);
	});

	const fabricantes = [...new Set(MODELOS_IMPRESSORA.map((m) => m.fabricante))];
	const escolhido = $derived(modeloPorId(escolha));
	const mostraOutro = $derived(!interativo || escolha === OUTRO_MODELO);
	const invalido = $derived(erro?.campo === 'modelo');

	function trocar(e: Event & { currentTarget: HTMLSelectElement }) {
		escolha = e.currentTarget.value;
		const form = e.currentTarget.form;
		if (form) onescolha?.(modeloPorId(escolha), form);
	}
</script>

<div class="crt-campo">
	<label class="rotulo" for={id}>modelo</label>
	<select
		{id}
		name="modelo"
		required
		bind:this={lista}
		value={escolha}
		onchange={trocar}
		aria-invalid={invalido ? 'true' : undefined}
		aria-describedby={invalido ? idErro : undefined}
	>
		<option value="">Escolha o modelo</option>
		{#each fabricantes as fabricante (fabricante)}
			<optgroup label={fabricante}>
				{#each MODELOS_IMPRESSORA.filter((m) => m.fabricante === fabricante) as m (m.id)}
					<option value={m.id}>{nomeCompleto(m)}</option>
				{/each}
			</optgroup>
		{/each}
		<option value={OUTRO_MODELO}>Outro modelo…</option>
	</select>
	{#if invalido}
		<span class="crt-erro" id={idErro}>{frase(erro?.mensagem ?? '')}</span>
	{/if}
</div>

{#if mostraOutro}
	<Entrada
		rotulo={interativo ? 'qual modelo' : 'outro modelo (se não estiver na lista)'}
		nome="modeloOutro"
		required={interativo}
		value={outro}
		oninput={(e: Event & { currentTarget: HTMLInputElement }) => (outro = e.currentTarget.value)}
		{erro}
		placeholder="Prusa MK4, Ender-3 V3"
		autocomplete="off"
	/>
{/if}

{#if escolhido}
	<figure class="ficha-modelo" aria-label="Ficha da {nomeCompleto(escolhido)}">
		<img
			class="ficha-modelo__foto"
			src={fotoDaImpressora(escolhido.modelo)}
			onerror={trocarPelaGenerica}
			alt="Foto da {nomeCompleto(escolhido)}"
			width="640"
			height="640"
		/>
		<figcaption>
			<strong>{nomeCompleto(escolhido)}</strong>
			<dl>
				<div>
					<dt>Volume</dt>
					<dd class="num">{volumeTexto(escolhido)}</dd>
				</div>
				<div>
					<dt>Bico até</dt>
					<dd class="num">{escolhido.bicoMaxC} °C</dd>
				</div>
				<div>
					<dt>Mesa até</dt>
					<dd class="num">{escolhido.mesaMaxC} °C</dd>
				</div>
				<div>
					<dt>Câmara</dt>
					<dd>{escolhido.camaraFechada ? 'Fechada' : 'Aberta'}</dd>
				</div>
				<div>
					<dt>Potência típica</dt>
					<dd class="num">{escolhido.potenciaMediaW} W (estimativa)</dd>
				</div>
			</dl>
		</figcaption>
	</figure>
{/if}

<style>
	.ficha-modelo {
		grid-column: 1 / -1;
		display: grid;
		grid-template-columns: minmax(96px, 140px) minmax(0, 1fr);
		align-items: center;
		gap: 12px 20px;
		margin: 0;
		padding: 12px 16px;
		border-radius: var(--raio);
		background: var(--estudio);
	}
	.ficha-modelo__foto {
		display: block;
		width: 100%;
		height: auto;
	}
	.ficha-modelo strong {
		display: block;
		margin-bottom: 8px;
		font-size: 16px;
		font-weight: 800;
	}
	.ficha-modelo dl {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
		gap: 8px 16px;
	}
	.ficha-modelo dt {
		color: var(--tinta-3);
		font-size: 12.5px;
		font-weight: 700;
	}
	.ficha-modelo dd {
		margin: 2px 0 0;
		font-size: 14.5px;
		font-weight: 700;
	}
</style>
