import { error, fail, redirect } from '@sveltejs/kit';
import { desc, eq } from 'drizzle-orm';
import { db, schema } from '$lib/server/db';
import { lerDoProjeto } from '$lib/projeto';
import { apagarImagem, resolverImagem } from '$lib/server/imagens';
import { excluirImpressaoDaNuvem } from '$lib/server/nuvem/importacao';
import { editarImpressao, estoqueDoRolo, excluirImpressao, lerConfig } from '$lib/server/repo';
import { calcularPreco } from '$lib/preco';
import {
	campoDataHoraObrigatoria,
	campoId,
	campoInteiro,
	campoPreco,
	campoNumericoObrigatorio,
	campoNumericoOpcional,
	ecoDoFormulario
} from '$lib/server/formulario';
import { duracaoEmSegundos } from '../duracao';
import type { Actions, PageServerLoad } from './$types';

const STATUS = ['sucesso', 'falha', 'cancelada'] as const;
const FINALIDADES = ['estudio', 'homelab', 'conteudo', 'pessoal', 'outro'] as const;

export const load: PageServerLoad = async ({ params, url }) => {
	const id = Number(params.id);
	const linha = db.select().from(schema.impressao).where(eq(schema.impressao.id, id)).get();
	if (!linha) throw error(404, 'impressão não encontrada');

	// `imagemPath` é caminho no disco do servidor e fica no servidor. A tela só
	// precisa saber SE existe capa; para pegá-la existe `/impressoes/<id>/imagem`,
	// que resolve o caminho de novo, do zero, com toda a validação.
	//
	// E a pergunta é feita ao DISCO, não à coluna: coluna preenchida com arquivo
	// ausente (volume novo, restore parcial, caminho adulterado) faria a tela
	// pedir uma imagem que a rota vai recusar — e o resultado disso é o ícone de
	// imagem quebrada, exatamente o que esta tela não pode mostrar.
	const { imagemPath, ...impressao } = linha;
	const capa = await resolverImagem(imagemPath);
	const temImagem = capa.ok;
	/** `null` quando há capa; senão, por que não há. Ver `MotivoRecusa`. */
	const semCapa = capa.ok ? null : capa.motivo;

	// A ficha do filamento (marca, material, cor) mora no próprio rolo desde a
	// fusão — não há mais uma segunda consulta para fazer aqui.
	const rolo = db.select().from(schema.rolo).where(eq(schema.rolo.id, impressao.roloId)).get();
	const impressora = db
		.select()
		.from(schema.impressora)
		.where(eq(schema.impressora.id, impressao.impressoraId))
		.get();

	// As outras impressões do MESMO ARQUIVO DE PROJETO, em três leituras: a
	// mesma plate (comparável), as outras plates do projeto (complementares,
	// sem soma) e as que não dá para situar. Ver `$lib/projeto` para o motivo de
	// cada corte — em especial por que a mesma plate rende VARIAÇÃO e nunca um
	// total, e por que plate diferente continua sem somar.
	//
	// A capa entra na lista porque é o sinal que o OLHO usa para confirmar o que
	// o índice afirma: quem vê as quatro miniaturas lado a lado sabe na hora se
	// são a mesma peça ou peças complementares. A pergunta é feita à coluna, e
	// não ao disco: um `stat` por irmã custaria caro numa peça com trinta
	// tentativas, e o pior caso aqui é uma miniatura que não abre dentro de uma
	// lista secundária — não a capa da tela.
	const projeto = lerDoProjeto(
		impressao.id,
		db
			.select({
				id: schema.impressao.id,
				nomeLivre: schema.impressao.nomeLivre,
				corHex: schema.rolo.corHex,
				inicioEm: schema.impressao.inicioEm,
				gramas: schema.impressao.gramas,
				custoTotalCents: schema.impressao.custoTotalCents,
				status: schema.impressao.status,
				imagemPath: schema.impressao.imagemPath,
				indicePlate: schema.impressao.indicePlate,
				projetoIdNuvem: schema.impressao.projetoIdNuvem
			})
			.from(schema.impressao)
			.leftJoin(schema.rolo, eq(schema.rolo.id, schema.impressao.roloId))
			.orderBy(desc(schema.impressao.inicioEm))
			.all()
			.map(({ imagemPath: caminho, ...i }) => ({
				...i,
				inicioEm: i.inicioEm.getTime(),
				temImagem: caminho !== null
			}))
	);

	// Quanto do carretel desenhar ao lado do nome do filamento: o saldo de HOJE
	// sobre a capacidade do próprio rolo. É só o nível da figura; nenhum número
	// de saldo aparece nesta tela, que fala de uma impressão já feita.
	const nivelDoRolo =
		rolo && rolo.status !== 'vazio' && rolo.status !== 'descartado' && rolo.pesoLiquidoInicialG > 0
			? Math.min(1, estoqueDoRolo(db, rolo.id).restanteG / rolo.pesoLiquidoInicialG)
			: 0;

	return {
		impressao,
		temImagem,
		semCapa,
		rolo,
		nivelDoRolo,
		impressora,
		projeto,
		pedido: impressao.pedidoId
			? (db
					.select({ id: schema.pedido.id, cliente: schema.pedido.cliente })
					.from(schema.pedido)
					.where(eq(schema.pedido.id, impressao.pedidoId))
					.get() ?? null)
			: null,
		// Preço de venda: custo congelado da peça + margem e taxas de HOJE (a
		// sugestão acompanha a configuração; o custo não).
		venda: (() => {
			const cfg = lerConfig(db);
			return {
				margemPct: cfg.margemPct,
				taxaVendaPct: cfg.taxaVendaPct,
				impostoPct: cfg.impostoPct,
				valorHoraCents: cfg.valorHoraCents,
				preco: calcularPreco({
					impressaoCents: impressao.custoTotalCents,
					maoDeObraCents: impressao.custoMaoDeObraCents,
					insumosCents: impressao.custoInsumosCents,
					unidades: impressao.unidades,
					margemPct: cfg.margemPct,
					taxaVendaPct: cfg.taxaVendaPct,
					impostoPct: cfg.impostoPct
				})
			};
		})(),
		// Editar e confirmar exclusão são passos revelados por query string, e
		// não JavaScript: a confirmação que só existe no cliente vira exclusão
		// silenciosa quando o script não roda.
		editando: url.searchParams.has('editar'),
		excluindo: url.searchParams.has('excluir'),
		impressoras: db.select().from(schema.impressora).all(),
		rolos: db.select().from(schema.rolo).all()
	};
};

/** O caminho da capa guardada de uma impressão, lido ANTES de apagá-la. */
function imagemDa(id: number): string | null {
	return (
		db
			.select({ imagemPath: schema.impressao.imagemPath })
			.from(schema.impressao)
			.where(eq(schema.impressao.id, id))
			.get()?.imagemPath ?? null
	);
}

/**
 * Apagada a impressão, a capa dela ficava para sempre em `uploads/nuvem/`.
 * Só sai do disco se nenhuma outra linha aponta para o mesmo arquivo.
 */
async function apagarImagemOrfa(imagem: string | null): Promise<void> {
	if (!imagem) return;
	const outra = db
		.select({ id: schema.impressao.id })
		.from(schema.impressao)
		.where(eq(schema.impressao.imagemPath, imagem))
		.get();
	if (!outra) await apagarImagem(imagem);
}

export const actions: Actions = {
	editar: async ({ request, params }) => {
		const form = await request.formData();

		const id = campoId(String(params.id), 'impressão inválida');
		if (!id.ok) return fail(400, { erro: id.erro });

		// Numa EDIÇÃO o eco vale ainda mais que num cadastro: o formulário volta
		// preenchido com o que estava guardado, e devolvê-lo vazio não parece
		// "perdi o que digitei" — parece "o registro sumiu".
		const eco = ecoDoFormulario(form, [
			'nomeLivre',
			'impressoraId',
			'roloId',
			'inicioEm',
			'duracao',
			'gramas',
			'status',
			'motivoFalha',
			'camadaMm',
			'paredes',
			'infillPct',
			'finalidade',
			'observacoes',
			'unidades',
			'acabamentoMin',
			'insumos'
		]);
		const recusar = (erro: string, campo: string) => fail(400, { erro, campo, valores: eco });

		const nomeLivre = String(form.get('nomeLivre') ?? '').trim();
		if (!nomeLivre) return recusar('peça é obrigatória', 'nomeLivre');

		const impressora = campoId(form.get('impressoraId'), 'escolha uma impressora');
		if (!impressora.ok) return recusar(impressora.erro, 'impressoraId');

		const rolo = campoId(form.get('roloId'), 'escolha um rolo');
		if (!rolo.ok) return recusar(rolo.erro, 'roloId');

		// Numa EDIÇÃO, campo em branco não pode cair em padrão: aqui o "padrão"
		// de `inicioEm` é AGORA, o que mandaria a impressão para o outro lado da
		// âncora de pesagem do rolo e mudaria o estoque sem ninguém ter pedido.
		const inicioEm = campoDataHoraObrigatoria(form.get('inicioEm'), 'início');
		if (!inicioEm.ok) return recusar(inicioEm.erro, 'inicioEm');

		const gramas = campoNumericoObrigatorio(form.get('gramas'), 'gramas');
		if (!gramas.ok) return recusar(gramas.erro, 'gramas');

		// Vazio e malformado são recusados: um 0 silencioso zeraria energia e
		// depreciação, tiraria a impressão do horímetro da máquina — mexendo no
		// denominador de manutenção de TODAS as outras dela — e, com "Recalcular"
		// marcado, gravaria isso por cima do custo congelado.
		const duracaoS = duracaoEmSegundos(String(form.get('duracao') ?? ''));
		if (duracaoS === null) {
			return recusar(
				'duração não pode ficar em branco nem inválida; use 3,6h · 3:36 · 215 (minutos)',
				'duracao'
			);
		}

		// Estes três são nullable de verdade: em branco é "não informado" e a
		// tela esconde o campo. O que não passa é lixo virando null em silêncio.
		const camadaMm = campoNumericoOpcional(form.get('camadaMm'), 'camada');
		if (!camadaMm.ok) return recusar(camadaMm.erro, 'camadaMm');

		const paredes = campoNumericoOpcional(form.get('paredes'), 'paredes');
		if (!paredes.ok) return recusar(paredes.erro, 'paredes');

		const infillPct = campoNumericoOpcional(form.get('infillPct'), 'infill', { permiteZero: true });
		if (!infillPct.ok) return recusar(infillPct.erro, 'infillPct');

		const statusBruto = String(form.get('status') ?? '');
		if (!(STATUS as readonly string[]).includes(statusBruto)) {
			return recusar('status inválido', 'status');
		}

		const finalidadeBruta = String(form.get('finalidade') ?? '');
		if (!(FINALIDADES as readonly string[]).includes(finalidadeBruta)) {
			return recusar('finalidade inválida', 'finalidade');
		}

		// Venda: um campo que não veio no formulário não mexe no que está gravado
		// (outra tela pode postar aqui sem eles); o que veio é validado.
		const venda: { unidades?: number; acabamentoMin?: number; custoInsumosCents?: number } = {};
		if (form.has('unidades')) {
			const u = campoInteiro(form.get('unidades'), 1, 1, 'unidades');
			if (!u.ok) return recusar(u.erro, 'unidades');
			venda.unidades = u.valor;
		}
		if (form.has('acabamentoMin')) {
			const a = campoInteiro(form.get('acabamentoMin'), 0, 0, 'acabamento');
			if (!a.ok) return recusar(a.erro, 'acabamentoMin');
			venda.acabamentoMin = a.valor;
		}
		if (form.has('insumos')) {
			const i = campoPreco(form.get('insumos'), 'insumos');
			if (!i.ok) return recusar(i.erro, 'insumos');
			venda.custoInsumosCents = i.valor;
		}

		// Existência de impressora, rolo e da própria impressão mora em
		// `editarImpressao`: um id inexistente volta como erro de formulário, não
		// como `FOREIGN KEY constraint failed` (que seria 500).
		const r = editarImpressao(
			db,
			id.valor,
			{
				nomeLivre,
				impressoraId: impressora.valor,
				roloId: rolo.valor,
				inicioEm: inicioEm.valor,
				// `fimEm` fica de fora de propósito: a tela não expõe o campo, e
				// mandá-lo ausente apagaria o horário de término que a importação
				// da nuvem preenche. Ausente aqui significa "não mexe".
				duracaoS,
				gramas: gramas.valor,
				status: statusBruto as (typeof STATUS)[number],
				motivoFalha: String(form.get('motivoFalha') ?? '').trim() || null,
				camadaMm: camadaMm.valor,
				paredes: paredes.valor,
				infillPct: infillPct.valor,
				finalidade: finalidadeBruta as (typeof FINALIDADES)[number],
				observacoes: String(form.get('observacoes') ?? '').trim() || null,
				...venda
			},
			form.get('recalcular') === 'on'
		);
		if (!r.ok) return fail(400, { erro: r.erro, valores: eco });

		return { sucesso: true, recalculadas: r.recalculadas ?? 0 };
	},

	excluir: async ({ request, params }) => {
		const form = await request.formData();
		const id = campoId(String(params.id), 'impressão inválida');
		if (!id.ok) return fail(400, { erro: id.erro });

		// A tela de confirmação é servida pelo servidor (`?excluir`); este campo
		// é a prova de que ela foi atravessada. Um POST direto na action não
		// apaga nada.
		if (form.get('confirmar') !== '1') return fail(400, { erro: 'exclusão não confirmada' });

		const imagem = imagemDa(id.valor);
		const r = excluirImpressao(db, id.valor);
		if (!r.ok) return fail(400, { erro: r.erro });
		await apagarImagemOrfa(imagem);

		redirect(303, '/impressoes');
	},

	/**
	 * Desfaz uma importação errada.
	 *
	 * A atribuição em lote multiplica acerto e erro na mesma proporção: um
	 * clique no `select` do grupo pode congelar cinquenta custos no rolo errado.
	 * Sem uma saída, a correção seria SQL na mão — reimportar devolve
	 * `duplicadas`, porque o `taskIdNuvem` continua ocupado.
	 *
	 * Excluir e reimportar, em vez de editar o rolo aqui, porque o custo é
	 * congelado por `registrarImpressao` e só por ela. Uma edição teria que
	 * recalcular e recongelar por fora, criando um segundo lugar onde o custo é
	 * escrito.
	 *
	 * **Por que é uma action separada de `excluir`, e não a mesma.** As duas
	 * apagam a mesma linha e param aí a semelhança. Esta recusa impressão que
	 * não veio da nuvem (`excluirImpressaoDaNuvem`), porque a manual não tem de
	 * onde voltar, e redireciona anunciando o nome — a lista lê `?excluida=` e
	 * diz que a peça volta na próxima importação. A `excluir` genérica, que a
	 * edição trouxe, apaga qualquer impressão a partir da tela de confirmação
	 * servida em `?excluir`. Fundir as duas custaria uma das duas garantias: ou
	 * a manual deixaria de ser apagável, ou a da nuvem perderia o aviso de que
	 * ela reaparece.
	 */
	excluirDaNuvem: async ({ request, params }) => {
		const form = await request.formData();
		const id = campoId(params.id, 'impressão inválida');
		if (!id.ok) return fail(400, { erro: id.erro });

		// Confirmação explícita no corpo do POST, não só no `confirm()` do
		// navegador: o diálogo do browser é conveniência, não garantia.
		if (form.get('confirmar') !== 'sim') {
			return fail(400, { erro: 'confirme a exclusão para continuar' });
		}

		const imagem = imagemDa(id.valor);
		const r = excluirImpressaoDaNuvem(db, id.valor);
		if (!r.ok) return fail(400, { erro: r.erro });
		await apagarImagemOrfa(imagem);

		throw redirect(303, '/impressoes?excluida=' + encodeURIComponent(r.nome));
	}
};
