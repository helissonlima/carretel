---
name: Carretel
description: Custo real de cada peça impressa e estoque de filamento, em vidro que deixa passar a cor dos rolos.
colors:
  fundo-base: '#eef1f6'
  vidro: 'rgb(255 255 255 / 0.5)'
  vidro-forte: 'rgb(255 255 255 / 0.8)'
  vidro-campo: 'rgb(255 255 255 / 0.78)'
  vidro-borda: 'rgb(255 255 255 / 0.7)'
  vidro-escuro: 'rgb(23 24 26 / 0.86)'
  rebaixo-vidro: 'rgb(23 27 36 / 0.06)'
  rebaixo-vidro-2: 'rgb(23 27 36 / 0.11)'
  tinta: '#17181a'
  tinta-2: '#3c414a'
  tinta-3: '#555b65'
  linha: 'rgb(23 27 36 / 0.12)'
  linha-suave: 'rgb(23 27 36 / 0.07)'
  linha-forte: 'rgb(23 27 36 / 0.28)'
  parcela-filamento: '#12806f'
  parcela-energia: '#d99a00'
  parcela-maquina: '#3f4c96'
  parcela-manutencao: '#a6528a'
  baixo: '#8a4a00'
  baixo-fundo: '#fbe6c1'
  umido: '#0b5c85'
  umido-fundo: '#d6ecf8'
  ok: '#17693a'
  ok-fundo: '#d8efe0'
  falha: '#a3231c'
  falha-fundo: '#fbdfdc'
  fio-sem-cor: '#b9bec5'
typography:
  total:
    fontFamily: 'Unbounded, Manrope, system-ui, sans-serif'
    fontSize: 'clamp(38px, 5vw, 56px)'
    fontWeight: 600
    lineHeight: 1
    letterSpacing: '-0.035em'
  titulo-pagina:
    fontFamily: 'Unbounded, Manrope, system-ui, sans-serif'
    fontSize: '26px'
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: '-0.03em'
  titulo-secao:
    fontFamily: 'Unbounded, Manrope, system-ui, sans-serif'
    fontSize: '20px'
    fontWeight: 600
    letterSpacing: '-0.02em'
  subtitulo:
    fontFamily: 'Manrope, system-ui, sans-serif'
    fontSize: '17px'
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: '-0.01em'
  corpo:
    fontFamily: "Manrope, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: '15px'
    fontWeight: 500
    lineHeight: 1.5
    fontFeature: 'tnum'
  acao:
    fontFamily: 'Manrope, system-ui, sans-serif'
    fontSize: '14px'
    fontWeight: 700
    lineHeight: 1.2
  rotulo:
    fontFamily: 'Manrope, system-ui, sans-serif'
    fontSize: '13px'
    fontWeight: 700
    lineHeight: 1.3
  doca:
    fontFamily: 'Manrope, system-ui, sans-serif'
    fontSize: '11px'
    fontWeight: 600
    lineHeight: 1.2
rounded:
  miudo: '8px'
  raio: '14px'
  folha: '26px'
  folha-estreita: '22px'
  doca: '30px'
  capsula: '999px'
spacing:
  altura-controle: '42px'
  doca-largura: '92px'
  vidro-padding: '22px 24px 24px'
  vidro-padding-estreito: '18px 16px 18px'
  vao-inicio: '20px'
  vao-palco: '24px'
components:
  painel-vidro:
    backgroundColor: '{colors.vidro}'
    textColor: '{colors.tinta}'
    rounded: '{rounded.folha}'
    padding: '{spacing.vidro-padding}'
  painel-resumo:
    backgroundColor: '{colors.vidro-forte}'
    textColor: '{colors.tinta}'
    rounded: '{rounded.folha}'
    padding: '{spacing.vidro-padding}'
  acao:
    backgroundColor: '{colors.vidro-forte}'
    textColor: '{colors.tinta}'
    typography: '{typography.acao}'
    rounded: '{rounded.capsula}'
    padding: '0 16px'
    height: '{spacing.altura-controle}'
  acao-hover:
    backgroundColor: '#ffffff'
  acao-sinal:
    backgroundColor: '{colors.vidro-escuro}'
    textColor: '#ffffff'
    typography: '{typography.acao}'
    rounded: '{rounded.capsula}'
    padding: '0 16px'
    height: '{spacing.altura-controle}'
  acao-sinal-hover:
    backgroundColor: '#000000'
  campo:
    backgroundColor: '{colors.vidro-campo}'
    textColor: '{colors.tinta}'
    typography: '{typography.corpo}'
    rounded: '{rounded.raio}'
    padding: '9px 13px'
    height: '44px'
  segmentos:
    backgroundColor: '{colors.rebaixo-vidro}'
    textColor: '{colors.tinta-2}'
    rounded: '{rounded.capsula}'
  segmentos-atual:
    backgroundColor: '#ffffff'
    textColor: '{colors.tinta}'
    rounded: '{rounded.capsula}'
  doca:
    backgroundColor: 'rgb(255 255 255 / 0.55)'
    textColor: '{colors.tinta-2}'
    typography: '{typography.doca}'
    rounded: '{rounded.doca}'
    width: '{spacing.doca-largura}'
  doca-botao:
    backgroundColor: '{colors.vidro-escuro}'
    textColor: '#ffffff'
    size: '52px'
  parcelas:
    backgroundColor: '{colors.rebaixo-vidro}'
    rounded: '{rounded.capsula}'
    height: '14px'
---

# Design System: Carretel

## Overview

**Creative North Star: "A vitrine da prateleira"**

O Carretel é vidro fosco sobre a luz do próprio estoque. Atrás de todas as telas há um campo de luz feito das cores reais dos rolos que estão na prateleira (até cinco `corHex` cadastrados, com saturação mínima de 0,25), em manchas grandes, desfocadas (36px) e fixas. Os painéis de vidro branco deixam essa cor passar; é assim que o filamento chega a cada tela sem que a interface precise de uma cor de marca. Sem rolo colorido, o campo vira uma névoa quase neutra de grafite e natural, nunca uma paleta inventada.

A interface é grafite sobre vidro. A única peça escura é a ação principal, o plástico do carretel em vidro escuro. Cor saturada só aparece em três lugares: a luz do estoque atrás do vidro, as quatro parcelas do custo nos dados, e os estados (acabando, úmido, ok, falha), sempre com ícone e palavra. O sistema recusa o painel cinza de SaaS com acento azul e recusa a casca anterior de plástico preto.

As ilustrações dos rolos (renders em oito níveis de enrolamento, na cor cadastrada) e as fotos oficiais das impressoras ficam soltas dentro do vidro, como objeto, sem moldura de cartão.

**Key Characteristics:**

- Campo de luz das cores reais do estoque atrás de todo o sistema.
- Painéis de vidro fosco com borda especular clara no topo e sombra suave deslocada para baixo.
- Controles em cápsula; ação principal em vidro escuro.
- Números em Unbounded, leitura em Manrope, algarismos tabulares em tudo.
- Fallback opaco completo para quem pede menos transparência.

## Colors

Uma paleta quase sem matiz na interface: grafite, vidro branco em quatro densidades e um trilho rebaixado; a cor vem do estoque e dos dados.

### Primary

- **Plástico do carretel** (vidro escuro, rgb(23 24 26 / 0.86)): ação principal (`.acao--sinal`) e o botão "Registrar" da doca. Uma por tela.
- **Grafite** (#17181a): tinta de títulos, números e texto principal; também o anel de foco.

### Neutral

- **Névoa de fundo** (#eef1f6): base sob o campo de luz e cor do `body`.
- **Vidro** (branco a 0.5): superfície padrão de painel, folha e seção.
- **Vidro forte** (branco a 0.8): o painel de resumo do início e as ações em cápsula.
- **Vidro de campo** (branco a 0.78, 0.92 no hover): campos de formulário, quase opacos para a leitura não depender do fundo.
- **Rebaixo** (grafite a 0.06 e 0.11): trilhos de controles segmentados, da barra de parcelas e das réguas.
- **Tinta secundária** (#3c414a) e **tinta terciária** (#555b65): rótulos, legendas e dados de apoio.
- **Linhas** (grafite a 0.07, 0.12 e 0.28): divisória interna, divisória entre itens e contorno de campo.
- **Plástico cru** (#b9bec5): cor do rolo sem cor cadastrada.

### Dados: as quatro parcelas do custo

- **Filamento** (#12806f), **Energia** (#d99a00), **Máquina** (#3f4c96), **Manutenção** (#a6528a): só na barra empilhada de parcelas e nos pontos da legenda.

### Estados

- **Acabando** (#8a4a00 sobre #fbe6c1), **Úmido** (#0b5c85 sobre #d6ecf8), **Ok** (#17693a sobre #d8efe0), **Falha** (#a3231c sobre #fbdfdc).

### Named Rules

**The Luz do Estoque Rule.** A cor atrás do vidro é a cor real dos rolos em estoque; preto, branco e cinza ficam de fora, e sem cor real o fundo é névoa neutra. Nunca uma paleta decorativa inventada.

**The Cor É Dado Rule.** Matiz saturada na interface significa filamento, parcela de custo ou estado. Não existe cor de marca, e as cores de parcela não aparecem fora da visualização de custo.

**The Estado Com Palavra Rule.** Acabando, úmido, ok e falha sempre vêm com ícone e palavra; a cor sozinha nunca carrega o estado.

## Typography

**Display Font:** Unbounded (com Manrope e system-ui de reserva), larga e de traço redondo como o fio; só para números grandes e títulos.
**Body Font:** Manrope (com system-ui, -apple-system, Segoe UI, Roboto), para toda a leitura, com algarismos tabulares no `body`.

### Hierarchy

- **Total** (Unbounded 600, clamp(38px, 5vw, 56px), altura 1, -0.035em): o custo do período no topo do início.
- **Título de página** (Unbounded 600, 26px, 1.15, -0.03em): `h1` das telas.
- **Título de seção** (Unbounded 600, 20px, -0.02em): "Estoque", "Impressoras" no início.
- **Subtítulo** (Manrope 800, 17px, 1.25): `h2` comum; `h3` em 15px/800.
- **Corpo** (Manrope 500, 15px, 1.5, máximo 72ch por parágrafo).
- **Ação** (Manrope 700, 14px, 1.2): texto de botões em cápsula.
- **Rótulo** (Manrope 700, 13px, 1.3, tinta secundária): rótulo de campo e de legenda, primeira letra maiúscula, nunca caixa alta inteira.
- **Doca** (Manrope 600, 11px, 1.2): nomes da navegação; 700 no item atual.

## Layout

Casca de produto: doca flutuante à esquerda (92px de largura, 12px das bordas) e palco de até 1340px (padding 26px 32px 64px 12px, vão vertical de 24px entre blocos; o app reserva 92px + 24px à esquerda). Abaixo de 760px a doca vira barra inferior de 68px, a 10px das bordas e acima da área segura, e o app reserva 96px embaixo.

Tela inicial: o painel de resumo ocupa a largura toda; abaixo, Estoque e Impressoras lado a lado em 2fr e minmax(300px, 1fr) a partir de 1121px, empilhados abaixo disso, com vão de 20px. Dentro do resumo, custo e peças recentes ficam em minmax(0, 1.15fr) e minmax(300px, 1fr) com vão de 28px por 36px e divisória vertical, que vira horizontal abaixo de 1120px. A legenda das parcelas tem quatro colunas, duas abaixo de 760px.

Pontos de quebra observados: 760px (celular), 1120/1121px (resumo e início), além de 1000, 1040 e 1200px em telas específicas.

## Elevation & Depth

Profundidade por vidro: translucidez, desfoque por trás (blur 14px, saturate 160%), borda branca de 1px a 0.7 e um brilho interno de 1px no topo, mais uma sombra larga e baixa deslocada para baixo. Vidro dentro de vidro não ganha outra camada: a superfície interna some e fica só o conteúdo.

**Shadow Vocabulary:**

- **Vidro** (`inset 0 1px 0 rgb(255 255 255 / 0.85), 0 1px 2px rgb(24 32 48 / 0.06), 0 14px 36px -14px rgb(24 32 48 / 0.28)`): painéis, folhas e seções.
- **Vidro alto** (`inset 0 1px 0 rgb(255 255 255 / 0.9), 0 2px 6px rgb(24 32 48 / 0.08), 0 24px 56px -18px rgb(24 32 48 / 0.34)`): doca, menu da doca e painel de resumo.
- **Cápsula** (`inset 0 1px 0 #fff, 0 2px 8px -3px rgb(24 32 48 / 0.18)`, `0 6px 16px -6px` no hover): ações.
- **Plástico** (`inset 0 1px 0 rgb(255 255 255 / 0.16), 0 8px 20px -8px rgb(23 24 26 / 0.55)`): ação principal.
- **Trilho** (`inset 0 1px 2px rgb(24 32 48 / 0.08)`): controles segmentados rebaixados.

### Named Rules

**The Uma Camada Rule.** Só há um nível de vidro por região. Painel dentro de painel perde borda, fundo, desfoque e sombra.

**The Menos Transparência Rule.** Com `prefers-reduced-transparency: reduce`, vidro, painéis, doca e menu ficam brancos opacos sem desfoque, e o campo de luz cai para 0.35 de opacidade. Sem suporte a `backdrop-filter`, o vidro sobe para 0.88.

## Shapes

Formas arredondadas e generosas. Painéis em 26px (22px no celular), doca em 30px (24px na barra inferior), campos e controles retangulares em 14px, miúdos em 8px. Tudo o que é ação ou escolha é cápsula (999px): botões, controles segmentados, chips, barras de parcela e réguas. O realce do item da doca no celular fica 6px para dentro da barra, com 18px de canto.

## Components

### Painel de vidro

Superfície única do sistema. `.vidro`, `.painel` e `.folha` compartilham vidro a 0.5, borda clara, desfoque e sombra de vidro, cantos de 26px; `.vidro` tem padding 22px 24px 24px (18px 16px no celular). O painel de resumo usa vidro forte e sombra alta.

### Ações

Cápsulas de vidro forte com borda branca a 0.85, 42px de altura, 0 16px. Hover vira branco opaco com sombra maior; ativo reduz a 0.98 de escala. Principal (`.acao--sinal`): vidro escuro, texto branco, preto no hover. Fantasma: sem fundo nem sombra, branco a 0.55 no hover. Perigo: borda misturada com o vermelho de falha.

### Campos

Vidro quase opaco (0.78; 0.92 no hover), contorno grafite a 0.28, cantos de 14px, 44px de altura mínima, Manrope 600 15px. Foco: borda grafite e anel duplo (2px de folha, 4.5px de grafite). Erro marcado com `aria-invalid`.

### Escolhas segmentadas e chips

Trilho rebaixado em cápsula com sombra interna; a opção atual é uma cápsula branca opaca com brilho no topo e sombra curta. Chips soltos são cápsulas brancas a 0.62 com contorno interno sutil.

### Doca

Navegação de vidro a 0.55 (0.62 no celular), sombra alta, cantos de 30px. Item atual em branco a 0.92 com sombra curta; hover em branco a 0.55. O botão "Registrar" é um quadrado de 52px em vidro escuro; na própria tela de registro ele vira contorno de 2px em grafite ("você está aqui").

### Barra de parcelas (assinatura)

Barra empilhada de 14px em cápsula sobre trilho rebaixado, com fatias em cápsula separadas por 3px (mínimo 6px), na proporção de cada parcela e fechando no total escrito acima. A largura anima em 320ms com cubic-bezier(0.16, 1, 0.3, 1), sem animação com movimento reduzido. Legenda em lista de definição: ponto de 10px na cor da parcela, rótulo 13px/700 e valor 17px/800.

### Linha de impressora

Foto oficial de 76px em `object-fit: contain`, nome em 15px/800, apoio em 12.5px/600, e os rolos carregados em miniaturas de 26px; linhas separadas por divisória de 1px. Hover sublinha o nome.

### Réguas

Trilho de 8px em cápsula sobre rebaixo 0.11, preenchimento em tinta secundária.

## Do's and Don'ts

### Do:

- **Do** alimentar o campo de luz só com `corHex` reais de rolos em estoque, e cair para a névoa neutra quando não houver nenhum.
- **Do** usar vidro escuro (rgb(23 24 26 / 0.86)) só na ação principal da tela e no botão "Registrar" da doca.
- **Do** manter campos de formulário em vidro quase opaco (0.78) para a leitura não depender do fundo.
- **Do** escrever todo número grande em Unbounded 600 com tracking negativo, e o resto em Manrope com algarismos tabulares.
- **Do** dar a cada estado ícone, palavra e o par de cores dele.
- **Do** manter o fallback opaco de `prefers-reduced-transparency` para qualquer superfície nova de vidro.

### Don't:

- **Don't** pôr vidro dentro de vidro; o painel interno perde a superfície.
- **Don't** criar cor de marca ou acento azul; a matiz vem do estoque, das parcelas e dos estados.
- **Don't** usar as quatro cores de parcela fora da visualização de custo.
- **Don't** voltar à casca de plástico preto ou ao painel cinza de SaaS.
- **Don't** pôr moldura de cartão em rolo ou impressora; o objeto fica solto dentro do vidro.
- **Don't** usar rótulo em caixa alta inteira; só a primeira letra é maiúscula.
