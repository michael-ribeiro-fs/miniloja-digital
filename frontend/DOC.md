# MiniLoja Digital - Documentação do Frontend

SPA em **React + Vite** que consome a API do MiniLoja Digital: catálogo de produtos
digitais, checkout com Pix e acompanhamento do pedido em tempo real.

Esta documentação cobre arquitetura, rotas, páginas, componentes, camada de API,
estilos (tokens e BEM), acessibilidade, testes automatizados, build, deploy e
limitações conhecidas.

---

## Sumário

1. [Visão geral](#1-visão-geral)
2. [Stack e dependências](#2-stack-e-dependências)
3. [Estrutura do projeto](#3-estrutura-do-projeto)
4. [Variáveis de ambiente](#4-variáveis-de-ambiente)
5. [Início rápido](#5-início-rápido)
6. [Rotas e navegação](#6-rotas-e-navegação)
7. [Arquitetura de dados](#7-arquitetura-de-dados)
8. [Páginas](#8-páginas)
9. [Componentes](#9-componentes)
10. [Camada de API](#10-camada-de-api)
11. [Validação e formatação](#11-validação-e-formatação)
12. [Estilos: tokens, BEM e responsividade](#12-estilos-tokens-bem-e-responsividade)
13. [Acessibilidade](#13-acessibilidade)
14. [Testes automatizados](#14-testes-automatizados)
15. [Build e deploy](#15-build-e-deploy)
16. [Troubleshooting](#16-troubleshooting)
17. [Limitações conhecidas e roadmap](#17-limitações-conhecidas-e-roadmap)

---

## 1. Visão geral

O frontend é uma SPA sem login que cobre o fluxo completo de compra de um produto
digital:

1. **Catálogo** - lista os produtos ativos vindos da API;
2. **Checkout** - formulário com nome e e-mail, gera o Pix no backend;
3. **Pedido** - mostra o código Pix, o status em tempo real e as ações de sandbox;
4. **Consulta** - recupera um pedido por código + e-mail.

### Princípios adotados

- **Sem estado global:** nada de Redux/Context. O estado vive na página que o usa.
- **Um único ponto de rede:** `services/api.js` é o único arquivo que chama `fetch`.
- **Apresentação separada de regra:** páginas orquestram, componentes renderizam e
  `utils/` concentra formatação e validação.
- **O servidor é a fonte de verdade:** preço, status e código Pix vêm da API; o
  frontend nunca calcula nem inventa esses valores.

### Dependência do backend

O frontend espera o backend respondendo em `VITE_API_URL` com os endpoints
`/api/products`, `/api/orders` e `/api/orders/:id`. A documentação da API está em
[`../backend/DOC.md`](../backend/DOC.md).

---

## 2. Stack e dependências

### Runtime

| Pacote           | Versão  | Finalidade                               |
| ---------------- | ------- | ---------------------------------------- |
| React            | ^19.3.1 | Biblioteca de UI                         |
| React DOM        | ^19.3.1 | Renderização no navegador                |
| React Router DOM | ^5.3.4  | Roteamento no cliente (API v5: `Switch`) |

### Desenvolvimento e testes

| Pacote                    | Versão  | Finalidade                       |
| ------------------------- | ------- | -------------------------------- |
| Vite                      | ^8.4.0  | Dev server e build               |
| @vitejs/plugin-react      | ^6.3.0  | Fast Refresh e transformação JSX |
| Vitest                    | ^5.1.2  | Runner dos testes                |
| ESLint                    | ^8.57.1 | Lint com config Airbnb           |
| eslint-plugin-react-hooks | ^4.6.2  | Regras de hooks                  |
| eslint-plugin-jsx-a11y    | ^6.10.2 | Regras de acessibilidade no JSX  |

### Scripts (`package.json`)

| Script     | Comando                           | Finalidade                       |
| ---------- | --------------------------------- | -------------------------------- |
| `dev`      | `vite --open`                     | Servidor de desenvolvimento      |
| `build`    | `vite build`                      | Build de produção em `dist/`     |
| `preview`  | `vite preview`                    | Serve o build localmente         |
| `lint`     | `eslint src --ext .js,.jsx`       | Análise estática                 |
| `lint:fix` | `eslint src --ext .js,.jsx --fix` | Correção automática              |
| `test`     | `vitest run`                      | Testes em modo único (sem watch) |

> O script de teste roda em modo `run` de propósito: `vitest` puro entra em watch e
> travaria qualquer pipeline de CI.

---

## 3. Estrutura do projeto

```text
frontend/
├── .env.example               # Template das variáveis (VITE_API_URL)
├── index.html                 # HTML base, lang=pt-BR, fonte e meta description
├── vite.config.js             # Plugin React + configuração do Vitest
├── vercel.json                # Rewrite SPA (todas as rotas -> index.html)
├── DOC.md                     # Este documento
├── public/
│   ├── favicon.png
│   └── favicon.svg
└── src/
    ├── main.jsx               # createRoot + StrictMode + BrowserRouter
    ├── App.jsx                # Shell (Header, Navigation, main, Footer) e rotas
    ├── index.css              # Importa tokens.css e global.css
    ├── App.css                # Layout do shell (.page, .content) e animação
    ├── components/
    │   ├── Button.jsx         # Botão ou Link com variantes
    │   ├── CheckoutForm/      # Formulário de nome e e-mail
    │   ├── Footer/
    │   ├── Header/
    │   ├── Message/           # Mensagem neutra ou de erro
    │   ├── Navigation/        # Links do topo com estado ativo
    │   ├── ProductCard/       # Card do catálogo
    │   └── StatusBadge/       # Selo de status do pedido
    ├── pages/
    │   ├── Catalog/           # Rota /
    │   ├── Checkout/          # Rota /checkout/:productId
    │   ├── Lookup/            # Rota /consultar
    │   └── Order/             # Rota /pedido/:orderId
    ├── services/
    │   └── api.js             # Único ponto de fetch + constantes de status
    ├── styles/
    │   ├── tokens.css         # Variáveis de design (cores, sombra, raio)
    │   └── global.css         # Reset, tipografia, botões, formulários, layout
    └── utils/
        ├── format.js          # money, formatDateTime, formatCountdown
        └── validators.js      # validateCustomer (nome + e-mail)
```

### Testes (colocados ao lado do código)

```text
src/utils/format.test.js
src/utils/validators.test.js
src/services/api.test.js
src/components/StatusBadge/StatusBadge.test.jsx
src/components/Message/Message.test.jsx
```

---

## 4. Variáveis de ambiente

| Variável       | Obrigatória | Padrão    | Descrição                                                          |
| -------------- | :---------: | --------- | ------------------------------------------------------------------ |
| `VITE_API_URL` |    **Sim**  | (vazio)   | URL base da API, sem barra final (ex.: `http://localhost:3000`)     |

```env
# frontend/.env.example
VITE_API_URL=http://localhost:3000
```

O valor é lido em `src/services/api.js` como `import.meta.env.VITE_API_URL` e
normalizado (barra final removida). Se ficar vazio, as chamadas saem relativas ao
próprio host - útil apenas quando front e back compartilham o mesmo domínio.

> **Nunca versione o `.env`.** Ele está no `.gitignore`; apenas o `.env.example`
> vai para o repositório.

---

## 5. Início rápido

### Pré-requisitos

- Node.js >= 18
- Backend rodando (veja [`../backend/DOC.md`](../backend/DOC.md))

### Instalação e execução

```bash
cd frontend
cp .env.example .env      # ajuste VITE_API_URL se necessário
npm install
npm run dev               # abre http://localhost:5173
```

### Verificação

```bash
npm run lint    # deve terminar sem nenhuma saída
npm test        # 30 testes em 5 arquivos
npm run build   # gera dist/
```

### Fluxo de teste manual

1. Abra `http://localhost:5173` - o catálogo deve listar 3 produtos;
2. Clique em **Comprar** e preencha nome e e-mail;
3. Clique em **Gerar Pix** - você é levado a `/pedido/:id`;
4. Na seção **Ambiente de testes**, clique em **Aprovar pagamento**;
5. O selo muda para "Pagamento confirmado" e o bloco "Acesso liberado" aparece;
6. Recarregue a página: o pedido continua `paid` (persistido no MongoDB).

---

## 6. Rotas e navegação

Todas as rotas são declaradas em `src/App.jsx` com a API do React Router **v5**
(`Switch`, `Route component=`, `useHistory`, `NavLink activeClassName`).

| Rota                   | Componente | Descrição                                             |
| ---------------------- | ---------- | ----------------------------------------------------- |
| `/`                    | `Catalog`  | Lista os produtos ativos com estados de carregamento  |
| `/checkout/:productId` | `Checkout` | Resumo do produto + formulário + geração do Pix       |
| `/pedido/:orderId`     | `Order`    | Pix, status em tempo real e ações de sandbox          |
| `/consultar`           | `Lookup`   | Busca de pedido por código + e-mail                   |
| qualquer outra         | -          | `<Redirect to="/" />`                                 |

O `Header` volta ao catálogo pelo logo; a `Navigation` tem dois links (`/` e
`/consultar`) com destaque do item ativo via `activeClassName`.

> O `vercel.json` replica esse roteamento no host estático: qualquer caminho
> devolve `index.html`, então recarregar `/pedido/abc` não resulta em 404.

---

## 7. Arquitetura de dados

### Fluxo de uma compra

```text
Catalog
  GET /api/products                  -> array de produtos (só ativos)
  clica em "Comprar"
Checkout (/checkout/:productId)
  GET /api/products                  -> acha o produto pelo id
  POST /api/orders {productId,name,email}
  sessionStorage["order-email:<id>"] = email
  history.push("/pedido/<id>")
Order (/pedido/:orderId)
  GET /api/orders/<id>?email=<email> -> polling de 1,5 s
  POST /api/orders/<id>/sandbox-status {status}  -> ações de teste
Lookup (/consultar)
  GET /api/orders/<id>?email=<email> -> 404 vira "não encontrado";
                                         400 vira "confira os dados";
                                         resto vira "falha de conexão"
```

### Por que o e-mail fica no `sessionStorage`

O backend exige `?email=` em `GET /api/orders/:id` (proteção contra leitura por
quem só tem o código). Como não há login, o e-mail informado no checkout é guardado
em `sessionStorage` com a chave `order-email:<id>` e reaproveitado na página do
pedido e no "Gerar novo Pix".

Consequência conhecida: abrir `/pedido/:id` em **outra aba ou navegador** não tem o
e-mail em memória, então a tela mostra "pedido não encontrado". O caminho para o
usuário é `/consultar`, informando código + e-mail.

### Ciclo do polling (`Order.jsx`)

- Intervalo de **1,5 s** (`POLL_MS`);
- **Encerra** quando o status chega a `paid`, `failed` ou `expired`
  (`TERMINAL_STATUSES`), quando o pedido não existe (404) ou quando há falha de rede;
- Cada execução é protegida pela flag `cancelled` e pelo `clearTimeout` no cleanup,
  evitando atualização de componente desmontado e múltiplos timers.

### Tratamento de erro por tipo

| Situação                       | Comportamento no frontend                            |
| ------------------------------ | ---------------------------------------------------- |
| 404 em pedido                  | `getOrder`/`findOrder` devolvem `null` -> "não encontrado" |
| 400 em consulta                | "Confira o código e o e-mail informados."            |
| 5xx / erro de rede em consulta | "Não foi possível consultar. Tente novamente."       |
| Erro de rede na página do pedido | mensagem própria e o polling **para**              |
| Erro ao aprovar/recusar no sandbox | aviso `role="alert"` com a mensagem do backend   |
| Erro ao carregar produto       | "Não foi possível carregar o produto. Recarregue a página." |

### Onde o estado vive

Nenhum estado é compartilhado entre páginas, exceto o e-mail no `sessionStorage`.
Cada página tem seus próprios `useState` (`loading`, `error`, `notice`, `submitting`,
`copied`), e a navegação recria o estado do zero.

---

## 8. Páginas

### 8.1 `Catalog` (`/`)

**Responsabilidade:** listar os produtos ativos.

| Aspecto    | Detalhe                                                              |
| ---------- | -------------------------------------------------------------------- |
| Dados      | `listProducts()` -> `GET /api/products`                                |
| Estados    | carregando, erro de rede, catálogo vazio, sucesso                     |
| Conteúdo   | hero de apresentação, grid de `ProductCard` e "Como funciona" (3 passos) |
| Efeito     | `useEffect` com flag `cancelled` para não atualizar após desmontar     |

Mensagens: "Carregando produtos...", "Não foi possível carregar os produtos.
Recarregue a página.", "Nenhum produto disponível no momento.".

### 8.2 `Checkout` (`/checkout/:productId`)

**Responsabilidade:** confirmar o produto, coletar nome/e-mail e criar o pedido.

| Aspecto    | Detalhe                                                               |
| ---------- | --------------------------------------------------------------------- |
| Dados      | `getProductById(productId)` (baixa o catálogo e filtra pelo id)        |
| Estados    | carregando, falha de rede, produto inexistente, formulário             |
| Ação       | `handleSubmit` -> `createOrder` -> `sessionStorage` -> `/pedido/:id`   |
| Duplo clique | `submitting` desabilita o botão e troca o texto para "Gerando..."    |
| Resumo     | nome, preço formatado (`money`), forma de pagamento e total            |

Se o id não estiver no catálogo: "Produto não encontrado" com link para voltar.

### 8.3 `Order` (`/pedido/:orderId`)

**Responsabilidade:** acompanhar o pedido e permitir simular o pagamento.

| Aspecto        | Detalhe                                                             |
| -------------- | ------------------------------------------------------------------- |
| Dados          | `getOrder(orderId, email)` em polling de 1,5 s                      |
| Estados        | carregando, falha de conexão, pedido inexistente, pedido encontrado  |
| Status         | `StatusBadge` + fluxo visual de 3 etapas (`THIRD_STEP_CLASS`)        |
| Pix            | `textarea` somente leitura + "Copiar código" (clipboard com fallback `execCommand`) + contador de 15 min |
| Ações          | "Atualizar status" refaz o GET; sandbox chama `setGatewayStatus`     |
| Feedback       | "Código copiado." (`role="status"`) e avisos de erro (`role="alert"`) |
| `paid`         | bloco "Acesso liberado" com link simbólico de download               |
| `failed`/`expired` | texto explicativo + "Gerar novo Pix" (cria outro pedido) + voltar |
| Resumo         | produto, comprador, e-mail e total                                   |

**Fluxo visual:** `1. Pedido criado` (sempre feito) -> `2. Pix gerado` (atual se
`pending`) -> `3. Confirmação` (`done` se `paid`, `current` se `failed`/`expired`).

### 8.4 `Lookup` (`/consultar`)

**Responsabilidade:** recuperar um pedido existente sem precisar do link.

| Aspecto | Detalhe                                                                  |
| ------- | ------------------------------------------------------------------------ |
| Campos  | código do pedido e e-mail (ambos com `label` + `htmlFor`)                 |
| Ação    | `findOrder(orderId, email)`; em sucesso grava o e-mail no `sessionStorage` e navega |
| Erros   | 404 -> "Pedido não encontrado...", 400 -> "Confira o código e o e-mail", rede -> "Não foi possível consultar" |
| Feedback | banner com `role="alert"`; botão desabilitado durante a consulta         |

---

## 9. Componentes

| Componente     | Arquivo                                | Responsabilidade                                                                 |
| -------------- | -------------------------------------- | -------------------------------------------------------------------------------- |
| `Header`       | `components/Header/Header.jsx`         | Marca (link para `/`) e selo "Ambiente seguro"                                    |
| `Navigation`   | `components/Navigation/Navigation.jsx` | Links `Catálogo` e `Consultar pedido` com `activeClassName`                       |
| `Footer`       | `components/Footer/Footer.jsx`         | Copyright                                                                        |
| `Button`       | `components/Button.jsx`                | Renderiza `<button>` ou `<Link>`; props: `to`, `type`, `light`, `block`, `disabled`, `onClick` |
| `Message`      | `components/Message/Message.jsx`       | Parágrafo de mensagem; `error` aplica `message_error`                              |
| `ProductCard`  | `components/ProductCard/ProductCard.jsx` | Capa (gradiente vindo do banco), tipo, nome, descrição, preço e botão "Comprar"  |
| `StatusBadge`  | `components/StatusBadge/StatusBadge.jsx` | Selo colorido por status, com `role="status"` e texto vindo de `STATUS_TEXT`      |
| `CheckoutForm` | `components/CheckoutForm/CheckoutForm.jsx` | Formulário controlado de nome/e-mail com validação local e acessibilidade       |

### Contrato do `CheckoutForm`

```jsx
<CheckoutForm onSubmit={({ name, email }, setBanner) => {}} submitting={false} />
```

- Valida com `validateCustomer` antes de chamar `onSubmit`;
- Exibe erro por campo (`aria-invalid` + `aria-describedby`);
- Recebe `setBanner` para mostrar falha de servidor no topo (`role="alert"`);
- Desabilita o envio enquanto `submitting` for `true`.

### Convenções

- Componentes em `PascalCase` e uma pasta por componente com seu CSS;
- `Button.jsx` fica solto por ser genérico e sem estilo próprio;
- Nenhum componente conhece `fetch` - todos recebem dados por props.

---

## 10. Camada de API

`src/services/api.js` é o **único** arquivo que fala com a rede. Todas as páginas
importam funções daqui - nunca chamam `fetch` diretamente.

### Exports

| Export                                | Endpoint                              | Retorno                           |
| ------------------------------------- | ------------------------------------- | --------------------------------- |
| `PIX_LIFETIME`                        | -                                     | `900000` (15 min em ms)           |
| `STATUS_TEXT`                         | -                                     | mapa status -> texto em português |
| `listProducts()`                      | `GET /api/products`                   | array normalizado (`id`, ...)     |
| `getProductById(id)`                  | `GET /api/products` (filtra local)    | produto ou `null`                 |
| `createOrder({productId,name,email})` | `POST /api/orders`                    | pedido criado (com `id`)          |
| `getOrder(id, email)`                 | `GET /api/orders/:id?email=`          | pedido ou `null` (em 404)         |
| `setGatewayStatus(id, status)`        | `POST /api/orders/:id/sandbox-status` | pedido atualizado                 |
| `findOrder(id, email)`                | `GET /api/orders/:id?email=`          | pedido ou `null` (em 404)         |

### Função interna `req(path, options)`

```js
const res = await fetch(`${API_URL}${path}`, {
  headers: { 'Content-Type': 'application/json' },
  ...options,
});
const data = await res.json().catch(() => ({}));
if (!res.ok) {
  const err = new Error(data.message || 'Erro na requisição');
  err.status = res.status;
  err.fields = data.fields;
  throw err;
}
return data;
```

Pontos importantes:

- `fetch` **não** rejeita em 404/500, então checar `res.ok` é obrigatório;
- o corpo é lido com `.catch(() => ({}))` para tolerar resposta sem JSON;
- o erro carrega `status` e `fields`, permitindo à UI diferenciar 400, 404 e 5xx;
- o e-mail vai sempre codificado (`encodeURIComponent`).

### Normalização

A API usa `_id` (MongoDB); o frontend usa `id`:

```js
const normalize = (obj) => (obj && !obj.id ? { ...obj, id: obj._id } : obj);
```

Assim nenhum componente precisa saber que `_id` existe.

### Separação de responsabilidades

O arquivo concentra três coisas: transporte HTTP, normalização de identificador e
duas constantes de apresentação (`PIX_LIFETIME`, `STATUS_TEXT`). É um ponto de
atenção de arquitetura: o ideal seria mover essas constantes para `utils/` ou
`constants.js`, para que a camada de serviço não conheça texto de UI.

---

## 11. Validação e formatação

### `src/utils/validators.js`

| Regra  | Implementação                                              |
| ------ | ---------------------------------------------------------- |
| Nome   | string de 2 a 80 caracteres **após `trim`**                 |
| E-mail | `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` sobre o valor com `trim`     |
| Saída  | objeto `{ name?: string, email?: string }` (vazio = válido) |

```js
validateCustomer('Michael', 'michael@example.com'); // {}
validateCustomer('M', 'x');                          // { name: '...', email: '...' }
```

É a mesma regra aplicada no backend (`validateOrder`), de propósito: o usuário
recebe feedback imediato e o servidor continua sendo a autoridade final.

### `src/utils/format.js`

| Função            | Entrada                      | Saída                      |
| ----------------- | ---------------------------- | -------------------------- |
| `money(centavos)` | `2990`                       | `R$ 29,90`                 |
| `formatDateTime`  | `'2026-11-29T12:34:00.000Z'` | `29/11/2026 09:34` (pt-BR) |
| `formatCountdown` | pedido + `900000`            | `14:59`, `00:00`           |

**Cuidado documentado:** `createdAt` chega da API como **string ISO**, não como
`Date`. Somar direto (`createdAt + lifetimeMs`) concatena texto e produz `NaN`, que
aparecia na tela como `NaN:NaN`. Por isso a função converte primeiro:

```js
const createdAt = new Date(order.createdAt).getTime();
const left = Math.max(0, createdAt + lifetimeMs - Date.now());
```

Esse caso tem teste de regressão em `src/utils/format.test.js`.

### Uso das funções

- `money` -> `ProductCard`, resumo do checkout e resumo do pedido;
- `formatDateTime` -> linha "Pedido `<id>` · data" na página do pedido;
- `formatCountdown` -> contador "Expira em ..." do Pix.

---

## 12. Estilos: tokens, BEM e responsividade

### Design tokens (`src/styles/tokens.css`)

Um único lugar para variáveis. Não há regra de estilo nesse arquivo, só tokens:

| Grupo   | Tokens                                                                                       |
| ------- | -------------------------------------------------------------------------------------------- |
| Paleta  | `--ink`, `--forest`, `--forest-soft`, `--moss`, `--mint`, `--cream`, `--paper`, `--white`, `--line`, `--gold`, `--gold-light` |
| Texto   | `--text`, `--muted`, `--on-dark`, `--on-dark-soft`, `--on-dark-mute`, `--on-dark-nav`          |
| Status  | `--success-bg/fg/border`, `--warning-bg/fg`, `--neutral-bg/fg`, `--error`, `--error-bg`        |
| Forma   | `--shadow`, `--radius: 16px`                                                                   |

Nenhum arquivo de componente usa `#hex`: um scan do projeto confirma zero cores
hardcoded fora de `tokens.css`.

### `src/styles/global.css`

Contém apenas o que é compartilhado:

- **Reset:** `box-sizing`, `[hidden]`, `-webkit-text-size-adjust`;
- **Tipografia:** `.heading` + `_size_lg/md/sm`, `.paragraph`, `.link`;
- **Botões:** `.button`, `.button_light`, `.button_block`, `:hover`, `:disabled`;
- **Formulários:** `.form__field`, `__label`, `__input`, `__error`, `__banner`;
- **Cabeçalho de seção:** `.section-heading`, `__eyebrow`;
- **Layout:** `.layout`, `.panel`, `.back-link`;
- **Resumo:** `.summary__row`, `_total`, `.protection`, `.contact`.

`src/index.css` só importa `tokens.css` e `global.css`, nessa ordem - garantindo que
as variáveis existam antes do uso.

### BEM aplicado

Convenção `bloco__elemento_modificador`, com o modificador sempre acompanhado da
classe base:

```html
<span class="status-badge status-badge_paid"></span>
<button class="button button_light"></button>
<li class="flow__step flow__step_done"></li>
```

Blocos existentes: `header`, `navigation`, `footer`, `product-card`, `status-badge`,
`message`, `hero`, `products`, `steps`, `order`, `flow`, `pix`, `sandbox`, `access`,
`form`, `layout`, `panel`, `summary`, `section-heading`, `button`, `page`, `content`.

Cada bloco mora no CSS do seu dono: `Header.css`, `ProductCard.css`,
`Order.css` etc. `global.css` guarda apenas blocos usados por mais de uma página.

### Breakpoints

| Largura   | O que muda                                                    |
| --------- | ------------------------------------------------------------- |
| < 640 px  | uma coluna; cards empilhados; ações do Pix em coluna           |
| >= 640 px | catálogo em 2 colunas; ações do Pix em 2 colunas               |
| >= 900 px | catálogo em 3 colunas; passos em 3 colunas; hero maior; nav 2rem |
| >= 960 px | `.layout` vira 2 colunas (conteúdo + resumo de 360 px)         |

`App.css` também respeita `prefers-reduced-motion`, desligando a animação de entrada
do conteúdo para quem prefere menos movimento.

### Fonte

Duas famílias, carregadas via Google Fonts no `index.html` com `preconnect`:
**Newsreader** (títulos, serifada) e **Plus Jakarta Sans** (corpo, sem serifa).

---

## 13. Acessibilidade

| Recurso                          | Onde                                                             |
| -------------------------------- | ---------------------------------------------------------------- |
| `lang="pt-BR"`                   | `index.html`                                                     |
| Semântica de página              | `<header>`, `<nav>`, `<main>`, `<footer>` no shell                |
| Um `<h1>` por tela               | todas as páginas; demais níveis usam `<h2>`/`<h3>`                |
| `label` associado                | `htmlFor` em todos os inputs e no `textarea` do Pix               |
| Erros ligados ao campo           | `aria-invalid` + `aria-describedby` apontando para o `id` da mensagem |
| Anúncio de erro                  | `role="alert"` nos banners e nos avisos de ação                   |
| Anúncio de status                | `role="status"` no `StatusBadge` e em "Código copiado."            |
| Ícones decorativos               | `aria-hidden="true"` nos SVGs                                     |
| Foco visível                     | `:focus-visible` global com contorno dourado                      |
| Movimento reduzido               | `prefers-reduced-motion` em `App.css`                             |
| Sem clique em elemento não interativo | nenhum `onClick` em `div`/`span`                             |

### O que ainda pode melhorar

- O tipo do produto aparece dentro do card; ele **não** é mais escondido de leitores
  de tela (o `aria-hidden` foi removido do container que o continha);
- Não existe link "pular para o conteúdo" (skip link);
- A ordem de foco é natural, mas não há gestão de foco após navegação de rota.

---

## 14. Testes automatizados

### Estratégia

- Runner: **Vitest 5**, configurado em `vite.config.js` com `environment: "node"`;
- **Sem DOM:** os testes de componente usam `renderToStaticMarkup` (React DOM
  Server), que devolve a string HTML final. Isso evita jsdom e Testing Library,
  mantendo a suíte rápida (~1,5 s no total);
- **Sem rede:** `services/api.test.js` substitui `global.fetch` por um `vi.fn()`;
- **Tempo determinístico:** `formatCountdown` usa `vi.useFakeTimers()` +
  `vi.setSystemTime()`, então não depende do relógio da máquina.

### Suítes

| Arquivo                                        | Testes | Cobertura                                                                 |
| ---------------------------------------------- | :----: | ------------------------------------------------------------------------- |
| `src/utils/format.test.js`                     |   7    | `money` (BRL e zero), `formatDateTime`, `formatCountdown` com prazo cheio, tempo decorrido, expirado e **regressão do `NaN`** |
| `src/utils/validators.test.js`                 |   7    | nome válido, bordas 2/80, curto, longo, e-mail inválido (sem `@`, sem domínio, com espaço), `trim`, dois erros simultâneos |
| `src/services/api.test.js`                     |   8    | normalização `_id` -> `id`, payload do POST, query `?email=` codificada, ausência de query, 404 -> `null`, 500 propagado, `fields` propagados, payload do sandbox |
| `src/components/StatusBadge/StatusBadge.test.jsx` |  6  | texto dos 4 status, classe modificadora, `role="status"`, fallback do status cru |
| `src/components/Message/Message.test.jsx`      |   2    | conteúdo renderizado e modificador `message_error`                         |
| **Total**                                      | **30** |                                                                            |

### Como executar

```bash
cd frontend
npm test            # roda tudo uma vez (vitest run)
npx vitest          # modo watch durante o desenvolvimento
npx vitest format   # filtra pelos arquivos que casam com "format"
```

Saída esperada:

```text
 ✓ src/utils/validators.test.js (7 tests)
 ✓ src/services/api.test.js (8 tests)
 ✓ src/utils/format.test.js (7 tests)
 ✓ src/components/StatusBadge/StatusBadge.test.jsx (6 tests)
 ✓ src/components/Message/Message.test.jsx (2 tests)

 Test Files  5 passed (5)
      Tests  30 passed (30)
```

### Fora do escopo atual

| Item                                    | Justificativa                                                  |
| --------------------------------------- | -------------------------------------------------------------- |
| Testes de interação (clique, digitação) | exigiria jsdom + Testing Library; a lógica crítica já está coberta |
| Chamadas de efeito com polling          | depende de timers e de um servidor HTTP simulado mais elaborado  |
| Snapshot de páginas                     | frágil e de baixo valor em UI que ainda evolui                   |

---

## 15. Build e deploy

### Build local

```bash
npm run build     # gera dist/
npm run preview   # serve dist/ em http://localhost:4173
```

Referência do build atual:

```text
dist/index.html              1,00 kB
dist/assets/index-*.css     12,6 kB   (gzip 3,3 kB)
dist/assets/index-*.js     260,8 kB   (gzip 81,2 kB)
```

O bundle é único (sem code splitting): 4 rotas pequenas e uma dependência de
roteamento não justificam `React.lazy()` neste escopo.

### Vercel

| Configuração         | Valor                                   |
| -------------------- | --------------------------------------- |
| Root Directory       | `frontend`                              |
| Framework            | Vite                                    |
| Build Command        | `npm run build`                         |
| Output Directory     | `dist`                                  |
| Variável de ambiente | `VITE_API_URL` = URL do backend (Render) |

O `vercel.json` resolve o refresh das rotas do SPA:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

> A variável de ambiente só entra em vigor **após um novo deploy**. Se o catálogo
> falhar com erro de CORS, confira `VITE_API_URL` na Vercel e `FRONTEND_URL` no
> backend.

### Checklist pós-deploy

- [ ] O catálogo lista 3 produtos;
- [ ] "Comprar" abre o checkout com o produto correto;
- [ ] "Gerar Pix" leva a `/pedido/:id` com o código vindo do gateway;
- [ ] "Aprovar pagamento" muda o selo para "Pagamento confirmado"
      (exige `ALLOW_SANDBOX=true` no backend);
- [ ] Recarregar `/pedido/:id` mantém a tela (rewrite funcionando);
- [ ] Console sem erro de CORS e sem `VITE_API_URL` indefinida.

---

## 16. Troubleshooting

| Sintoma                                            | Causa provável                                     | Solução                                           |
| -------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------- |
| "Não foi possível carregar os produtos"            | Backend fora do ar ou `VITE_API_URL` errada        | Suba o backend e confira o `.env`                 |
| Catálogo vazio                                     | Banco sem produtos                                 | `cd backend && npm run seed`                      |
| Erro de CORS no console                            | `FRONTEND_URL` do backend difere do domínio atual  | Ajuste no painel do Render e redeploy             |
| "Pedido não encontrado" em outra aba               | O e-mail fica no `sessionStorage` da aba original  | Use `/consultar` com código + e-mail              |
| "Aprovar pagamento" responde 403                   | `ALLOW_SANDBOX=false` (ou `production` sem a flag) | `ALLOW_SANDBOX=true` no backend                   |
| `npm test` diz que `vitest` não existe             | Dependências não instaladas                        | `npm install`                                     |
| `npm test` parece "parado"                         | Foi usado `npx vitest` (modo watch)                 | Use `npm test` (`vitest run`) ou tecle `q`        |
| Página branca em produção após trocar a URL da API | Variável de ambiente não aplicada                  | Faça um novo deploy na Vercel                     |
| Refresh em `/pedido/abc` devolve 404 no host       | Falta o rewrite do SPA                             | Verifique o `vercel.json`                         |

---

## 17. Limitações conhecidas e roadmap

### Limitações conhecidas

- **Sem página 404 própria:** rota desconhecida redireciona para `/`
  (`<Redirect to="/" />`); não existe tela "não encontrado" para URL inválida;
- **Consulta depende do e-mail:** sem login, o `sessionStorage` é o único elo entre
  checkout e página do pedido. Abrir o link em outro dispositivo exige `/consultar`;
- **`getProductById` baixa o catálogo inteiro:** não existe `GET /api/products/:id`,
  então o checkout reusa a listagem e filtra no cliente;
- **Download simbólico:** o bloco "Acesso liberado" mostra um link de exemplo; não há
  entrega real de arquivo;
- **Contador não expira nada:** os 15 minutos são visuais - o backend não altera o
  status automaticamente;
- **Dívida de BEM:** há especificidade forçada para vencer utilitários
  (`.hero .hero__title`) e blocos estilizando outros blocos
  (`.order .status-badge`, `.sandbox .paragraph`); existem classes sem regra CSS
  (`order__subtitle`, `product-card__title`, `catalog`, `checkout`, `lookup`,
  `form`, `products`);
- **Números mágicos de estilo:** `border-radius` variado (999px, 22px, 14px, 12px,
  10px) e família tipográfica repetida sem token dedicado;
- **React Router v5:** API antiga (`Switch`, `useHistory`); v6/v7 exigiria refactor;
- **Sem Error Boundary:** erro de render derruba a árvore inteira;
- **Sem skip link** e sem gestão de foco entre rotas.

### Roadmap sugerido

| Prioridade | Item                                                             |
| :--------: | ---------------------------------------------------------------- |
|    Alta    | Página 404 dedicada e revisão de BEM (tokens de raio e fonte)     |
|    Alta    | `GET /api/products/:id` no backend para eliminar o download duplo |
|   Média    | Testes de interação com Testing Library + jsdom                   |
|   Média    | Error Boundary global e skip link                                 |
|   Média    | Migração para React Router v6/v7                                  |
|    Baixa   | Code splitting das rotas com `React.lazy`                         |
|    Baixa   | Service Worker/PWA para catálogo offline                          |

---

<sub>MiniLoja Digital - Documentação técnica do frontend · Última atualização: 29/11/2026</sub>
