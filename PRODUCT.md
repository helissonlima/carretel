# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

O dono do projeto, que imprime em 3D para vender peças. Usa o Carretel para saber o custo real de cada peça (filamento, energia, depreciação e manutenção) e assim precificar, e para controlar o estoque de filamento. Usuário único, sem login.

## Product Purpose

Registrar impressões 3D e congelar o custo de cada peça no momento do registro; manter o estoque de rolos a partir das pesagens; avisar quando um rolo está acabando ou pode estar úmido. Sucesso é o dono saber, sem planilha, quanto cada peça custou e quanto filamento ainda tem na prateleira.

## Positioning

Ferramenta local e gratuita (uso não comercial), em português do Brasil e em reais, que importa as impressões da nuvem da Bambu Lab e calcula o custo completo da peça (não só o filamento), com o estoque derivado de pesagens reais na balança.

## Operating Context

- Usado por igual no celular, de pé ao lado da impressora (registrar impressão, pesar e carregar rolo), e no computador (custos, estoque, histórico, importação).
- Roda em rede privada (LAN e Tailscale), acessado por vários nomes de máquina; servidor Node com SQLite.
- Impressoras: Bambu Lab (A1, A1 mini, A2L, P1S, X1C) e outras marcas cadastradas à mão; importação da nuvem Bambu por token.

## Capabilities and Constraints

- Telas: início (resumo de custos, estoque, impressões recentes), impressões (lista, registro, detalhe, edição), filamentos/rolos (estoque, cadastro, pesagem, encerramento, carregar na impressora), impressoras (lista de modelos com ficha técnica e foto oficial), importar (nuvem Bambu), configurações (tarifa, token, catálogo).
- Todo formulário funciona sem JavaScript (actions do SvelteKit); o script só melhora.
- Custo congelado por impressão; recalcular é escolha explícita do usuário.
- Termos do domínio: rolo, filamento, pesagem/aferição, saldo, lacrado/aberto/vazio/descartado, finalidade (estúdio, homelab, conteúdo, pessoal, outro), carregado na impressora (posições 1 a 4).

## Brand Commitments

- Nome: Carretel. O logo "C" atual não é compromisso e pode ser redesenhado.
- Manter as ilustrações dos rolos (renders em oito níveis de enrolamento, coloridos na cor do filamento, que mostram quanto resta).
- Manter as fontes Manrope e Unbounded.
- Textos em português do Brasil, valores em reais.

## Evidence on Hand

- Ilustrações em `static/midia/` (rolos em `static/midia/rolo/`, impressora genérica `static/midia/impressora.webp`), geradas com a Higgsfield.
- Fotos oficiais das impressoras Bambu Lab, exibidas direto do site do fabricante.
- Não há depoimentos, clientes ou números de uso para exibir; não inventar.

## Product Principles

1. O número que a tela mostra é o número do banco: nada de conta refeita no navegador.
2. Registrar de pé, com uma mão, ao lado da impressora, tem que ser rápido.
3. Custo da peça completo e honesto, para precificar venda.
4. Funciona sem JavaScript e sem internet (exceto importação da nuvem e fotos oficiais, que têm reserva).

## Accessibility & Inclusion

Rótulos amarrados aos campos, erro por campo com `aria-invalid`, navegação por teclado; respeitar `prefers-reduced-motion`. Contraste legível sobre superfícies translúcidas é requisito.
