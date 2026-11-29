# MiniLoja Digital - Documentação do Backend

API REST do **MiniLoja Digital**, desenvolvida como desafio técnico Full Stack Júnior. Esta documentação cobre arquitetura, modelos de dados, contratos da API, gateway de pagamento simulado, regras de negócio, testes, segurança e deploy.

---

## Sumário

1. [Visão geral](#1-visão-geral)
2. [Stack e dependências](#2-stack-e-dependências)
3. [Estrutura do projeto](#3-estrutura-do-projeto)
4. [Variáveis de ambiente](#4-variáveis-de-ambiente)
5. [Início rápido](#5-início-rápido)
6. [Arquitetura e fluxo](#6-arquitetura-e-fluxo)
7. [Modelos de dados](#7-modelos-de-dados)
8. [Referência da API](#8-referência-da-api)
9. [Middlewares](#9-middlewares)
10. [Gateway de pagamento](#10-gateway-de-pagamento)
11. [Regras de negócio](#11-regras-de-negócio)
12. [Testes automatizados](#12-testes-automatizados)
13. [Segurança](#13-segurança)
14. [Deploy](#14-deploy)
15. [Troubleshooting](#15-troubleshooting)
16. [Limitações conhecidas e roadmap](#16-limitações-conhecidas-e-roadmap)

---

## 1. Visão geral

O backend é uma API REST responsável por:

- Listar os produtos ativos da loja;
- Criar pedidos com os dados do comprador e do produto;
- Gerar um código Pix (Copia e Cola) para cada pedido;
- Consultar um pedido pelo ID, exigindo o e-mail informado na compra;
- Criar a cobrança Pix no gateway **Juntos Se Faz** (API REST v1, staging) e
  atualizar o status a partir da resposta do gateway.

A aplicação **não possui autenticação de usuário**. O pedido é consultado pelo `_id` do MongoDB, combinado com o e-mail informado na compra (obrigatório). O foco do projeto é o fluxo **catálogo → checkout → pedido → status**.

A integração com o gateway é **real**: `POST /pix` cria a cobrança e as ações de sandbox (`approve`, `decline`, `expire`) mudam o status. O que o staging do gateway não faz é persistir dados — por isso o MongoDB do projeto é a fonte de verdade do histórico, e o status gravado é sempre o que o gateway **respondeu**.

> **Princípio de segurança central:** o preço nunca vem do frontend. O backend sempre busca o valor atual no banco a partir do `productId`, impedindo manipulação de preço pelo cliente.

---

## 2. Stack e dependências

### Runtime

| Pacote   | Versão | Finalidade                            |
| -------- | ------ | ------------------------------------- |
| Node.js  | ≥ 18   | Ambiente de execução                  |
| Express  | 4.19   | Framework HTTP                        |
| Mongoose | 8.4    | ODM do MongoDB                        |
| dotenv   | 16.4   | Carregamento de variáveis de ambiente |
| cors     | 2.8    | Controle de origem cruzada            |

### Desenvolvimento e testes

| Pacote                | Versão | Finalidade                              |
| --------------------- | ------ | --------------------------------------- |
| Jest                  | 29     | Runner de testes                        |
| Supertest             | 7      | Testes de integração HTTP               |
| mongodb-memory-server | 9.4    | MongoDB em memória para testes isolados |

### Scripts (`package.json`)

| Script  | Comando                                | Finalidade                            |
| ------- | -------------------------------------- | ------------------------------------- |
| `start` | `node src/server.js`                   | Execução em produção                  |
| `dev`   | `node --watch src/server.js`           | Desenvolvimento com reload automático |
| `seed`  | `node src/scripts/seed.js`             | Popula o banco com 3 produtos         |
| `test`  | `jest --runInBand --detectOpenHandles` | Executa a suíte de testes             |

---

## 3. Estrutura do projeto

```text
backend/
├── .env                      # Variáveis locais (NÃO versionar)
├── .env.example              # Template público das variáveis
├── .gitignore
├── package.json
├── src/
│   ├── server.js             # Entrada: conecta ao banco e sobe o servidor HTTP
│   ├── app.js                # Monta o Express (CORS, JSON, rotas, erros)
│   ├── config/
│   │   └── db.js             # Conexão com o MongoDB
│   ├── models/
│   │   ├── Product.js        # Schema de produto
│   │   └── Order.js          # Schema de pedido
│   ├── controllers/
│   │   ├── productsController.js
│   │   └── ordersController.js
│   ├── routes/
│   │   ├── products.js       # GET /api/products
│   │   └── orders.js         # POST / GET / sandbox
│   ├── middlewares/
│   │   ├── validateOrder.js
│   │   └── errorHandler.js
│   ├── services/
│   │   ├── paymentGateway.js    # Porta de pagamento (contrato de domínio)
│   │   └── juntosSefazClient.js # Cliente HTTP do gateway (Bearer + timeout)
│   ├── utils/
│   │   └── orderStatus.js       # Mapa de status do gateway + regras R3/R4
│   └── scripts/
│       └── seed.js           # Popula produtos no banco
└── tests/
    ├── setup.js              # MongoDB em memória + limpeza entre testes
    └── orders.test.js        # 5 testes de integração do caminho crítico
```

### Separação de responsabilidades

| Camada                       | Responsabilidade                                                              |
| ---------------------------- | ----------------------------------------------------------------------------- |
| `server.js`                  | Apenas inicia o servidor (conexão com banco + `listen`).                      |
| `app.js`                     | Apenas monta o Express. Permite que os testes importem `app` sem abrir porta. |
| `routes/`                    | Mapeiam URL → controller.                                                     |
| `controllers/`               | Contêm a lógica de cada rota.                                                 |
| `middlewares/`               | Isolam validação e tratamento centralizado de erros.                          |
| `services/paymentGateway.js` | **Única** camada que se comunica com o gateway de pagamento.                  |

---

## 4. Variáveis de ambiente

Todas são lidas de `process.env` (carregadas via `dotenv`).

| Variável       | Obrigatória | Padrão                  | Descrição                                                              |
| -------------- | :---------: | ----------------------- | ---------------------------------------------------------------------- |
| `PORT`         |     Não     | `3000`                  | Porta HTTP                                                             |
| `MONGODB_URI`  |   **Sim**   | -                       | String de conexão do MongoDB                                           |
| `FRONTEND_URL` |     Não     | `http://localhost:5173` | Origem permitida no CORS                                               |
| `NODE_ENV`     |     Não     | `development`           | Em `production`, oculta a mensagem de erros 5xx |
| `ALLOW_SANDBOX` |    Não     | `false` em produção     | Libera a rota de simulação de status                  |
| `JUNTOS_SEFAZ_BASE_URL` | Não | `https://www.juntosefaz.com.br/gateway/api/v1` | Base da API do gateway        |
| `JUNTOS_SEFAZ_TOKEN` | **Sim em produção** | -              | Token Bearer do gateway; sem ele o serviço usa o modo mock |
| `GATEWAY_TIMEOUT_MS` |  Não     | `8000`                  | Timeout (ms) das chamadas ao gateway                  |

**`.env.example`**

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/miniloja
FRONTEND_URL=http://localhost:5173
NODE_ENV=development

JUNTOS_SEFAZ_BASE_URL=https://www.juntosefaz.com.br/gateway/api/v1
JUNTOS_SEFAZ_TOKEN=
GATEWAY_TIMEOUT_MS=8000

ALLOW_SANDBOX=true
```

**`.gitignore`**

```text
node_modules/
.env
coverage/
```

> ⚠️ **Nunca versione o arquivo `.env`.** Nenhuma credencial deve existir no código-fonte ou no repositório.

---

## 5. Início rápido

### Pré-requisitos

- Node.js ≥ 18
- MongoDB local **ou** uma URI do MongoDB Atlas

### Instalação e execução

```bash
cd backend

# 1. Instalar dependências
npm install

# 2. Configurar variáveis de ambiente
cp .env.example .env
# Edite MONGODB_URI no .env (Mongo local ou Atlas)

# 3. Popular o banco com 3 produtos (executar uma única vez)
npm run seed

# 4. Subir o servidor em modo desenvolvimento
npm run dev
```

O servidor ficará disponível em `http://localhost:3000`.

### Verificação

```bash
curl http://localhost:3000/api/health
# {"ok":true,"gateway":"juntos-sefaz"}   (retorna "mock" quando não há token)

curl http://localhost:3000/api/products
# [ { "_id": "...", "name": "Guia Prático de Produtividade", ... }, ... ]
```

### Conectando o frontend

No arquivo `frontend/.env`:

```env
VITE_API_URL=http://localhost:3000
```

Reinicie o `npm run dev` do frontend após a alteração.

---

## 6. Arquitetura e fluxo

### Fluxo de uma compra

```mermaid
sequenceDiagram
    autonumber
    participant C as Cliente (React)
    participant A as API (Express)
    participant G as Gateway (simulado)
    participant D as MongoDB

    C->>A: GET /api/products
    A->>D: Product.find({ active: true })
    D-->>A: produtos
    A-->>C: 200 [produtos]

    C->>A: POST /api/orders { productId, name, email }
    A->>D: Product.findById(productId)
    D-->>A: produto (preço atual)
    A->>G: createPix(order)
    G-->>A: { tradeNo, pixCode }
    A->>D: Order.save()
    A-->>C: 201 pedido completo + Pix

    Note over C: Usuário "paga" o Pix

    C->>A: POST /api/orders/:id/sandbox-status { status: "paid" }
    A->>D: Order.findById + save
    A-->>C: 200 pedido atualizado

    loop Polling a cada 1,5 s
        C->>A: GET /api/orders/:id
        A-->>C: 200 pedido
    end
```

### Ordem de inicialização

1. `server.js` carrega o `dotenv`;
2. Chama `connectDB()` → `mongoose.connect(MONGODB_URI)`;
3. Importa `app.js` (que já montou CORS, JSON, rotas e handler de erro);
4. Chama `app.listen(PORT)`;
5. Registra o handler de `SIGTERM` para encerrar a conexão com o banco de forma limpa.

### Tratamento de erros

Todo controller utiliza `try/catch` e delega para `next(err)`. O `errorHandler` central registra o stack no console e responde com mensagem genérica em produção ou com a mensagem real em desenvolvimento.

---

## 7. Modelos de dados

### 7.1 Product

| Campo                     | Tipo    | Obrigatório | Regras                                        |
| ------------------------- | ------- | :---------: | --------------------------------------------- |
| `name`                    | String  |     Sim     | -                                             |
| `type`                    | String  |     Sim     | Ex.: `"E-book"`, `"Planilha"`, `"Mini-curso"` |
| `description`             | String  |     Sim     | -                                             |
| `priceCents`              | Number  |     Sim     | `min: 0`. Sempre em **centavos**              |
| `active`                  | Boolean |     Não     | Padrão `true`                                 |
| `cover`                   | String  |     Sim     | Gradiente CSS (ex.: `"linear-gradient(...)"`) |
| `createdAt` / `updatedAt` | Date    |    Auto     | Gerados por `timestamps: true`                |

**Índices:** nenhum explícito (as consultas filtram por `active`).

### 7.2 Order

| Campo                     | Tipo               | Obrigatório | Regras                                                         |
| ------------------------- | ------------------ | :---------: | -------------------------------------------------------------- |
| `productId`               | ObjectId → Product |     Sim     | Referência ao produto                                          |
| `productName`             | String             |     Sim     | Cópia do nome no momento da compra                             |
| `amountCents`             | Number             |     Sim     | Cópia do preço no momento da compra                            |
| `customerName`            | String             |     Sim     | -                                                              |
| `customerEmail`           | String             |     Sim     | `lowercase: true`                                              |
| `status`                  | String             |     Não     | Enum: `pending`, `paid`, `failed`, `expired`. Padrão `pending` |
| `pixCode`                 | String             |     Sim     | Código Pix Copia e Cola                                        |
| `gatewayTradeNo`          | String             |     Não     | ID da transação no gateway                                     |
| `gatewayStatus`           | String             |     Não     | Status bruto devolvido pelo gateway (auditoria)                |
| `createdAt` / `updatedAt` | Date               |    Auto     | Gerados por `timestamps: true`                                 |

**Índices:** `customerEmail` (otimiza a consulta por e-mail).

> **Por que copiar `productName` e `amountCents`?** Se o produto for renomeado ou tiver o preço alterado depois, o pedido preserva exatamente o que foi comprado, mantendo o histórico correto.

### Ciclo de vida do status

```mermaid
stateDiagram-v2
    [*] --> pending: Pedido criado
    pending --> paid
    pending --> failed
    pending --> expired
    paid --> paid: Imutável (400 ao tentar alterar)
```

---

## 8. Referência da API

**Base URL**

| Ambiente | URL                                     |
| -------- | --------------------------------------- |
| Local    | `http://localhost:3000`                 |
| Produção | `https://miniloja-backend.onrender.com` |

Todas as respostas são JSON.

**Formato padrão de erro**

```json
{ "message": "descrição do erro" }
```

**Erros de validação** incluem o detalhamento por campo:

```json
{ "message": "Dados inválidos", "fields": { "email": "E-mail inválido" } }
```

### Resumo dos endpoints

| Método | Rota                             | Descrição                | Disponibilidade         |
| ------ | -------------------------------- | ------------------------ | ----------------------- |
| `GET`  | `/api/health`                    | Health check             | Sempre                  |
| `GET`  | `/api/products`                  | Lista produtos ativos    | Sempre                  |
| `POST` | `/api/orders`                    | Cria pedido e gera Pix   | Sempre                  |
| `GET`  | `/api/orders/:id`                | Consulta pedido          | Sempre                  |
| `POST` | `/api/orders/:id/sandbox-status` | Simula mudança de status | Apenas fora de produção |

---

### 8.1 `GET /api/health`

Health check simples, usado para monitoramento e para "acordar" a instância no Render.

**Resposta `200 OK`**

```json
{ "ok": true }
```

```bash
curl https://miniloja-backend.onrender.com/api/health
```

---

### 8.2 `GET /api/products`

Lista todos os produtos ativos.

**Resposta `200 OK`** - array de objetos `Product`:

```json
[
  {
    "_id": "673abc...",
    "name": "Guia Prático de Produtividade",
    "type": "E-book",
    "description": "Estratégias práticas...",
    "priceCents": 2990,
    "active": true,
    "cover": "linear-gradient(135deg, #0f3d24 0%, #286a44 100%)",
    "createdAt": "2026-11-29T...",
    "updatedAt": "2026-11-29T..."
  }
]
```

| Status | Motivo                  |
| ------ | ----------------------- |
| `500`  | Falha de banco de dados |

---

### 8.3 `POST /api/orders`

Cria um pedido, gera o Pix (via gateway simulado) e retorna o pedido completo.

**Corpo da requisição**

```json
{
  "productId": "673abc...",
  "name": "Michael Ribeiro",
  "email": "michael@example.com"
}
```

**Validação** (middleware `validateOrder`)

| Campo       | Regra                         |
| ----------- | ----------------------------- |
| `productId` | Obrigatório                   |
| `name`      | 2 a 80 caracteres após `trim` |
| `email`     | Formato válido após `trim`    |

**Resposta `201 Created`**

```json
{
  "_id": "673def...",
  "productId": "673abc...",
  "productName": "Guia Prático de Produtividade",
  "amountCents": 2990,
  "customerName": "Michael Ribeiro",
  "customerEmail": "michael@example.com",
  "status": "pending",
  "pixCode": "00020101021226MINILOJA...",
  "gatewayTradeNo": "MOCK-673DEF12",
  "createdAt": "2026-11-29T...",
  "updatedAt": "2026-11-29T..."
}
```

**Erros**

| Status | Motivo                                       |
| ------ | -------------------------------------------- |
| `400`  | Dados inválidos (retorna `fields` por campo) |
| `404`  | Produto não encontrado ou inativo            |
| `502`  | Gateway recusou ou está indisponível (nada é persistido) |
| `504`  | Gateway não respondeu dentro de `GATEWAY_TIMEOUT_MS`     |
| `500`  | Falha interna                                |

> **Transação com o gateway:** `pixCode`, `gatewayTradeNo` e `gatewayStatus`
> vêm da resposta de `POST /pix`. Se o gateway falhar, o pedido **não** é salvo
> (pedido sem pagamento não existe) e a API responde `502`/`504`.

**Exemplo**

```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "productId": "673abc...",
    "name": "Michael Ribeiro",
    "email": "michael@example.com"
  }'
```

**Processamento interno**

1. O middleware valida os campos;
2. O controller busca o produto por `_id` - se não existir ou estiver inativo, responde `404`;
3. Cria o `Order` com `productName` e `amountCents` **do produto** (nunca do body);
4. Chama `createPix(order)`, que retorna `{ tradeNo, pixCode }`;
5. Salva o pedido no banco;
6. Retorna o pedido.

---

### 8.4 `GET /api/orders/:id`

Consulta um pedido pelo `_id` do MongoDB.

**Query param opcional**

| Parâmetro | Descrição                                                    |
| --------- | ------------------------------------------------------------ |
| `email`   | **Obrigatório.** Deve coincidir com o `customerEmail` do pedido |

**Resposta `200 OK`**

```json
{
  "_id": "673def...",
  "status": "paid",
  "productName": "Guia Prático de Produtividade",
  "amountCents": 2990,
  "customerName": "Michael Ribeiro",
  "customerEmail": "michael@example.com",
  "pixCode": "000201...",
  "gatewayTradeNo": "MOCK-673DEF12",
  "createdAt": "...",
  "updatedAt": "..."
}
```

**Erros**

| Status | Motivo                                       |
| ------ | -------------------------------------------- |
| `400`  | `id` malformado **ou** `email` ausente na query              |
| `404`  | Pedido inexistente **ou** e-mail não confere                 |

**Exemplo com e-mail** (usado pela tela de consulta do frontend)

```bash
curl "http://localhost:3000/api/orders/673def...?email=michael@example.com"
```

---

### 8.5 `POST /api/orders/:id/sandbox-status`

> **Apenas demonstração.** Simula a mudança de status. Com o gateway ativo, a rota chama `POST /pix/:id/{approve|decline|expire}` e grava o status devolvido pelo gateway — nunca o valor enviado no corpo. Bloqueada quando `ALLOW_SANDBOX=false`.

**Corpo da requisição**

```json
{ "status": "paid" }
```

Valores aceitos: `pending`, `paid`, `failed`, `expired`.

**Resposta `200 OK`** - pedido atualizado.

**Erros**

| Status | Motivo                                                      |
| ------ | ----------------------------------------------------------- |
| `400`  | Status inválido **ou** pedido já está `paid`                |
| `403`  | `ALLOW_SANDBOX=false` (ou `production` sem a flag)             |
| `404`  | Pedido não encontrado                                       |

**Exemplo**

```bash
curl -X POST http://localhost:3000/api/orders/673def.../sandbox-status \
  -H "Content-Type: application/json" \
  -d '{"status":"paid"}'
```

**Regra aplicada:** se `order.status === "paid"`, a rota retorna `400` e **não altera** o pedido, impedindo que um pedido já pago "volte atrás".

---

## 9. Middlewares

### 9.1 `validateOrder`

Executa antes de `createOrder`. Valida:

- `productId` presente;
- `name` entre 2 e 80 caracteres (após `trim`);
- `email` no formato `x@y.z`.

Em caso de falha, responde `400` com o objeto `fields` detalhado e **interrompe** a cadeia. Em caso de sucesso, chama `next()`.

### 9.2 `errorHandler`

Centraliza todos os erros propagados via `next(err)`.

```js
function errorHandler(err, req, res, _next) {
  const status = err.status || 500;

  if (status >= 500) console.error(err);
  else console.warn(`[${status}] ${req.method} ${req.originalUrl} - ${err.message}`);

  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Corpo da requisição excede o limite permitido' });
  }

  if (err.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    return res.status(400).json({ message: 'JSON inválido no corpo da requisição' });
  }

  // Só erro de servidor é mascarado; 4xx é mensagem segura e útil ao cliente.
  const message = status >= 500 && process.env.NODE_ENV === 'production'
    ? 'Erro interno do servidor'
    : err.message;

  if (err.retryAfter) res.set('Retry-After', String(err.retryAfter));

  return res.status(status).json({ message });
}
```

| Situação                    | Comportamento                                             |
| --------------------------- | --------------------------------------------------------- |
| `5xx`                       | Loga o stack; em `production` responde mensagem genérica   |
| `4xx`                       | Loga em `warn`; devolve a mensagem real (segura)           |
| Corpo acima de 10 kb        | `413` com mensagem em português                            |
| JSON malformado             | `400` com mensagem em português                            |
| Rate limit do gateway (429) | `503` + header `Retry-After: 60`                           |

---

## 10. Gateway de pagamento

> **Atualização — integração real:** o backend usa o gateway **Juntos Se Faz**
> (API REST v1, staging) através de `services/juntosSefazClient.js`:
> `POST /pix` para criar a cobrança e `POST /pix/:id/{approve|decline|expire}`
> para as ações de sandbox, com `Authorization: Bearer`, timeout de 8 s e
> tratamento de 401/429/503. O status gravado no pedido vem da **resposta do
> gateway**, nunca do corpo enviado. Sem `JUNTOS_SEFAZ_TOKEN`, o serviço entra
> em modo mock (é o modo usado nos testes). Os itens 10.1–10.3 abaixo ficam
> como registro do plano original.

### 10.1 Situação atual

A integração com um gateway real (**Pagsmile** ou **Juntos Se Faz**) não foi concluída dentro do prazo, devido a:

- Ausência de documentação pública acessível para o fluxo de Pix no Juntos Se Faz;
- Problemas de acesso/credenciais no sandbox da Pagsmile.

### 10.2 Solução adotada: gateway simulado

Arquivo: `src/services/paymentGateway.js`. Expõe duas funções:

#### `createPix(order)`

Gera um código Pix fictício e um `tradeNo` a partir do `_id` do pedido.

```js
function createPix(order) {
  const fakePix =
    "00020101021226MINILOJA" +
    order._id.toString().slice(-8).toUpperCase() +
    "5303986540" +
    order.amountCents +
    "5802BR5913MINILOJA TESTE6009SAO PAULO6304TEST";

  return {
    tradeNo: "MOCK-" + order._id.toString().slice(-8),
    pixCode: fakePix,
  };
}
```

> ⚠️ O `fakePix` **não é um Pix válido**. Possui apenas o aspecto visual de um Copia e Cola, para fins de demonstração, e **não pode ser pago em nenhum banco**.

#### `setStatus(order, status)`

Valida o status informado e retorna o objeto atualizado. Utilizada pela rota `sandbox-status`.

### 10.3 Migração para um gateway real

A assinatura de `createPix` permanece `(order) → { tradeNo, pixCode }`; apenas o corpo da função muda.

**Exemplo hipotético (Pagsmile):**

```js
const axios = require("axios"); // ou fetch nativo

async function createPix(order) {
  const auth = Buffer.from(
    `${process.env.PAGSMILE_APP_ID}:${process.env.PAGSMILE_SECURITY_KEY}`,
  ).toString("base64");

  const { data } = await axios.post(
    `${process.env.PAGSMILE_BASE_URL}/trade/pay`,
    {
      app_id: process.env.PAGSMILE_APP_ID,
      out_trade_no: order._id.toString(),
      method: "PIX",
      notify_url: process.env.PAGSMILE_NOTIFY_URL,
      timestamp: Math.floor(Date.now() / 1000),
      subject: order.productName,
      order_amount: (order.amountCents / 100).toFixed(2), // reais, string
      order_currency: "BRL",
      buyer_id: order.customerEmail,
    },
    { headers: { Authorization: `Basic ${auth}` } },
  );

  return {
    tradeNo: data.trade_no,
    pixCode: data.qr_code,
  };
}
```

| O que **não** muda                 | O que muda                                                                                             |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `Order.js` (modelo)                | Corpo de `createPix` em `paymentGateway.js`                                                            |
| `ordersController.js` (controller) | Novas variáveis de ambiente (`PAGSMILE_APP_ID`, `PAGSMILE_SECURITY_KEY`)                               |
| Rotas, middlewares e testes        | Nova rota pública `POST /api/webhooks/pagsmile`, que re-consulta o gateway antes de atualizar o pedido |
|                                    | O controller passa a usar `await createPix(order)` (hoje a chamada é síncrona)                         |

### 10.4 Boas práticas já respeitadas

- Valores em **centavos** no banco, convertidos para reais (`/100`, `.toFixed(2)`) apenas no momento de chamar o gateway;
- `out_trade_no` = `_id` do pedido (já único, evitando duplicidade);
- Credenciais em `.env`, nunca no código ou no frontend;
- O webhook futuro deve **re-consultar o gateway** e jamais confiar no corpo recebido (princípio anti-fraude);
- `paid` nunca regride (regra implementada no controller e coberta por teste).

---

### 10.5 Contrato da integração atual

| Operação nossa               | Chamada ao gateway      | O que é gravado no pedido                                            |
| ---------------------------- | ----------------------- | -------------------------------------------------------------------- |
| `POST /api/orders`           | `POST /pix`             | `pixCode` = `pix_code`, `gatewayTradeNo` = `id`, `gatewayStatus` = `status` |
| `sandbox-status {paid}`      | `POST /pix/:id/approve` | `status` = mapa(`approved`) = `paid`                                  |
| `sandbox-status {failed}`    | `POST /pix/:id/decline` | `status` = mapa(`declined`) = `failed`                                |
| `sandbox-status {expired}`   | `POST /pix/:id/expire`  | `status` = mapa(`expired`) = `expired`                                |
| `GET /api/orders/:id?email=` | — (nenhuma chamada)     | leitura pura no MongoDB                                               |

**Payload enviado na criação**

```json
{ "amount": 29.9, "currency": "BRL", "reference": "673def...", "method": "pix" }
```

`amount` é `amountCents / 100` arredondado em 2 casas; `reference` é o `_id` do
pedido (único, evitando cobrança duplicada).

**Mapa de status** (`src/utils/orderStatus.js`)

| Gateway                                     | Domínio   |
| ------------------------------------------- | --------- |
| `pending`                                   | `pending` |
| `approved`, `confirmed`, `captured`         | `paid`    |
| `declined`, `failed`, `canceled`, `cancelled` | `failed`  |
| `expired`                                   | `expired` |
| desconhecido                                | `pending` |

**Erros do gateway → nossa resposta:** `401` → `502`, `503` → `502`,
`429` → `503` + `Retry-After`, `400/413/500` → `502`, timeout/DNS → `504`.
Nenhum detalhe de credencial chega ao cliente final.

**Consumo do limite:** 1 chamada por criação e 1 por ação de sandbox. O polling
do frontend (`GET /api/orders/:id`) **não** chama o gateway, então o limite de
120 req/min por IP fica folgado.

---

## 11. Regras de negócio

| Código | Regra                                                            | Onde é aplicada                                                |
| :----: | ---------------------------------------------------------------- | -------------------------------------------------------------- |
| **R1** | O preço vem sempre do banco; o frontend envia apenas `productId` | `ordersController.createOrder`                                 |
| **R2** | Produto inativo não pode ser comprado                            | `createOrder` (checa `product.active`)                         |
| **R3** | O pedido nasce `pending`                                         | Schema `Order` + controller                                    |
| **R4** | Pedido `paid` nunca volta atrás                                  | `sandboxStatus` retorna `400` se `status === "paid"`           |
| **R5** | Somente o servidor altera o status                               | Nenhuma rota aceita `status` no body de criação                |
| **R6** | O link de download só é exibido com `paid`                       | Frontend (visual); o backend não valida - o "link" é simbólico |
| **R7** | Valores monetários em centavos no banco                          | `amountCents`, `priceCents` (Number)                           |

---

## 12. Testes automatizados

### Estratégia

A suíte contém **42 testes** em 3 arquivos: `orders.test.js` (integração HTTP), `gateway.test.js` (integração com o gateway, com o cliente HTTP mockado) e `orderStatus.test.js` (regras R3/R4 e mapa de status). Cada teste de integração:

- Usa um MongoDB **em memória** (`mongodb-memory-server`), dispensando Mongo local;
- Limpa as coleções entre execuções (`afterEach`);
- Exercita o app Express via **Supertest**, sem abrir porta de rede.

### `tests/setup.js`

```text
beforeAll:  sobe MongoMemoryServer + mongoose.connect
afterAll:   mongoose.disconnect + mongoServer.stop
afterEach:  limpa todas as coleções
```

### `tests/orders.test.js`

|  #  | Teste                                                      | O que valida                                                                             |
| :-: | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
|  1  | `GET /api/products` retorna lista de produtos ativos       | Status 200, array, tamanho correto                                                       |
|  2  | `POST /api/orders` com dados válidos cria pedido `pending` | Status 201, `status: "pending"`, `pixCode` iniciando com `000201`, `amountCents` correto |
|  3  | `POST /api/orders` com e-mail inválido retorna 400         | Status 400, `fields.email` presente                                                      |
|  4  | `GET /api/orders/:id` retorna pedido existente             | Status 200, `_id` confere                                                                |
|  5  | `POST /api/orders/:id/sandbox-status` altera status        | Status 200, `status: "paid"`, persistência confirmada com `Order.findById`               |

### Execução

```bash
cd backend
npm test
```

**Saída esperada**

```text
PASS tests/orders.test.js
  API crítica
    ✓ GET /api/products retorna lista de produtos ativos
    ✓ POST /api/orders com dados válidos cria pedido pending
    ✓ POST /api/orders com e-mail inválido retorna 400
    ✓ GET /api/orders/:id retorna pedido existente
    ✓ POST /api/orders/:id/sandbox-status altera status (gateway simulado)

Tests: 5 passed, 5 total
```

### 12.3 Suítes atuais (42 testes)

| Arquivo                 | Testes | Cobre                                                                                   |
| ----------------------- | :----: | --------------------------------------------------------------------------------------- |
| `tests/orders.test.js`  |   15   | catálogo, criação, R1, validações 400, 404 de produto, e-mail obrigatório, R4, 404 JSON |
| `tests/gateway.test.js` |   7    | criação via gateway, 502 sem persistir, `pix_code` ausente, `approve`, falha na ação, status inválido, 403 |
| `tests/orderStatus.test.js` | 20 | mapa de status e regras R3/R4                                                            |

`tests/setup.js` define `PAYMENTS_MODE=mock`, então a suíte **nunca** depende de
rede nem do gateway.

### Fora do escopo atual

| Item                           | Justificativa                                 |
| ------------------------------ | --------------------------------------------- |
| 404 de produto inexistente     | Coberto indiretamente (mesmo caminho de erro) |
| Webhook                        | Não implementado (gateway simulado)           |
| Concorrência / race conditions | Fora do escopo do desafio                     |
| Testes de performance e carga  | Fora do escopo do desafio                     |

---

## 13. Segurança

### Controles implementados

| Item                            | Implementação                                                        |
| ------------------------------- | -------------------------------------------------------------------- |
| Preço não manipulável           | O backend lê `priceCents` do banco; o body recebe apenas `productId` |
| Validação server-side           | Middleware `validateOrder` valida `name`, `email` e `productId`      |
| Status controlado pelo servidor | Nenhuma rota pública aceita `status` na criação                      |
| Sandbox controlado por flag      | `sandbox-status` retorna `403` quando `ALLOW_SANDBOX=false`         |
| Credenciais fora do código      | `.env` no `.gitignore`; `.env.example` no repositório                |
| CORS restrito                   | `origin: FRONTEND_URL` (nunca `*`)                                   |
| Corpo limitado                  | `express.json({ limit: "10kb" })`                                    |
| Erros sem vazamento em produção | `errorHandler` mascara a mensagem em `production`                    |
| `paid` não regride              | Regra explícita no controller + teste automatizado                   |

### Não implementado (e justificativa)

| Item                  | Justificativa                                                   |
| --------------------- | --------------------------------------------------------------- |
| JWT / autenticação    | Diferencial opcional; consulta por ID + e-mail atende ao escopo |
| Helmet                | Diferencial opcional; adicionaria headers de segurança HTTP     |
| Rate limit            | Diferencial opcional; protegeria contra abuso                   |
| Assinatura de webhook | Não há webhook real (gateway simulado)                          |
| HTTPS                 | Responsabilidade do Render, que o provê automaticamente         |

### Recomendações para a v2

- `helmet()` aplicado globalmente;
- `express-rate-limit` em `POST /api/orders` (ex.: 10 req/min por IP);
- `mongo-sanitize` ou validação explícita do formato do `_id` antes de `findById` (evita `CastError` → `500`);
- Logging estruturado (`pino` ou `winston`) no lugar de `console`;
- Assinatura HMAC no webhook, quando o gateway real for integrado;
- `paid` definido exclusivamente pelo webhook real - a rota `sandbox-status` deixaria de existir em produção.

---

## 14. Deploy

### Arquitetura de produção

```mermaid
flowchart LR
    A["Vercel<br/>(Frontend React)"] -- "HTTPS + CORS" --> B["Render<br/>(Backend Express)"]
    B -- "Mongo URI" --> C[("MongoDB Atlas<br/>M0 Free")]
```

### 14.1 MongoDB Atlas

1. Criar um cluster **M0 Free**;
2. Criar um usuário em **Database Access**;
3. Em **Network Access**, liberar `0.0.0.0/0` (o Render utiliza IPs dinâmicos);
4. Copiar a URI de conexão (`mongodb+srv://...`);
5. Popular o banco com o seed:

```bash
MONGODB_URI="mongodb+srv://..." node src/scripts/seed.js
```

### 14.2 Render (backend)

| Configuração   | Valor         |
| -------------- | ------------- |
| Root Directory | `backend`     |
| Build Command  | `npm install` |
| Start Command  | `npm start`   |

**Variáveis de ambiente**

| Chave          | Valor                                                      |
| -------------- | ---------------------------------------------------------- |
| `MONGODB_URI`  | URI do Atlas                                               |
| `FRONTEND_URL` | URL do Vercel (ex.: `https://miniloja.vercel.app`)         |
| `NODE_ENV`     | `production`                                               |
| `ALLOW_SANDBOX`| `true` (necessário para a demonstração em produção)         |
| `JUNTOS_SEFAZ_TOKEN` | token Bearer obtido em `juntosefaz.com.br/gateway/conta` |

> Com `NODE_ENV=production` os erros 5xx deixam de vazar detalhe interno. A simulação de status continua funcionando porque `ALLOW_SANDBOX=true` tem precedência — sem isso a demonstração não chega ao estado `paid`. Para bloquear a rota, use `ALLOW_SANDBOX=false`.

> **Atenção:** o plano gratuito do Render hiberna após ~15 min de inatividade. A primeira requisição após o período inativo pode levar de 30 a 60 s. Para demonstrações, acesse `/api/health` cerca de 1 minuto antes.

### 14.3 Resumo das variáveis

```text
# Render (backend)
MONGODB_URI=mongodb+srv://...
FRONTEND_URL=https://miniloja.vercel.app
# NODE_ENV=production   ← somente se desejar bloquear o sandbox

# Vercel (frontend)
VITE_API_URL=https://miniloja-backend.onrender.com
```

### 14.4 Checklist pós-deploy

- [ ] `GET /api/health` retorna `{ "ok": true }`
- [ ] `GET /api/products` retorna 3 produtos
- [ ] O frontend carrega o catálogo sem erro de CORS
- [ ] Fluxo completo funciona: comprar → Pix → sandbox aprovado → `paid`
- [ ] Refresh em `/pedido/:id` não resulta em 404 (rewrite do Vercel)
- [ ] DevTools → Network: as chamadas vão para o Render e retornam `200`

---

## 15. Troubleshooting

| Sintoma                                                               | Causa provável                                                            | Solução                                                                       |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `MONGODB_URI` não definida                                            | `.env` ausente ou sem a variável                                          | `cp .env.example .env` e editar o arquivo                                     |
| `MongooseServerSelectionError` / `ETIMEDOUT`                          | IP não liberado no Atlas                                                  | Atlas → Network Access → liberar `0.0.0.0/0`                                  |
| Erro de CORS no frontend                                              | `FRONTEND_URL` no Render difere da URL real do Vercel                     | Atualizar a variável no Render e fazer redeploy                               |
| `CastError: Cast to ObjectId failed` (`400` em `GET /api/orders/:id`) | ID enviado não é um `ObjectId` válido (ex.: `/api/orders/abc`)            | Retorna `400` com `{ message: "id inválido" }`                                |
| Primeira requisição lenta em produção                                 | Instância do plano gratuito do Render hibernada                           | Acessar `/api/health` antes da demo ou considerar um plano pago               |
| `npm test` falha por timeout                                          | `mongodb-memory-server` baixando o binário na primeira execução (1–2 min) | Executar novamente após o download; se persistir, verificar a conexão de rede |

---

## 16. Limitações conhecidas e roadmap

### Limitações conhecidas

- **Pix do sandbox não é pagável:** o `pix_code` devolvido pelo gateway é fictício (`SIMULATED_PIX_NOT_PAYABLE_...`) e não pode ser pago em nenhum banco;
- **Sandbox sem persistência:** o ambiente staging não guarda estado, então não há como reconsultar o status de um pagamento. A fonte de verdade é a resposta das ações (`approve`/`decline`/`expire`), gravada no nosso banco;
- **Sem webhook:** a documentação do gateway não expõe `notify_url` nem assinatura; o recurso `webhooks` é um CRUD simulado, sem entrega real de eventos;
- **Consulta exige e-mail:** `GET /api/orders/:id` responde `400` sem `email` e `404` quando o e-mail não confere;
- **Download simbólico (R6):** a liberação do conteúdo é apenas visual no frontend.

### Roadmap sugerido

| Prioridade | Item                                                                               |
| :--------: | ---------------------------------------------------------------------------------- |
|    Alta    | Webhook com re-consulta e assinatura, quando o gateway oferecer suporte            |
|    Média   | Reconsulta de status, caso o gateway passe a persistir dados                       |
|   Média    | `helmet` e `express-rate-limit`                                                    |
|   Média    | Logging estruturado (`pino`/`winston`)                                             |
|   Média    | Remoção da rota `sandbox-status` em produção                                       |
|   Baixa    | Testes adicionais (404 de produto, webhook, concorrência)                          |

---

## 17. Fluxo completo, passo a passo

1. **Catálogo.** O frontend abre `/` e chama `GET /api/products`. O
   `productsController` executa `Product.find({ active: true }).lean()` e devolve
   o array; cada card usa `_id` como `id` (normalizado em `frontend/src/services/api.js`).
2. **Clique em Comprar.** O frontend navega para `/checkout/:productId` e chama
   `GET /api/products` novamente para montar o resumo. Se o id não estiver na
   lista, a tela mostra "produto não encontrado".
3. **Formulário.** Nome (2–80 caracteres) e e-mail são validados no frontend
   (`utils/validators.js`) **e** no backend (`validateOrder`), que também confere
   o formato do `productId` com `mongoose.isValidObjectId` e normaliza
   `trim`/`lowercase` uma única vez.
4. **`POST /api/orders`.** O controller busca o produto no banco, monta o `Order`
   com **nome e preço vindos do banco** (R1), chama o gateway e só depois salva.
5. **O que vem do gateway:** `id` (`pix_...`), `status` (`pending`) e `pix_code`
   (`SIMULATED_PIX_NOT_PAYABLE_pix_...`), além de `simulated: true` e
   `environment: "staging"`. O backend guarda `id` em `gatewayTradeNo`,
   `pix_code` em `pixCode` e o status bruto em `gatewayStatus`.
6. **Resposta 201.** O frontend recebe o pedido, guarda o e-mail em
   `sessionStorage` e navega para `/pedido/:id`.
7. **Acompanhamento.** A página faz polling de `GET /api/orders/:id?email=...` a
   cada 1,5 s — leitura pura no MongoDB, **sem** chamar o gateway. Sem e-mail a
   API responde `400`; e-mail diferente responde `404`.
8. **Simulação de pagamento.** O botão "Aprovar pagamento" chama
   `POST /api/orders/:id/sandbox-status {"status":"paid"}`. O backend valida a
   transição (R3/R4), chama `POST /pix/:id/approve` e grava **o status que o
   gateway devolveu** (`approved` → `paid`). Nada é gravado se o gateway falhar.
9. **Fim.** Com `paid`, a tela libera o bloco "Acesso liberado" (link simbólico,
   R6). Com `failed`/`expired`, oferece "Gerar novo Pix", que cria um pedido novo
   (novo `_id`, nova cobrança no gateway).

**Onde cada peça vive:** rota (`routes/`) → controller (`controllers/`) → regra
de status (`utils/orderStatus.js`) → porta de pagamento
(`services/paymentGateway.js`) → HTTP (`services/juntosSefazClient.js`) →
persistência (`models/Order.js`).

---

<sub>MiniLoja Digital - Documentação técnica do backend · Última atualização: 29/11/2026</sub>
