<script lang="ts">
	import { enhance } from '$app/forms';
	import Entrada from '$lib/componentes/Entrada.svelte';
	import Escolha from '$lib/componentes/Escolha.svelte';
	import Estado from '$lib/componentes/Estado.svelte';
	import Icone from '$lib/componentes/Icone.svelte';
	import { centavosParaTexto } from '$lib/dinheiro';
	import { erroDeCampo } from '$lib/erro-campo';
	import { dataCurta, frase, massa, numero, reais } from '$lib/formato';
	import { ESTADO_DO_PEDIDO, NOME_DO_STATUS } from '../status';

	let { data, form } = $props();

	const p = $derived(data.pedido);
	const c = $derived(data.conta);
	const erro = $derived(erroDeCampo(form) ?? undefined);
	const digitado = $derived(
		((form as { valores?: Record<string, string> } | null)?.valores ?? {}) as Record<string, string>
	);
	const editando = $derived(data.editando || !!erro);
	const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
	const custoDa = (i: {
		custoTotalCents: number;
		custoMaoDeObraCents: number;
		custoInsumosCents: number;
	}) => i.custoTotalCents + i.custoMaoDeObraCents + i.custoInsumosCents;
</script>

<header class="topo">
	<a class="voltar" href="/pedidos"><Icone nome="voltar" tamanho={16} />Pedidos</a>
	<h1>{p.cliente}</h1>
	<Estado estado={ESTADO_DO_PEDIDO[p.status]} nome={NOME_DO_STATUS[p.status]} />
	<div class="topo__acoes">
		{#if !editando}
			<a class="acao acao--miuda" href="/pedidos/{p.id}?editar">
				<Icone nome="editar" tamanho={16} />Editar
			</a>
		{/if}
	</div>
</header>

{#if form?.erro && !erro}
	<p class="retorno retorno--falha" role="alert"><Icone nome="falha" />{frase(form.erro)}</p>
{:else if form?.aviso}
	<p class="retorno" role="status"><Icone nome="sucesso" />{form.aviso}</p>
{/if}

{#if data.excluindo}
	<section class="folha confirmar" aria-labelledby="titulo-excluir-pedido">
		<h2 id="titulo-excluir-pedido">Excluir o pedido de {p.cliente}?</h2>
		<p>
			As {plural(data.impressoes.length, 'impressão continua', 'impressões continuam')} no histórico,
			só sem pedido. Não dá para desfazer.
		</p>
		<div class="crt-acoes">
			<form method="POST" action="?/excluir">
				<input type="hidden" name="confirmar" value="1" />
				<button class="acao acao--perigo" type="submit">
					<Icone nome="excluir" tamanho={18} />Excluir pedido
				</button>
			</form>
			<a class="acao acao--fantasma" href="/pedidos/{p.id}">Manter</a>
		</div>
	</section>
{/if}

{#if editando}
	<section class="folha" aria-labelledby="titulo-editar-pedido">
		<h2 id="titulo-editar-pedido">Corrigir o pedido</h2>
		<form class="crt-corpo" method="POST" action="?/editar">
			<div class="crt-grade" style="--crt-min: 220px">
				<Entrada
					rotulo="cliente"
					nome="cliente"
					required
					value={digitado.cliente ?? p.cliente}
					{erro}
				/>
				<Entrada
					rotulo="o que foi pedido"
					nome="descricao"
					value={digitado.descricao ?? p.descricao ?? ''}
					{erro}
				/>
				<Entrada
					rotulo="preço cobrado (R$)"
					nome="preco"
					inputmode="decimal"
					value={digitado.preco ??
						(p.precoCobradoCents === null ? '' : centavosParaTexto(p.precoCobradoCents))}
					{erro}
					placeholder="Em branco: a combinar"
				/>
				<Escolha rotulo="situação" nome="status" temOpcoes {erro}>
					{#each ['aberto', 'entregue', 'cancelado'] as const as s (s)}
						<option value={s} selected={(digitado.status ?? p.status) === s}>
							{NOME_DO_STATUS[s]}
						</option>
					{/each}
				</Escolha>
			</div>
			<Entrada
				rotulo="observações"
				nome="observacoes"
				value={digitado.observacoes ?? p.observacoes ?? ''}
				{erro}
			/>
			<div class="crt-acoes">
				<button class="acao acao--sinal" type="submit">Salvar pedido</button>
				<a class="acao acao--fantasma" href="/pedidos/{p.id}">Cancelar</a>
				<a class="acao acao--perigo acao--fim" href="/pedidos/{p.id}?excluir">
					<Icone nome="excluir" tamanho={18} />Excluir
				</a>
			</div>
		</form>
	</section>
{/if}

<!-- A conta: quanto custou, quanto foi cobrado e o que sobrou. -->
<section class="vidro resumo pedido-conta" aria-labelledby="titulo-conta">
	<h2 class="resumo__titulo" id="titulo-conta">
		{p.descricao ?? 'Pedido'} · criado em {dataCurta(p.criadoEm)}{p.entregueEm
			? ` · entregue em ${dataCurta(p.entregueEm)}`
			: ''}
	</h2>
	{#if p.precoCobradoCents !== null}
		<p class="resumo__total">
			<strong class="num">{reais(p.precoCobradoCents)}</strong>
			<span>cobrado</span>
		</p>
	{:else}
		<p class="resumo__total">
			<strong class="num">{c.sugeridoCents === null ? '—' : reais(c.sugeridoCents)}</strong>
			<span>sugerido · preço a combinar</span>
		</p>
	{/if}
	<ul class="venda__conta">
		<li>
			<span>
				Custo de {plural(data.impressoes.length, 'impressão', 'impressões')}, {plural(
					c.unidades,
					'unidade',
					'unidades'
				)}
			</span><strong>{reais(c.custoCents)}</strong>
		</li>
		{#if c.taxasCents !== null && c.taxasCents > 0}
			<li><span>Taxa e imposto sobre o cobrado</span><strong>{reais(c.taxasCents)}</strong></li>
		{/if}
		{#if c.lucroCents !== null}
			<li class="venda__conta-total" class:pedido-conta__prejuizo={c.lucroCents < 0}>
				<span>{c.lucroCents < 0 ? 'Prejuízo' : 'Lucro'}</span><strong>
					{reais(Math.abs(c.lucroCents))}
				</strong>
			</li>
		{/if}
		{#if c.minimoCents !== null && data.impressoes.length > 0}
			<li><span>Preço mínimo (sem prejuízo)</span><strong>{reais(c.minimoCents)}</strong></li>
		{/if}
		{#if c.sugeridoCents !== null && p.precoCobradoCents !== null && data.impressoes.length > 0}
			<li><span>Preço sugerido</span><strong>{reais(c.sugeridoCents)}</strong></li>
		{/if}
	</ul>
	<p class="nota">
		Margem de {numero(data.venda.margemPct, 0)}%{data.venda.taxaVendaPct > 0
			? `, taxa do marketplace de ${numero(data.venda.taxaVendaPct, 1)}%`
			: ''}{data.venda.impostoPct > 0 ? `, imposto de ${numero(data.venda.impostoPct, 1)}%` : ''}.
		<a href="/config#venda">Mudar em Configurações</a>
	</p>
	{#if p.observacoes}<p class="nota">{p.observacoes}</p>{/if}
</section>

<section class="vidro" aria-labelledby="titulo-impressoes-pedido">
	<header class="topo">
		<h2 class="titulo-secao" id="titulo-impressoes-pedido">Impressões do pedido</h2>
	</header>
	{#if data.impressoes.length > 0}
		<ul class="pedido-itens">
			{#each data.impressoes as i (i.id)}
				<li>
					<a href="/impressoes/{i.id}">
						<strong>{i.nomeLivre}</strong>
						<small>
							{dataCurta(i.inicioEm)} · {massa(i.gramas)} · {plural(
								i.unidades,
								'unidade',
								'unidades'
							)}
						</small>
					</a>
					<strong class="num">{reais(custoDa(i))}</strong>
					<form method="POST" action="?/desvincular" use:enhance>
						<input type="hidden" name="impressao" value={i.id} />
						<button class="acao acao--fantasma acao--miuda" type="submit">Tirar</button>
					</form>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="nota">Nenhuma impressão neste pedido ainda. Adicione abaixo.</p>
	{/if}

	{#if data.candidatas.length > 0}
		<details class="cadastro-detalhes" open={data.impressoes.length === 0}>
			<summary>Adicionar impressões</summary>
			<form class="crt-corpo" method="POST" action="?/vincular" use:enhance>
				<ul class="pedido-candidatas">
					{#each data.candidatas as i (i.id)}
						<li>
							<label class="crt-opcao">
								<input type="checkbox" name="impressao" value={i.id} />
								<span>
									{i.nomeLivre}
									<small class="crt-dica">
										{dataCurta(i.inicioEm)} · {plural(i.unidades, 'unidade', 'unidades')} · {reais(
											custoDa(i)
										)}
									</small>
								</span>
							</label>
						</li>
					{/each}
				</ul>
				<div class="crt-acoes">
					<button class="acao acao--sinal" type="submit">Adicionar ao pedido</button>
				</div>
			</form>
		</details>
	{:else}
		<p class="nota">Todas as impressões já estão em algum pedido.</p>
	{/if}
</section>
