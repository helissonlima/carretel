---
version: 1
slug: "src-routes-page-svelte"
primary_target: "src/routes/+page.svelte"
related_targets: ["src/routes/+layout.svelte","src/app.css"]
---

## Scope
Sistema inteiro do Carretel (casca, navegação, componentes, todas as telas); primeira superfície: tela inicial (`src/routes/+page.svelte`).

## Mode
Operate.

## Audience and job
O dono, que vende peças impressas, abre o início no computador ou no celular ao lado da impressora para saber quanto gastou no período, o que está acabando na prateleira e o que está carregado em cada máquina.

## Constraints
Manter ilustrações dos rolos, Manrope e Unbounded, pt-BR, funcionamento sem JavaScript, `prefers-reduced-motion` e `prefers-reduced-transparency`. Números do banco, sem conta no navegador.

## Direction contract
- THESIS: O Carretel em vidro: painéis translúcidos que deixam passar a cor real dos filamentos em estoque. Recusa o painel cinza de SaaS com um acento azul e a casca de plástico preto anterior.
- OWN-WORLD: Fundo de luz difusa feito das cores dos rolos em estoque (corHex), desfocado; painéis de vidro fosco branco (translucidez, borda especular clara no topo, sombra suave deslocada), cantos de 24 a 28 px, controles em cápsula. Tinta grafite; ação principal em vidro escuro (o plástico do carretel). Estados com ícone e palavra: âmbar acabando, azul úmido, vermelho falha, verde ok.
- STORY: Ao abrir, a pessoa lê o custo do período e de onde ele veio (filamento, energia, máquina, manutenção), troca o período, vê as peças recentes; desce para a prateleira e para as impressoras com o que está carregado; registra impressão pela ação fixa.
- FIRST VIEWPORT: Painel de resumo de largura total no topo: total em reais grande (Unbounded) com o seletor de período em cápsula de vidro ao lado; logo abaixo a barra empilhada das quatro parcelas do custo com legenda em reais, e os números do período (filamento, horas, sucesso). À direita, as peças recentes. A ação "Registrar impressão" fica na barra de navegação de vidro (lateral no computador, inferior no celular).
- FORM: Shell padrão de produto (barra lateral flutuante + área de trabalho em painéis); movimento-assinatura: o campo de cor dos filamentos atrás do vidro. seed: none (pinned) — "Liquid Glass (Recomendado)", "Resumo de custos (Recomendado)", "Sistema inteiro (Recomendado)".
- FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
