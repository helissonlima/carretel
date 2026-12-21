<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { salvarESair } from '$lib/edicao';
	import Entrada from '$lib/componentes/Entrada.svelte';
	import FiguraRolo from '$lib/componentes/FiguraRolo.svelte';
	import Icone from '$lib/componentes/Icone.svelte';
	import { centavosParaTexto } from '$lib/dinheiro';
	import { erroDeCampo } from '$lib/erro-campo';
	import { comUnidade, dataHora, frase, reais } from '$lib/formato';
	import { ROTULO_MANUTENCAO, TIPOS_MANUTENCAO } from '$lib/manutencao';
	import {
		MODELOS_IMPRESSORA,
		POTENCIA_PADRAO_W,
		VIDA_UTIL_PADRAO_HORAS,
		escolhaDoModelo,
		fotoDaImpressora,
		trocarPelaGenerica,
		podeSugerir,
		type ModeloImpressora
	} from '$lib/modelos-impressora';
	import SeletorModelo from './SeletorModelo.svelte';

	let { data, form } = $props();

	// O erro amarrado ao campo, e o que foi digitado. Os formulários desta tela
	// têm nomes de campo em comum, então o erro só marca o formulário de onde
	// veio — quem diz é o `editandoId` (edição) ou o `manutencaoDe` (manutenção).
	const erro = $derived(erroDeCampo(form) ?? undefined);
	const digitado = $derived((form?.valores ?? {}) as Record<string, string>);
	const dono = $derived(form as unknown as { editandoId?: number; manutencaoDe?: number } | null);
	const doCadastro = $derived(!dono?.editandoId && !dono?.manutencaoDe);
	const erroDaEdicao = $derived(dono?.editandoId ? erro : undefined);
	const erroDoCadastro = $derived(doCadastro ? erro : undefined);
	const digitadoDaEdicao = $derived(dono?.editandoId ? digitado : {});
	const digitadoDoCadastro = $derived(doCadastro ? digitado : {});
	const erroDaManutencao = $derived(dono?.manutencaoDe ? erro : undefined);
	const digitadoDaManutencao = $derived(dono?.manutencaoDe ? digitado : {});

	// As horas de todas as máquinas, somadas das MESMAS horas que cada uma mostra.
	const horasDaBancada = $derived(data.impressoras.reduce((soma, i) => soma + i.horas, 0));
	const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

	// Uma correção salva sai do modo de edição (ver `$lib/edicao`); o aviso vem
	// do retorno da action (sem JavaScript) ou do estado da navegação (com).
	const salva = $derived(
		form?.sucesso ? { recalculadas: form.recalculadas ?? 0 } : (page.state.correcaoSalva ?? null)
	);

	// O endereço da action leva junto o `editar`: sem JavaScript a página volta do
	// servidor NESSE endereço, e é por ele que uma correção recusada reabre a
	// folha com o que foi digitado. Salva, a folha sai — com ou sem script.
	const acabouDeSalvar = $derived(form?.sucesso === true && typeof form.recalculadas === 'number');
	const editando = $derived(acabouDeSalvar ? null : data.editando);
	const excluindo = $derived(data.excluindo);
	const manutencao = $derived(data.manutencao);
	const excluindoManutencao = $derived(
		manutencao?.lista.find((m) => m.id === manutencao.excluindoId) ?? null
	);
	const totalDaManutencao = $derived(
		manutencao ? manutencao.lista.reduce((soma, m) => soma + m.custoCents, 0) : 0
	);
	const resumoManutencao = (quantidade: number, totalCents: number) =>
		quantidade === 0
			? 'Nenhuma manutenção'
			: `${plural(quantidade, 'manutenção', 'manutenções')} · ${reais(totalCents)}`;
	const impedimento = $derived(
		excluindo && (excluindo.dependentes.impressoes > 0 || excluindo.dependentes.manutencoes > 0)
	);

	// ── Catálogo de modelos ────────────────────────────────────────────────
	// O modelo é escolhido numa LISTA (`SeletorModelo`), que funciona sem
	// JavaScript. O pré-preenchimento do nome, da potência e da vida útil é
	// melhoria: os campos seguem sem controle (`value` inicial), e o script só
	// escreve neles quando `podeSugerir` deixa — vazio, no padrão, ou numa
	// sugestão anterior que ninguém mexeu. Valor medido e digitado não é
	// atropelado.
	type ComCampo = Event & { currentTarget: HTMLInputElement };

	const sugestoesPotencia = [...new Set(MODELOS_IMPRESSORA.map((m) => m.potenciaMediaW))];
	const sugestoesVida = [...new Set(MODELOS_IMPRESSORA.map((m) => m.vidaUtilHoras))];
	const nomesDoCatalogo = MODELOS_IMPRESSORA.map((m) => m.modelo);

	function sugerir(
		form: HTMLFormElement,
		nome: string,
		valor: number,
		padrao: number,
		sugestoes: readonly number[]
	) {
		const campo = form.elements.namedItem(nome);
		if (!(campo instanceof HTMLInputElement)) return;
		if (podeSugerir(campo.value, padrao, sugestoes, campo.dataset.mexido === '1')) {
			campo.value = String(valor);
		}
	}

	function preencherDoModelo(m: ModeloImpressora | null, form: HTMLFormElement) {
		if (!m) return;
		// O nome só é sugerido vazio, ou quando ainda é o nome de outro modelo
		// escolhido antes e ninguém mexeu nele (trocar A1 por P1S leva o nome junto).
		const nome = form.elements.namedItem('nome');
		if (
			nome instanceof HTMLInputElement &&
			(!nome.value.trim() || (nome.dataset.mexido !== '1' && nomesDoCatalogo.includes(nome.value)))
		) {
			nome.value = m.modelo;
		}
		sugerir(form, 'potenciaMediaW', m.potenciaMediaW, POTENCIA_PADRAO_W, sugestoesPotencia);
		sugerir(form, 'vidaUtilHoras', m.vidaUtilHoras, VIDA_UTIL_PADRAO_HORAS, sugestoesVida);
	}

	// Mexer à mão num campo marca o campo: daí em diante só vazio ou padrão
	// deixam o modelo sobrescrever. O marcador vive no próprio `<input>`, e some
	// com ele (o formulário de edição é recriado a cada impressora) ou quando o
	// formulário é limpo depois de salvar.
	function marcarMexido(e: ComCampo) {
		e.currentTarget.dataset.mexido = '1';
	}
	function desmarcarMexidos(e: Event) {
		const form = e.currentTarget as HTMLFormElement;
		for (const campo of form.querySelectorAll<HTMLInputElement>('input[data-mexido]')) {
			delete campo.dataset.mexido;
		}
	}

	// A escolha inicial da lista: o eco de um erro, ou o que estava guardado.
	// Um modelo fora do catálogo abre em "Outro modelo…" com o texto preenchido.
	const inicialDoCadastro = $derived(
		escolhaDoModelo(digitadoDoCadastro.modelo ?? '', digitadoDoCadastro.modeloOutro ?? '')
	);
	const inicialDaEdicao = $derived(
		!editando
			? { escolha: '', outro: '' }
			: digitadoDaEdicao.modelo !== undefined
				? escolhaDoModelo(digitadoDaEdicao.modelo, digitadoDaEdicao.modeloOutro ?? '')
				: escolhaDoModelo(editando.modelo)
	);
</script>

<header class="topo">
	<h1>Impressoras</h1>
	{#if data.impressoras.length > 0}
		<p class="topo__dado">
			{plural(data.impressoras.length, 'máquina', 'máquinas')}, {comUnidade(horasDaBancada, 'h')} de uso
		</p>
	{/if}
</header>

{#if form?.erro}
	<p class="retorno retorno--falha" role="alert"><Icone nome="falha" />{frase(form.erro)}</p>
{:else if salva}
	<p class="retorno" role="status">
		<Icone nome="sucesso" />{salva.recalculadas
			? `Impressora salva, com ${plural(salva.recalculadas, 'impressão recalculada', 'impressões recalculadas')}.`
			: 'Impressora salva.'}
	</p>
{/if}

{#if excluindo}
	<section class="folha confirmar" aria-labelledby="titulo-excluir">
		<h2 id="titulo-excluir">Excluir {excluindo.nome}?</h2>
		{#if impedimento}
			<p>
				{plural(excluindo.dependentes.impressoes, 'impressão depende', 'impressões dependem')} desta máquina{excluindo
					.dependentes.manutencoes > 0
					? `, e ${plural(excluindo.dependentes.manutencoes, 'manutenção', 'manutenções')} também`
					: ''}. Excluir apagaria a origem desse custo. Se ela saiu de uso, desmarque “Ativa” na
				edição.
			</p>
			<div class="crt-acoes">
				<a class="acao" href="/impressoras?editar={excluindo.id}">
					<Icone nome="editar" tamanho={18} />Editar
				</a>
				<a class="acao acao--fantasma" href="/impressoras">Voltar</a>
			</div>
		{:else}
			<p>Nenhuma impressão e nenhuma manutenção dependem dela. Não dá para desfazer.</p>
			<div class="crt-acoes">
				<form method="POST" action="?/excluir" use:enhance>
					<input type="hidden" name="id" value={excluindo.id} />
					<input type="hidden" name="confirmar" value="1" />
					<button class="acao acao--perigo" type="submit">
						<Icone nome="excluir" tamanho={18} />Excluir impressora
					</button>
				</form>
				<a class="acao acao--fantasma" href="/impressoras">Manter</a>
			</div>
		{/if}
	</section>
{/if}

{#if manutencao}
	<!--
		A manutenção de uma máquina: o que já se gastou nela e o registro de uma
		nova. Aberta por `?manutencao=<id>`, como a edição, e funciona sem
		JavaScript; excluir passa por uma confirmação servida no mesmo endereço.
	-->
	<section class="folha manutencao" id="manutencao" aria-labelledby="titulo-manutencao">
		<header class="manutencao__cabeca">
			<h2 id="titulo-manutencao">Manutenção da {manutencao.nome}</h2>
			<span class="topo__dado">
				{resumoManutencao(manutencao.lista.length, totalDaManutencao)}, horímetro em {comUnidade(
					manutencao.horas,
					'h'
				)}
			</span>
		</header>
		<p class="crt-dica">
			O custo é rateado pelas horas da máquina nas impressões registradas daqui em diante; as já
			registradas mantêm o custo, a menos que você as recalcule na edição da impressora.
		</p>

		{#if form?.manutencaoRegistrada}
			<p class="retorno" role="status"><Icone nome="sucesso" />Manutenção registrada.</p>
		{/if}

		{#if excluindoManutencao}
			<div class="manutencao__confirmar" role="group" aria-labelledby="titulo-excluir-manutencao">
				<p id="titulo-excluir-manutencao">
					Excluir a manutenção de {ROTULO_MANUTENCAO[excluindoManutencao.tipo].toLowerCase()} de {dataHora(
						excluindoManutencao.dataEm
					)} ({reais(excluindoManutencao.custoCents)})? As próximas impressões deixam de levar esse
					custo. Não dá para desfazer.
				</p>
				<div class="crt-acoes">
					<form method="POST" action="?/excluirManutencao" use:enhance>
						<input type="hidden" name="id" value={excluindoManutencao.id} />
						<input type="hidden" name="confirmar" value="1" />
						<button class="acao acao--perigo" type="submit">
							<Icone nome="excluir" tamanho={18} />Excluir manutenção
						</button>
					</form>
					<a class="acao acao--fantasma" href="/impressoras?manutencao={manutencao.impressoraId}">
						Manter
					</a>
				</div>
			</div>
		{/if}

		{#if manutencao.lista.length > 0}
			<ul class="manutencoes">
				{#each manutencao.lista as m (m.id)}
					<li
						class="manutencoes__item"
						class:manutencoes__item--marcado={m.id === manutencao.excluindoId}
					>
						<div class="manutencoes__texto">
							<strong>{ROTULO_MANUTENCAO[m.tipo]}</strong>
							{#if m.descricao}<span>{m.descricao}</span>{/if}
							<small>{dataHora(m.dataEm)} · com {comUnidade(m.horimetroHoras, 'h')} de uso</small>
						</div>
						<strong class="manutencoes__custo num">{reais(m.custoCents)}</strong>
						<a
							class="acao acao--icone acao--miuda acao--fantasma"
							href="/impressoras?manutencao={manutencao.impressoraId}&excluirManutencao={m.id}"
							aria-label="Excluir a manutenção de {ROTULO_MANUTENCAO[
								m.tipo
							].toLowerCase()} de {dataHora(m.dataEm)}"
						>
							<Icone nome="excluir" tamanho={16} />
						</a>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="manutencoes__vazio">Nenhuma manutenção registrada nesta máquina.</p>
		{/if}

		{#key manutencao.impressoraId}
			<form
				class="crt-corpo manutencao__form"
				method="POST"
				action="?/registrarManutencao&manutencao={manutencao.impressoraId}"
				use:enhance
			>
				<h3 class="manutencao__subtitulo">Registrar manutenção</h3>
				<input type="hidden" name="id" value={manutencao.impressoraId} />
				<div class="crt-grade" style="--crt-min: 180px">
					<div class="crt-campo">
						<label class="rotulo" for="manutencao-tipo">tipo</label>
						<select
							id="manutencao-tipo"
							name="tipo"
							required
							aria-invalid={erroDaManutencao?.campo === 'tipo' ? 'true' : undefined}
							aria-describedby={erroDaManutencao?.campo === 'tipo'
								? 'manutencao-tipo-erro'
								: undefined}
						>
							{#each TIPOS_MANUTENCAO as t (t)}
								<option value={t} selected={digitadoDaManutencao.tipo === t}>
									{ROTULO_MANUTENCAO[t]}
								</option>
							{/each}
						</select>
						{#if erroDaManutencao?.campo === 'tipo'}
							<span class="crt-erro" id="manutencao-tipo-erro">
								{frase(erroDaManutencao.mensagem)}
							</span>
						{/if}
					</div>
					<Entrada
						rotulo="custo"
						nome="custo"
						inputmode="decimal"
						required
						value={digitadoDaManutencao.custo ?? ''}
						erro={erroDaManutencao}
						placeholder="25,00"
					/>
					<Entrada
						rotulo="data"
						nome="dataEm"
						type="datetime-local"
						value={digitadoDaManutencao.dataEm ?? ''}
						erro={erroDaManutencao}
						dica="Em branco, agora."
					/>
				</div>
				<Entrada
					rotulo="descrição"
					nome="descricao"
					value={digitadoDaManutencao.descricao ?? ''}
					erro={erroDaManutencao}
					placeholder="Bico 0,4 mm trocado"
				/>
				<div class="crt-acoes">
					<button class="acao acao--sinal" type="submit">
						<Icone nome="manutencao" tamanho={18} />Registrar manutenção
					</button>
					<a class="acao acao--fantasma" href="/impressoras">Fechar</a>
				</div>
			</form>
		{/key}
	</section>
{/if}

{#if editando}
	<section class="folha" aria-labelledby="titulo-editar">
		<h2 id="titulo-editar">Corrigir {editando.nome}</h2>
		{#key editando.id}
			<form
				class="crt-corpo"
				method="POST"
				action="?/editar&editar={editando.id}"
				use:enhance={salvarESair(() => '/impressoras')}
				onreset={desmarcarMexidos}
			>
				<input type="hidden" name="id" value={editando.id} />

				<div class="crt-grade" style="--crt-min: 220px">
					<Entrada
						rotulo="nome"
						nome="nome"
						required
						value={digitadoDaEdicao.nome ?? editando.nome}
						erro={erroDaEdicao}
					/>
					<SeletorModelo
						escolhaInicial={inicialDaEdicao.escolha}
						outroInicial={inicialDaEdicao.outro}
						erro={erroDaEdicao}
						onescolha={preencherDoModelo}
					/>
					<Entrada
						rotulo="apelido na Bambu"
						nome="apelidoBambu"
						value={digitadoDaEdicao.apelidoBambu ?? editando.apelidoBambu ?? ''}
						erro={erroDaEdicao}
						dica="Reconhece a máquina na importação."
					/>
					<Entrada
						rotulo="preço pago"
						nome="preco"
						inputmode="decimal"
						required
						value={digitadoDaEdicao.preco ?? centavosParaTexto(editando.precoCompraCents)}
						erro={erroDaEdicao}
						dica="Vira a depreciação. Use 0,00 se não souber."
					/>
					<Entrada
						rotulo="vida útil (horas)"
						nome="vidaUtilHoras"
						type="number"
						inputmode="numeric"
						required
						value={digitadoDaEdicao.vidaUtilHoras ?? editando.vidaUtilHoras}
						erro={erroDaEdicao}
						oninput={marcarMexido}
					/>
					<Entrada
						rotulo="potência média (W)"
						nome="potenciaMediaW"
						type="number"
						inputmode="numeric"
						required
						value={digitadoDaEdicao.potenciaMediaW ?? editando.potenciaMediaW}
						erro={erroDaEdicao}
						oninput={marcarMexido}
					/>
				</div>

				<label class="crt-opcao">
					<input type="checkbox" name="ativa" checked={editando.ativa} />
					<span>Ativa</span>
				</label>

				<!--
					O custo de cada impressão foi FIXADO no registro: corrigir o cadastro
					conserta o futuro e deixa o passado como estava. A decisão é de quem
					edita, caso a caso — erro de digitação pede recálculo, mudança real
					de preço não.
				-->
				{#if editando.impressoes > 0}
					<label class="crt-opcao">
						<input type="checkbox" name="recalcular" />
						<span>
							Recalcular o custo {editando.impressoes === 1
								? 'da impressão'
								: `das ${editando.impressoes} impressões`} desta máquina
							<small class="crt-dica">
								Usa este cadastro, a tarifa e o horímetro de hoje. Marque para corrigir erro de
								digitação; deixe em branco se o preço mudou de verdade.
							</small>
						</span>
					</label>
				{/if}

				<div class="crt-acoes">
					<button class="acao acao--sinal" type="submit">Salvar correção</button>
					<a class="acao acao--fantasma" href="/impressoras">Cancelar</a>
					<a class="acao acao--perigo acao--fim" href="/impressoras?excluir={editando.id}">
						<Icone nome="excluir" tamanho={18} />Excluir
					</a>
				</div>
			</form>
		{/key}
	</section>
{/if}

{#if data.impressoras.length === 0}
	<div class="vazio-estado">
		<img class="maquina__figura" src="/midia/impressora.webp" alt="" width="640" height="640" />
		<p>Nenhuma impressora cadastrada. É dela que saem o custo de energia e o de máquina.</p>
	</div>
{/if}

<!--
	Cada máquina é o objeto e os números dela: quanto já rodou sobre a vida útil
	(a régua é a DESTA máquina), o que ela custa por hora e o que está carregado
	nela agora.
-->
{#each data.impressoras as i (i.id)}
	<article class="maquina" aria-labelledby="maquina-{i.id}">
		<img
			class="maquina__figura"
			src={fotoDaImpressora(i.modelo)}
			onerror={trocarPelaGenerica}
			alt=""
			width="640"
			height="640"
		/>
		<div class="maquina__corpo">
			<header class="faixa">
				<h2 id="maquina-{i.id}">{i.nome}</h2>
				<span class="topo__dado">
					{i.modelo}{i.apelidoBambu ? `, ${i.apelidoBambu} na Bambu` : ''}
				</span>
				{#if !i.ativa}<span class="chip">Inativa</span>{/if}
				<a class="acao acao--miuda maquina__editar" href="/impressoras?editar={i.id}">
					<Icone nome="editar" tamanho={16} />Editar
				</a>
			</header>

			<div class="maquina__uso">
				<p class="maquina__horas">
					<strong class="num">{comUnidade(i.horas, 'h')}</strong>
					{#if i.vidaUtilHoras > 0}<span>
							de {comUnidade(i.vidaUtilHoras, 'h', 0)} de vida útil
						</span>{:else}<span>de uso</span>{/if}
				</p>
				{#if i.vidaUtilHoras > 0}
					<span class="barra" aria-hidden="true">
						<span style:width="{Math.min(100, (i.horas / i.vidaUtilHoras) * 100)}%"></span>
					</span>
				{/if}
			</div>

			<dl class="fatos">
				<div>
					<dt><Icone nome="relogio" tamanho={18} />Custo por hora</dt>
					<dd>
						{#if i.vidaUtilHoras > 0}{reais(
								Math.round(i.precoCompraCents / i.vidaUtilHoras)
							)}{:else}Sem vida útil{/if}
					</dd>
				</div>
				<div>
					<dt><Icone nome="energia" tamanho={18} />Potência média</dt>
					<dd>{i.potenciaMediaW} W</dd>
				</div>
				<div>
					<dt><Icone nome="etiqueta" tamanho={18} />Preço pago</dt>
					<dd>{reais(i.precoCompraCents)}</dd>
				</div>
			</dl>

			<a
				class="maquina__manutencao"
				href="/impressoras?manutencao={i.id}"
				aria-current={manutencao?.impressoraId === i.id ? 'true' : undefined}
			>
				<Icone nome="manutencao" tamanho={18} />
				<span>
					Manutenção
					<small>{resumoManutencao(i.manutencoes.quantidade, i.manutencoes.totalCents)}</small>
				</span>
				<Icone nome="chevron-direita" tamanho={18} />
			</a>

			{#if i.ativa}
				<a class="maquina__rolos" href="/rolos">
					{#if i.carregados.length}
						<span class="maquina__rolos-figuras" aria-hidden="true">
							{#each i.carregados as c (c.posicao)}<FiguraRolo
									cor={c.corHex}
									fracao={c.fracao}
								/>{/each}
						</span>
						<span>
							{#each i.carregados as c, n (c.posicao)}{n > 0 ? ', ' : ''}<b>{c.material}</b>
								{c.cor}{/each}
							<small>{plural(i.carregados.length, 'rolo carregado', 'rolos carregados')}</small>
						</span>
					{:else}
						<span class="encaixe__vago" aria-hidden="true"></span>
						<span>Nenhum rolo carregado <small>Carregar em Filamentos</small></span>
					{/if}
					<Icone nome="chevron-direita" tamanho={20} />
				</a>
			{/if}
		</div>
	</article>
{/each}

<details
	class="folha recolhivel"
	id="nova"
	open={!!erroDoCadastro || data.impressoras.length === 0}
>
	<summary><Icone nome="registrar" tamanho={18} />Cadastrar impressora</summary>
	<form
		class="crt-corpo"
		id="form-nova"
		method="POST"
		action="?/criar"
		use:enhance
		onreset={desmarcarMexidos}
	>
		<div class="crt-grade" style="--crt-min: 220px">
			<Entrada
				rotulo="nome"
				nome="nome"
				required
				value={digitadoDoCadastro.nome ?? ''}
				erro={erroDoCadastro}
				placeholder="Como você chama esta máquina"
				oninput={marcarMexido}
			/>
			<SeletorModelo
				escolhaInicial={inicialDoCadastro.escolha}
				outroInicial={inicialDoCadastro.outro}
				erro={erroDoCadastro}
				onescolha={preencherDoModelo}
			/>
			<Entrada
				rotulo="apelido na Bambu"
				nome="apelidoBambu"
				value={digitadoDoCadastro.apelidoBambu ?? ''}
				erro={erroDoCadastro}
				placeholder="Unit-01(A1)"
				dica="Reconhece a máquina na importação."
			/>
			<Entrada
				rotulo="preço pago"
				nome="preco"
				inputmode="decimal"
				value={digitadoDoCadastro.preco ?? ''}
				erro={erroDoCadastro}
				placeholder="1899,00"
			/>
			<Entrada
				rotulo="vida útil (horas)"
				nome="vidaUtilHoras"
				type="number"
				inputmode="numeric"
				defaultValue={String(VIDA_UTIL_PADRAO_HORAS)}
				value={digitadoDoCadastro.vidaUtilHoras ?? String(VIDA_UTIL_PADRAO_HORAS)}
				erro={erroDoCadastro}
				dica="Com o preço, vira a depreciação por hora."
				oninput={marcarMexido}
			/>
			<Entrada
				rotulo="potência média (W)"
				nome="potenciaMediaW"
				type="number"
				inputmode="numeric"
				defaultValue={String(POTENCIA_PADRAO_W)}
				value={digitadoDoCadastro.potenciaMediaW ?? String(POTENCIA_PADRAO_W)}
				erro={erroDoCadastro}
				dica="Vira o custo de energia. Sem medidor, vale a potência típica do modelo."
				oninput={marcarMexido}
			/>
		</div>
		<div class="crt-acoes">
			<button class="acao acao--sinal" type="submit">Salvar impressora</button>
		</div>
	</form>
</details>
