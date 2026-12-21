---
tipo: regressoes
projeto: carretel
atualizado: 2026-12-20
---

# Regressões e bugs conhecidos

Contexto de regressão do projeto. Lido pelo agente **antes** de mexer no código e atualizado **a cada bug corrigido**.
Fonte versionada no próprio repositório; não guarde segredos, senhas, tokens nem dados pessoais aqui.

## Como rodar os testes de regressão

```bash
npm test          # vitest: todos os testes, inclusive os de regressão
npm run check     # svelte-check (tipos)
```

## Padrões de bug recorrentes

Regras curtas tiradas das entradas abaixo. Confira antes de alterar a área citada.

- **Escrita em vários passos sem transação.** Edição + recálculo, pesagem (peso inicial + abertura + aferição) e qualquer gesto com mais de um `update`/`insert` vão dentro de `emTransacao` (`src/lib/server/repo.ts`). Sem isso, uma falha no meio deixa cadastro e custos congelados divergentes.
- **Valor de formulário malformado virando zero ou passando por cast.** Texto que o parser não entende é recusado no campo (nunca vira 0 em silêncio), e enum (`status`, `finalidade`) é conferido contra a lista antes de gravar. O registro e a edição precisam aplicar a MESMA regra.
- **Estado do rolo inferido só por gesto explícito.** Alerta e status não podem depender de o usuário ter clicado "abrir": consumo registrado já prova que o rolo foi aberto, e "acabando" depende só do saldo.
- **Gesto repetido (aba antiga, duplo clique) sobrescrevendo dado histórico.** Ações idempotentes usam `coalesce`/`where status = ...` em vez de gravar `new Date()` por cima.
- **Teste de migração que compara linhas inteiras.** Um teste de upgrade que migra até a versão mais nova quebra a cada coluna nova, sem perda de dado. Compare só as colunas que existiam antes (ver `migracao-filamentos-ativos.test.ts`).
- **Formulário com `use:enhance` que reseta.** Campo com valor padrão precisa de `defaultValue` explícito; o `value` do Svelte não o define e o `form.reset()` esvazia o campo.

## Registro de bugs

<!-- Copie o bloco abaixo para cada bug corrigido. A entrada mais nova fica no topo. -->

### 2026-12-20: potência e vida útil vazias depois de salvar a impressora

- **Área/arquivos:** `src/routes/impressoras/+page.svelte`, `src/routes/impressoras/SeletorModelo.svelte`
- **Sintoma:** com JavaScript, depois de salvar o cadastro os campos de potência e vida útil ficavam em branco.
- **Causa:** o `form.reset()` do `use:enhance` volta ao `defaultValue`, que o `value` do Svelte não define quando a página é montada no cliente.
- **Correção:** `defaultValue` explícito nos campos e a lista de modelos volta ao estado inicial no evento `reset` (`84e9ba5`).
- **Teste de regressão:** `src/routes/impressoras-acoes.test.ts` cobre o servidor (campos em branco usam o modelo do catálogo). A tela foi verificada à mão: entrar em /impressoras pelo menu, escolher a A2L (150 W), rodar `form.reset()` e conferir 100 W / 5000 h. Não há teste de componente no projeto.
- **Como evitar:** ver "Formulário com `use:enhance` que reseta" nos padrões.

### 2026-12-20: capa da impressão ficava órfã no disco

- **Área/arquivos:** `src/routes/impressoes/[id]/+page.server.ts`, `src/lib/server/imagens.ts`
- **Sintoma:** excluir uma impressão (manual ou da nuvem) deixava o arquivo da capa em `uploads/nuvem/` para sempre.
- **Causa:** as exclusões apagavam só a linha do banco.
- **Correção:** `apagarImagem` (com a mesma defesa de caminho de `resolverImagem`) apaga a capa quando nenhuma outra impressão a usa (`8e44599`).
- **Teste de regressão:** `src/lib/server/imagens.test.ts` (`apagarImagem`); `npx vitest run src/lib/server/imagens.test.ts`.
- **Como evitar:** ao apagar linha que aponta para arquivo, decidir o destino do arquivo no mesmo passo.

### 2026-12-20: download da capa sem teto de memória

- **Área/arquivos:** `src/lib/server/nuvem/imagem.ts`
- **Sintoma:** resposta sem `content-length` era lida inteira na memória antes de conferir o teto de 2 MB.
- **Causa:** `arrayBuffer()` antes da checagem de tamanho.
- **Correção:** `lerAteLimite` lê em fluxo e cancela ao passar do teto (`8e44599`).
- **Teste de regressão:** `src/lib/server/nuvem/imagem.test.ts` (`lerAteLimite`, com fluxo infinito).
- **Como evitar:** dado de rede com teto é lido em fluxo, contando.

### 2026-12-20: qualquer site da rede podia enviar formulários ao Carretel (CSRF)

- **Área/arquivos:** `vite.config.ts`, `src/hooks.server.ts`, `src/lib/server/origem.ts`
- **Sintoma:** `csrf.trustedOrigins: ['*']` desligava a checagem de origem; uma página aberta num navegador da mesma rede podia apagar dados, trocar a tarifa ou o token da Bambu.
- **Causa:** a checagem nativa só aceita um `ORIGIN` fixo, e o dono acessa por vários nomes; a solução foi desligá-la.
- **Correção:** checagem própria que aceita qualquer nome desde que o `Origin` seja o host que recebeu (ou `Sec-Fetch-Site: same-origin`) (`8e44599`). Verificado no build de produção: POST de outro site → 403; pelo nome `zimacube:5199` → grava.
- **Teste de regressão:** `src/lib/server/origem.test.ts`.
- **Como evitar:** nunca remover `src/hooks.server.ts` mantendo `trustedOrigins: ['*']`.

### 2026-12-20: rateio de manutenção explodia com poucas horas rodadas

- **Área/arquivos:** `src/lib/server/custo.ts`
- **Sintoma:** com R$ 100 de manutenção e 1 h rodada, uma impressão de 5 h levava R$ 500 (mais que toda a manutenção gasta).
- **Causa:** taxa = total ÷ horas acumuladas, sem piso.
- **Correção:** rateio por no mínimo 100 h (`HORAS_MINIMAS_RATEIO_MANUTENCAO`) e parcela limitada ao total; sem nenhuma hora rodada continua 0 (`e8848fc`). Dois testes de `edicao.test.ts` usavam o número inflado e foram corrigidos.
- **Teste de regressão:** `src/lib/server/custo.test.ts` ("rateio de manutenção com poucas horas acumuladas").
- **Como evitar:** divisão por quantidade acumulada pequena precisa de piso e de teto.

### 2026-12-20: chaves estrangeiras sem índice

- **Área/arquivos:** `src/lib/server/db/schema.ts`, `drizzle/0005_indices_chaves_estrangeiras.sql`
- **Sintoma:** saldo de cada rolo e horímetro de cada impressora varriam a tabela `impressao` inteira; recalcular N impressões custava O(N²) leituras.
- **Causa:** só havia índices únicos.
- **Correção:** índices em `impressao` (rolo, impressora, início), `afericao` (rolo, data) e `manutencao` (impressora) (`e8848fc`).
- **Teste de regressão:** `src/lib/server/db/indices.test.ts` (índices existem e a soma por rolo usa o índice).
- **Como evitar:** toda coluna de chave estrangeira consultada em filtro ganha `index()` no schema.

### 2026-12-20: "abrir" sobrescrevia a data real de abertura

- **Área/arquivos:** `src/routes/rolos/+page.server.ts` (action `abrir`)
- **Sintoma:** repetir "abrir" (aba antiga, duplo clique) trocava `dataAbertura` por agora, zerando a contagem do alerta de umidade; também reabria rolo encerrado sem passar por `reabrir`.
- **Causa:** `update` sem olhar o status atual.
- **Correção:** só rolo `fechado` muda, preservando data existente; encerrado é recusado (`e91b28b`).
- **Teste de regressão:** `src/routes/encerrar-acoes.test.ts` ("/rolos ?/abrir · não sobrescreve a abertura").
- **Como evitar:** ver "Gesto repetido" nos padrões.

### 2026-12-20: edição com recálculo e pesagem sem transação

- **Área/arquivos:** `src/lib/server/repo.ts` (`editarImpressao`, `editarImpressora`, `editarRolo`, `recalcularVarias`), action `aferir` em `src/routes/rolos/+page.server.ts`
- **Sintoma:** uma falha no meio do recálculo deixava o cadastro novo e parte dos custos antigos.
- **Causa:** cada escrita em autocommit.
- **Correção:** `emTransacao` (BEGIN IMMEDIATE) envolvendo cada operação (`e91b28b`).
- **Teste de regressão:** `src/lib/server/edicao.test.ts` ("desfaz a correção inteira quando o recálculo falha no meio", com trigger que aborta); falhava antes da correção.
- **Como evitar:** ver "Escrita em vários passos" nos padrões.

### 2026-12-20: registro aceitava duração malformada e status/finalidade fora da lista

- **Área/arquivos:** `src/routes/impressoes/+page.server.ts` (action `criar`), `src/routes/impressoes/duracao.ts`
- **Sintoma:** "1:75", "abc" ou "3h30" viravam duração 0 e congelavam energia e máquina em R$ 0; um POST com `status=xyz` gravava "xyz".
- **Causa:** o registro usava a versão do parser que satura em 0 e fazia cast sem validar enum.
- **Correção:** texto não vazio que o parser não entende é recusado; "3h30" passou a ser aceito; status e finalidade conferidos contra a lista (`b7c7822`).
- **Teste de regressão:** `src/routes/resultado-registro.test.ts` e `src/routes/impressoes/duracao.test.ts`; 12 testes falhavam antes da correção.
- **Como evitar:** ver "Valor de formulário malformado" nos padrões.

### 2026-12-20: rolo gasto sem ter sido pesado nunca avisava "acabando"

- **Área/arquivos:** `src/lib/server/estoque.ts` (`alertasDoRolo`), `src/lib/server/repo.ts` (`registrarImpressao`), `src/routes/+page.server.ts`
- **Sintoma:** um rolo usado até 5% sem nunca ter sido pesado nem "aberto" não gerava alerta; na tela inicial ele aparecia como "Lacrado".
- **Causa:** `alertasDoRolo` devolvia vazio sem `dataAbertura`, o painel só calculava alertas de rolo aberto, e registrar impressão não abria o rolo.
- **Correção:** "acabando" depende só do saldo; registrar impressão abre o rolo lacrado com a data do início; o painel calcula alertas de todo rolo em estoque (`b7c7822`).
- **Teste de regressão:** `src/lib/server/estoque.test.ts` e `src/lib/server/repo.test.ts` ("registrarImpressao abre o rolo lacrado"); falhavam antes da correção.
- **Como evitar:** ver "Estado do rolo inferido só por gesto explícito" nos padrões.
