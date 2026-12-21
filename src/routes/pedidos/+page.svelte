<script lang="ts">
	import { enhance } from '$app/forms';
	import Entrada from '$lib/componentes/Entrada.svelte';
	import Estado from '$lib/componentes/Estado.svelte';
	import Icone from '$lib/componentes/Icone.svelte';
	import { erroDeCampo } from '$lib/erro-campo';
	import { dataCurta, frase, reais } from '$lib/formato';
	import { ESTADO_DO_PEDIDO, NOME_DO_STATUS } from './status';

	let { data, form } = $props();

	const erro = $derived(erroDeCampo(form) ?? undefined);
	const digitado = $derived(
		((form as { valores?: Record<string, string> } | null)?.valores ?? {}) as Record<string, string>
	);
	const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
</script>

<header class="topo">
	<h1>Pedidos</h1>
	{#if data.pedidos.length > 0}
		<p class="topo__dado">
			{plural(data.resumo.abertos, 'aberto', 'abertos')}, {plural(
				data.resumo.entregues,
				'entregue',
				'entregues'
			)}
		</p>
	{/if}
</header>

{#if form?.erro && !erro}
	<p class="retorno retorno--falha" role="alert"><Icone nome="falha" />{frase(form.erro)}</p>
{/if}

{#if data.pedidos.length > 0}
	<section class="vidro pedidos-resumo" aria-label="Resumo dos pedidos">
		<dl class="periodo__numeros">
			<div>
				<dt><Icone nome="pedidos" tamanho={16} />A receber</dt>
				<dd>{reais(data.resumo.aReceberCents)}</dd>
			</div>
			<div>
				<dt><Icone nome="sucesso" tamanho={16} />Faturado</dt>
				<dd>{reais(data.resumo.faturadoCents)}</dd>
			</div>
			<div>
				<dt><Icone nome="etiqueta" tamanho={16} />Lucro entregue</dt>
				<dd>{reais(data.resumo.lucroCents)}</dd>
			</div>
		</dl>
	</section>

	<section class="vidro" aria-labelledby="titulo-lista-pedidos">
		<h2 class="so-leitor" id="titulo-lista-pedidos">Lista de pedidos</h2>
		<div class="tabela-rolagem">
			<table class="pedidos-tabela">
				<thead>
					<tr>
						<th>Cliente</th>
						<th>Situação</th>
						<th class="crt-num">Impressões</th>
						<th class="crt-num">Custo</th>
						<th class="crt-num">Cobrado</th>
						<th class="crt-num">Lucro</th>
					</tr>
				</thead>
				<tbody>
					{#each data.pedidos as p (p.id)}
						<tr>
							<td>
								<a class="pedidos-tabela__cliente" href="/pedidos/{p.id}">{p.cliente}</a>
								<small>{p.descricao ?? dataCurta(p.criadoEm)}</small>
							</td>
							<td>
								<Estado estado={ESTADO_DO_PEDIDO[p.status]} nome={NOME_DO_STATUS[p.status]} />
							</td>
							<td class="crt-num">{p.impressoes}</td>
							<td class="crt-num">{reais(p.conta.custoCents)}</td>
							<td class="crt-num">
								{p.precoCobradoCents === null ? 'a combinar' : reais(p.precoCobradoCents)}
							</td>
							<td class="crt-num" class:pedidos-tabela__prejuizo={(p.conta.lucroCents ?? 0) < 0}>
								{p.conta.lucroCents === null ? '—' : reais(p.conta.lucroCents)}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>
{:else}
	<div class="vazio-estado vidro">
		<Icone nome="pedidos" tamanho={40} />
		<p>
			Nenhum pedido ainda. Um pedido junta as impressões de um cliente e mostra quanto custaram,
			quanto foi cobrado e quanto sobrou.
		</p>
	</div>
{/if}

<details class="folha recolhivel" id="novo" open={!!erro || data.pedidos.length === 0}>
	<summary><Icone nome="registrar" tamanho={18} />Novo pedido</summary>
	<form class="crt-corpo" method="POST" action="?/criar" use:enhance>
		<div class="crt-grade" style="--crt-min: 220px">
			<Entrada
				rotulo="cliente"
				nome="cliente"
				required
				value={digitado.cliente ?? ''}
				{erro}
				placeholder="Nome de quem comprou"
			/>
			<Entrada
				rotulo="o que foi pedido"
				nome="descricao"
				value={digitado.descricao ?? ''}
				{erro}
				placeholder="10 chaveiros, suporte de fone"
			/>
			<Entrada
				rotulo="preço cobrado (R$)"
				nome="preco"
				inputmode="decimal"
				value={digitado.preco ?? ''}
				{erro}
				placeholder="Em branco: a combinar"
				dica="O total do pedido. Dá para preencher depois."
			/>
		</div>
		<input type="hidden" name="status" value="aberto" />
		<div class="crt-acoes">
			<button class="acao acao--sinal" type="submit">Criar pedido</button>
		</div>
	</form>
</details>
