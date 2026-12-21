# Carretel

Aplicação web gratuita para acompanhar impressões 3D. Cadastre impressoras e rolos, registre impressões e veja quanto cada peça custou em material, energia, depreciação e manutenção. O estoque usa as suas pesagens e sinaliza rolos com pouco material ou risco de umidade.

## Como rodar

Com Git e Node.js 22 instalados, execute no terminal:

```sh
git clone https://github.com/viktorkav/carretel.git
cd carretel
npm ci
npm run dev -- --host 127.0.0.1
```

Abra [localhost:5173](http://localhost:5173). Cadastre uma impressora e um rolo para registrar a primeira impressão. O cadastro manual funciona sem conta Bambu, impressora conectada ou catálogo externo.

O Carretel foi feito para uso local e guarda os dados em `dev.sqlite` e as imagens em `uploads/`. Faça backup desses dados antes de atualizar uma instalação que já está em uso.

## Build e testes

```sh
npm run check
npm test
npm run format:check
npm run build
HOST=127.0.0.1 PORT=5173 node build
```

O banco é migrado sozinho quando o servidor sobe, a partir da pasta `drizzle/` (copie-a junto com o `build/` numa instalação de produção). `npm run db:migrate` continua disponível para migrar sem subir o servidor.

Variáveis de ambiente:

| Variável          | Para quê                               | Padrão                                                          |
| ----------------- | -------------------------------------- | --------------------------------------------------------------- |
| `DATABASE_PATH`   | Arquivo do banco SQLite                | `dev.sqlite`                                                    |
| `UPLOADS_PATH`    | Capas baixadas da nuvem                | `uploads`                                                       |
| `CATALOGO_PATH`   | Catálogo de filamentos gerado          | `catalogo-bambu.json`                                           |
| `MIGRATIONS_PATH` | Pasta das migrações                    | `drizzle`                                                       |
| `TZ`              | Fuso usado para ler as datas digitadas | o do sistema; num processo em UTC sem `TZ`, `America/Sao_Paulo` |

O Carretel não tem login e foi feito para rede privada. Formulários enviados por outro site são recusados (`src/hooks.server.ts`), e o acesso pelo IP, pelo nome da máquina ou pelo tailnet continua funcionando.

O registro de bugs corrigidos e dos testes que os seguram fica em [`docs/regressoes.md`](docs/regressoes.md).

## Catálogo de filamentos

O catálogo é opcional. Para baixar a base pela primeira vez, use `npm run catalogo` ou abra **Configuração → Catálogo de filamentos** no Carretel. Os dados gerados ficam na instalação. A base vem dos [perfis de filamento do Bambu Studio](https://github.com/bambulab/BambuStudio/tree/a803118282d8208361b4584b720af175dd1a9b4e/resources/profiles/BBL/filament), sob AGPL-3.0.

## Preço de venda

Cada impressão pode registrar quantas unidades saíram da placa, os minutos de acabamento (lixar, pintar, montar) e os insumos em reais (parafusos, ímãs, tinta, embalagem). Os minutos viram mão de obra pelo valor da hora definido em **Configurações → Preço de venda**, congelada no registro como as outras parcelas. O custo da impressão (o do painel) não muda; o custo da peça vendida é impressão + acabamento + insumos, dividido pelas unidades.

No detalhe da impressão aparecem o preço mínimo (sem prejuízo depois das taxas) e o sugerido (com a margem). A taxa do marketplace e o imposto incidem sobre o preço, por isso entram no divisor: `sugerido = custo × (1 + margem) ÷ (1 − taxa − imposto)`. A conta está em [`src/lib/preco.ts`](src/lib/preco.ts).

## Manutenção

Em **Impressoras**, cada máquina tem a sua lista de manutenções (troca de bico, placa, correia, lubrificação). O total gasto é rateado pelas horas da máquina nas impressões registradas daqui em diante (com piso de 100 h, para poucas horas não inflarem a parcela). As já registradas mantêm o custo, a menos que sejam recalculadas na edição da impressora.

## Pedidos

Um pedido junta as impressões de um cliente. Ele mostra o custo somado delas (impressão, acabamento e insumos), o preço cobrado, a taxa e o imposto sobre o cobrado, o lucro ou prejuízo, e o preço mínimo e o sugerido para o pedido inteiro. Preço em branco fica "a combinar". Uma impressão pertence a um pedido só; excluir o pedido não apaga as impressões.

## Modelos de impressora

O cadastro de impressora oferece uma lista de modelos (Bambu Lab A1 mini, A1, A2L, P1P, P1S, X1C e Creality Ender-3 S1 Pro) com potência típica, vida útil e ficha técnica; "Outro modelo…" aceita qualquer nome. Os modelos ficam em [`src/lib/modelos-impressora.ts`](src/lib/modelos-impressora.ts). A foto de cada modelo é a oficial do fabricante, exibida direto do site dele (como as fotos do catálogo de filamentos); sem internet, ou para a P1P, que saiu de linha e não tem mais foto oficial, aparece a ilustração genérica. Para usar uma foto sua, coloque o arquivo em `static/midia/impressoras/<id>.webp` e acrescente o id em `FOTOS_DISPONIVEIS`: a foto local tem prioridade.

As fontes Manrope e Unbounded têm seus avisos SIL OFL em [`static/fontes`](static/fontes/). As ilustrações de rolos e impressora desta versão foram geradas com a Higgsfield.

## Licença

O Carretel é gratuito para uso não comercial, sob a [PolyForm Noncommercial 1.0.0](LICENSE.md): você pode usar, estudar, modificar e compartilhar para fins pessoais, de estudo, pesquisa ou em organizações sem fins lucrativos. Uso comercial precisa de autorização do autor.
