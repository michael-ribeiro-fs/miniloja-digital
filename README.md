# MiniLoja Digital

Loja de produtos digitais com pagamento via **Pix** e acompanhamento de pedido em tempo real. Aplicação Full Stack (React + Node.js) desenvolvida como solução para o desafio técnico de **Desenvolvedor Full Stack Júnior**.

## 🔗 Aplicação online

| Serviço                | URL                                              |
| ---------------------- | ------------------------------------------------ |
| Frontend               | https://miniloja-digital.vercel.app/             |
| Backend (health check) | https://miniloja-backend.onrender.com/api/health |

> ⚠️ Os links acima são **placeholders** e serão atualizados após o deploy final.
> O backend roda no plano gratuito do Render: a primeira requisição após um período de inatividade pode levar de 30 a 60 segundos.

## Sumário

- [Problema](#problema)
- [Solução](#solução)
- [Funcionalidades](#funcionalidades)
- [Arquitetura](#arquitetura)
- [Decisões Técnicas](#decisões-técnicas)
- [Gateway de Pagamento](#gateway-de-pagamento)
- [Como Executar](#como-executar)
- [Variáveis de Ambiente](#variáveis-de-ambiente)
- [Endpoints](#endpoints)
- [Uso de Inteligência Artificial](#uso-de-inteligência-artificial)
- [Próximos Passos](#próximos-passos)
- [Licença](#licença)

---

## Problema

Comprar um produto digital de baixo valor (e-book, planilha, mini-curso) normalmente envolve um fluxo longo: criar conta, preencher um cadastro extenso e aguardar a confirmação do pagamento por e-mail. Isso gera atrito em compras rápidas e abandono no checkout.

Do ponto de vista do vendedor, também é difícil acompanhar o ciclo de vida de cada pedido (criado, pago, recusado, expirado) sem uma interface clara e sem um backend que registre todos os estados com segurança.

## Solução

Uma loja digital minimalista, **sem cadastro**, em que o usuário:

1. Escolhe um produto no catálogo;
2. Informa apenas nome e e-mail;
3. Paga com **Pix Copia e Cola**;
4. Acompanha o status do pedido em tempo real;
5. Acessa o link de download assim que o pagamento é confirmado.

O backend expõe uma API REST que gerencia pedidos, valida os dados, controla o ciclo de status (`pending` → `paid` / `failed` / `expired`) e garante que **o preço nunca venha do cliente**. O frontend é uma SPA responsiva em React que consome essa API.

## Funcionalidades

### Frontend

- Catálogo com 3 produtos em destaque, com cards em gradiente por categoria
- Checkout com validação client-side (nome de 2 a 80 caracteres, e-mail válido) e resumo do pedido
- Página de pedido com código Pix, contador de expiração (15 min), badge de status e botão **Copiar código**
- Consulta de pedido por ID + e-mail
- Painel de sandbox com ações **Aprovar / Recusar / Expirar** para testar as transições de status
- Polling de 1,5 s na página do pedido (o status muda ao vivo)
- Layout responsivo (320 / 768 / 1024 / 1440 px), sem scroll horizontal
- Estados explícitos de loading, erro e vazio em todas as chamadas

### Backend

- API REST com validação server-side de todos os campos
- Preço sempre buscado do banco, nunca aceito do cliente
- Regra de negócio: pedido `paid` nunca volta atrás
- Integração real com o gateway **Juntos Se Faz** (PIX, staging): cria a cobrança, executa as ações de sandbox e grava o status devolvido pelo gateway
- Tratamento centralizado de erros (sem vazar stack em produção)
- CORS restrito à origem do frontend
- Persistência em MongoDB Atlas
- 42 testes automatizados (integração HTTP, gateway com cliente mockado e regras de status)

## Arquitetura

```mermaid
flowchart LR
    A["Frontend<br/>React + Vite<br/>Vercel"] -->|HTTPS| B["Backend<br/>Express<br/>Render"]
    B -->|Mongoose| C[("MongoDB Atlas<br/>M0 Free")]
    B --> D["Camada de pagamento<br/>paymentGateway + juntosSefazClient"]
    D -->|"Bearer token + POST /pix"| E["Gateway Juntos Se Faz<br/>API v1 - staging"]
```

> Em texto: `Frontend (Vercel) → Backend (Render) → MongoDB Atlas` e
> `Backend → Gateway Juntos Se Faz (staging)`.

### Estrutura de pastas

```text
miniloja/
├── frontend/                    # React + Vite
│   └── src/
│       ├── components/          # Header, Navigation, Footer, ProductCard, etc.
│       ├── pages/               # Catalog, Checkout, Order, Lookup
│       ├── services/            # api.js (único ponto de fetch)
│       ├── styles/              # tokens.css + global.css
│       └── utils/               # format.js + validators.js
└── backend/                     # Express + Mongoose
    ├── src/
    │   ├── controllers/
    │   ├── routes/
    │   ├── models/
    │   ├── middlewares/
    │   ├── services/            # paymentGateway.js + juntosSefazClient.js
    │   ├── utils/               # orderStatus.js (mapa de status + R3/R4)
    │   └── scripts/             # seed.js
    └── tests/                   # orders, gateway e orderStatus (42 testes)
```

### Fluxo de uma compra

```text
1. GET  /api/products                              → catálogo (só ativos)
2. POST /api/orders {productId,name,email}         → valida e busca o preço no banco
3.     └→ POST {gateway}/pix                       → gateway devolve id + status + pix_code
4. 201 com o pedido salvo                          → pixCode, gatewayTradeNo, gatewayStatus
5. GET  /api/orders/:id?email=... (polling 1,5 s)  → lê apenas o MongoDB (não chama o gateway)
6. POST /api/orders/:id/sandbox-status {status}    → escolhe a ação approve/decline/expire
7.     └→ POST {gateway}/pix/:id/approve           → gateway devolve "approved"
8.     └→ grava status = paid (mapa do retorno)    → 200 com o pedido atualizado
```

## Decisões Técnicas

### Separação de responsabilidades

- `server.js` apenas sobe o servidor; `app.js` apenas monta o Express. Isso permite que os testes usem `app` sem abrir porta.
- `paymentGateway.js` é a **única** camada que se comunica com o gateway. Trocar por uma integração real é substituir somente esse arquivo.
- `api.js` no frontend é o **único** lugar com `fetch`. Nenhum componente faz chamadas diretas à rede.

### Segurança por padrão

- **Preço nunca vem do cliente:** o body aceita apenas `productId`; o backend busca `priceCents` no banco.
- **Status só muda pelo servidor:** nenhuma rota pública aceita `status` na criação do pedido.
- **`paid` não regride:** se o pedido já está `paid`, a rota de sandbox retorna `400`.
- **Credenciais em `.env`**, nunca no código ou no frontend.
- **CORS restrito** ao `FRONTEND_URL`.
- **Erros mascarados em produção** (`NODE_ENV=production`).

### Cópias históricas no pedido

O pedido salva `productName` e `amountCents` como cópias do produto **no momento da compra**. Se o produto mudar de nome ou de preço depois, o pedido mantém o que foi efetivamente comprado.

### Valores em centavos

O banco armazena valores sempre em centavos (`priceCents`, `amountCents`). A conversão para reais (`/100`, `.toFixed(2)`) acontece apenas na borda com o gateway.

### Stack escolhida

| Tecnologia                                   | Motivo                                                              |
| -------------------------------------------- | ------------------------------------------------------------------- |
| **React 19 + Vite + React Router**           | SPA simples, sem over-engineering (sem Redux, sem Context)          |
| **Node.js + Express + Mongoose**             | Stack dominada pelo autor, sem curva de aprendizado dentro do prazo |
| **MongoDB Atlas**                            | Dados simples, sem relações complexas                               |
| **Jest + Supertest + mongodb-memory-server** | Testes de integração reais, sem depender de Mongo local             |

## Gateway de Pagamento

O desafio exige integração com um gateway de pagamento. A opção escolhida foi o
**Juntos Se Faz**, usando a API REST v1 no ambiente de staging.

### ✅ Integração implementada: Juntos Se Faz (PIX, staging)

| Item                      | Implementação                                                                                   |
| ------------------------- | ----------------------------------------------------------------------------------------------- |
| Gateway                   | Juntos Se Faz — API REST v1, ambiente staging                                                   |
| Base URL                  | `https://www.juntosefaz.com.br/gateway/api/v1`                                                  |
| Autenticação              | Header `Authorization: Bearer <token>` (`JUNTOS_SEFAZ_TOKEN`)                                   |
| Criar cobrança            | `POST /pix` com `{ amount, currency: "BRL", reference: <orderId>, method: "pix" }`              |
| Campos usados da resposta | `id` → `gatewayTradeNo`, `pix_code` → `pixCode`, `status` → `gatewayStatus`                     |
| Ações de sandbox          | `POST /pix/:id/approve` · `/decline` · `/expire`                                                |
| Mapa de status            | `approved → paid`, `declined → failed`, `expired → expired`, `pending → pending`                |
| Timeout                   | 8 s (`GATEWAY_TIMEOUT_MS`)                                                                      |
| Erros                     | `401`/`503`/`400`/`413`/`500` → `502`; `429` → `503` + `Retry-After: 60`; falha de rede → `504` |
| Limite do gateway         | 120 req/min por IP — usamos **2 chamadas por pedido** (criação + ação)                          |
| Webhook                   | não implementado: a documentação não expõe `notify_url` nem assinatura                          |

**O que vem do gateway:** o `id` da transação (`pix_...`), o `status` inicial (`pending`) e o `pix_code` (`SIMULATED_PIX_NOT_PAYABLE_pix_...`, fictício e **não pagável**). **O que não vem:** estado persistido — o staging é simulado e não guarda dados. Por isso o MongoDB do projeto é a fonte de verdade do histórico, e o status gravado é sempre o que o gateway **respondeu** na ação, nunca o que o cliente enviou no corpo.

Arquivos: `services/paymentGateway.js` (porta/contrato de domínio) e `services/juntosSefazClient.js` (HTTP, Bearer, timeout e mapa de erros). Sem `JUNTOS_SEFAZ_TOKEN`, o serviço cai em modo mock — é o modo usado pelos testes.

### Como a integração funciona no dia a dia

1. O site envia `productId`, nome e e-mail para a API;
2. A API valida, busca o **preço no banco** e chama `POST /pix` no gateway;
3. O gateway devolve `id`, `status` e `pix_code`; a API grava os três no pedido;
4. O site exibe o código Pix e consulta o pedido a cada 1,5 s — consulta essa que lê
   **apenas o MongoDB**, sem tocar no gateway;
5. As ações de simulação chamam `POST /pix/:id/{approve|decline|expire}` e a API grava
   **o status que o gateway respondeu**, nunca o valor enviado pelo cliente.

### Por que existe o modo mock

O contrato de pagamento (`createPix` e `requestStatusChange`) é idêntico nos dois modos:

- **`juntos-sefaz`** — usado quando `JUNTOS_SEFAZ_TOKEN` está definido;
- **`mock`** — determinístico, usado quando não há token e pela suíte de testes
  (`tests/setup.js` força esse modo, então a suíte nunca depende de rede).

O código Pix gerado no staging (`SIMULATED_PIX_NOT_PAYABLE_...`) é fictício e **não
pode ser pago** — é uma característica do ambiente de testes do gateway, não uma
limitação da aplicação.

### O que o ambiente de testes do gateway não oferece

- **Não persiste dados:** uma consulta de cobrança devolve um recurso simulado, então
  não serve como fonte de verdade. Por isso o MongoDB do projeto guarda o histórico, e
  o status gravado vem da resposta das ações;
- **Não envia notificação automática (webhook):** a documentação não expõe `notify_url`
  nem assinatura. Por isso a atualização de status é feita pelas ações de simulação.

## Como Executar

### Pré-requisitos

- Node.js ≥ 18
- npm ≥ 9
- MongoDB local **ou** uma URI do MongoDB Atlas

### 1. Clonar o repositório

```bash
git clone https://github.com/SEU-USER/desafio-mini-loja.git
cd desafio-mini-loja
```

### 2. Configurar o backend

```bash
cd backend
cp .env.example .env
# edite MONGODB_URI no .env

npm install
npm run seed      # popula 3 produtos (executar uma única vez)
npm run dev       # http://localhost:3000
```

### 3. Configurar o frontend (em outro terminal)

```bash
cd frontend
echo "VITE_API_URL=http://localhost:3000" > .env

npm install
npm run dev       # http://localhost:5173
```

### 4. Rodar os testes

```bash
cd backend
npm test
```

Saída esperada: **42 passing** em 3 suítes (`orders`, `gateway` e `orderStatus`), com MongoDB em memória.

> Na primeira execução, o `mongodb-memory-server` baixa o binário do MongoDB, o que pode levar 1–2 minutos.

### 5. Fluxo de teste manual

1. Abra `http://localhost:5173`;
2. Clique em **Comprar** em qualquer produto;
3. Preencha nome e e-mail e clique em **Gerar Pix**;
4. Você será redirecionado para `/pedido/:id` com o código Pix;
5. Na seção **Ambiente de testes**, clique em **Aprovar pagamento**;
6. O status muda para verde (`paid`) e o link de download aparece;
7. Recarregue a página: o status persiste (o backend salvou no MongoDB).

## Variáveis de Ambiente

### Backend (`backend/.env`)

| Variável                |     Obrigatória     | Padrão                  | Descrição                                       |
| ----------------------- | :-----------------: | ----------------------- | ----------------------------------------------- |
| `PORT`                  |         Não         | `3000`                  | Porta HTTP                                      |
| `MONGODB_URI`           |       **Sim**       | —                       | String de conexão do MongoDB                    |
| `FRONTEND_URL`          |         Não         | `http://localhost:5173` | Origem permitida no CORS                        |
| `NODE_ENV`              |         Não         | `development`           | `production` mascara mensagens de erro 5xx      |
| `ALLOW_SANDBOX`         |         Não         | `false` em produção     | Libera `sandbox-status` (necessário na demo)    |
| `JUNTOS_SEFAZ_BASE_URL` |         Não         | URL oficial do gateway  | Base da API do Juntos Se Faz                    |
| `JUNTOS_SEFAZ_TOKEN`    | **Sim em produção** | —                       | Token Bearer; sem ele o serviço usa o modo mock |
| `GATEWAY_TIMEOUT_MS`    |         Não         | `8000`                  | Timeout das chamadas ao gateway                 |

```env
# backend/.env.example
PORT=3000
MONGODB_URI=mongodb://localhost:27017/miniloja
FRONTEND_URL=http://localhost:5173
NODE_ENV=development

JUNTOS_SEFAZ_BASE_URL=https://www.juntosefaz.com.br/gateway/api/v1
JUNTOS_SEFAZ_TOKEN=
GATEWAY_TIMEOUT_MS=8000

ALLOW_SANDBOX=true
```

### Frontend (`frontend/.env`)

| Variável       | Obrigatória | Descrição                                      |
| -------------- | :---------: | ---------------------------------------------- |
| `VITE_API_URL` |   **Sim**   | URL base da API (ex.: `http://localhost:3000`) |

```env
# frontend/.env.example
VITE_API_URL=http://localhost:3000
```

> ⚠️ **Nunca versione arquivos `.env`.** Os arquivos `.env.example` contêm apenas os nomes das variáveis, sem valores sensíveis.

## Endpoints

- **Base local:** `http://localhost:3000`
- **Base produção:** `https://miniloja-backend.onrender.com`

| Método | Rota                             | Descrição                                        | Auth |
| ------ | -------------------------------- | ------------------------------------------------ | :--: |
| `GET`  | `/api/health`                    | Health check                                     |  —   |
| `GET`  | `/api/products`                  | Lista os produtos ativos                         |  —   |
| `POST` | `/api/orders`                    | Cria pedido + Pix (`{ productId, name, email }`) |  —   |
| `GET`  | `/api/orders/:id?email=...`      | Consulta pedido (**e-mail obrigatório**)         |  —   |
| `POST` | `/api/orders/:id/sandbox-status` | Simula mudança de status (se `ALLOW_SANDBOX`)    |  —   |

**Formato de erro padrão**

```json
{ "message": "descrição do erro" }
```

**Erros de validação**

```json
{
  "message": "Dados inválidos",
  "fields": { "email": "E-mail inválido" }
}
```

📄 A documentação técnica completa do backend está em [`backend/DOC.md`](backend/DOC.md).
📄 A documentação técnica do frontend (páginas, componentes, estilos e testes) está em [`frontend/DOC.md`](frontend/DOC.md).

## Uso de Inteligência Artificial

O projeto foi construído com apoio de IA em etapas bem delimitadas, cada uma com uma
ferramenta diferente. A declaração abaixo reflete exatamente o que foi usado.

### Ferramentas e finalidade

| Ferramenta                              | Finalidade no projeto                                                                                                                                                                                                     |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **ChatGPT**                             | Pesquisa sobre como funciona uma integração de pagamento (fluxo de cobrança, autenticação e status). Esse levantamento serviu de base para a integração descrita acima.                                                   |
| **Google Stitch**                       | Design inicial: três páginas HTML separadas (catálogo, checkout e pedido), com identidade visual e layout próprios.                                                                                                       |
| **Claude (plano gratuito)**             | União das três páginas em um único HTML, harmonizando estilos e eliminando inconsistências entre elas; e leitura do enunciado para produzir o planejamento do projeto (regras de negócio, rotas, modelagem e cronograma). |
| **DeepSeek (chat gratuito)**            | Higienização do HTML/CSS, padronização para o meu nível de qualidade, aplicação de checklists e migração para React. Também apoiou a construção de parte do backend.                                                      |
| **DeepSeek via API no VS Code (Cline)** | Endurecimento do backend e do frontend já escritos: correção de bugs, integração real com o gateway, escrita de testes e varredura de qualidade (lint, regras de negócio, acessibilidade).                                |

### Linha do tempo

1. **Pesquisa** - entendimento do fluxo de uma integração de pagamento (ChatGPT);
2. **Design** - três telas em HTML avulso, com identidade visual (Stitch);
3. **Unificação** - um HTML único, sem inconsistências entre as telas (Claude);
4. **Planejamento** - leitura do desafio e produção do roteiro de execução, com
   regras de negócio, rotas, modelagem e cronograma;
5. **Higienização** - limpeza de CSS/HTML, padronização de nomes e aplicação de
   checklists de qualidade (DeepSeek);
6. **Migração para React** - componentes, páginas, hooks e camada de API (DeepSeek);
7. **Backend** - Express, Mongoose, validação, tratamento de erros e testes (DeepSeek);
8. **Endurecimento final** - integração real com o gateway, correção dos bugs
   encontrados na revisão, suíte de testes e documentação (DeepSeek via API no VS Code).

### O que foi produzido com apoio de IA

| Área         | Trechos                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------- |
| Design e CSS | Identidade visual inicial, `tokens.css`, layout responsivo e componentes em BEM                 |
| Frontend     | Estrutura de `App.jsx`, páginas, formulário de checkout, polling do pedido, `api.js`            |
| Backend      | `routes`, `controllers`, `models`, `middlewares` e `services` (cliente do gateway)              |
| Testes       | 42 testes de backend (Jest + Supertest) e 30 de frontend (Vitest)                               |
| Documentação | `backend/DOC.md`, `frontend/DOC.md`, este README e o checklist de qualidade aplicado na revisão |

### Como o código foi revisado e validado

- **Compreensão integral:** cada arquivo foi lido e explicado por mim antes do commit;
  nenhuma linha foi adicionada sem entendimento;
- **Teste manual end-to-end:** catálogo -> checkout -> Pix -> aprovação no sandbox ->
  `paid` -> acesso liberado;
- **Testes automatizados:** 72 testes (42 no backend, 30 no frontend), executados a
  cada alteração;
- **Integração real validada:** criação de cobrança e ação de aprovação executadas
  contra o sandbox do gateway, não apenas contra mocks;
- **Build de produção:** `npm run build` (frontend) e `npm start` (backend) validados;
- **Revisão de código:** ESLint (Airbnb) sem erros nos dois lados; sem `debugger` e sem
  `console.log` no código final;
- **Decisões de negócio:** as regras de status (`pending` -> `paid` / `failed` /
  `expired`, com `paid` nunca regredindo), o preço sempre vindo do banco e a exigência
  de e-mail na consulta foram definidas por mim, não pela IA.

### Registro do processo

O histórico do Git registra a evolução por etapa (commits convencionais separados por
área), e a documentação técnica de cada lado (`backend/DOC.md` e `frontend/DOC.md`)
concentra as decisões de arquitetura, as regras de negócio e os critérios de qualidade
aplicados.

> A IA foi usada como ferramenta de produtividade, **não como substituta de
> compreensão técnica**. Todas as decisões de arquitetura, regras de negócio,
> validações e trade-offs passaram por análise e validação minha, e estou preparado
> para explicá-las em uma entrevista técnica.

## Próximos Passos

Melhorias identificadas para uma v2 (fora do escopo do desafio):

- [x] **Integração real com gateway:** Juntos Se Faz (PIX, staging) implementado; falta apenas o webhook com re-consulta e assinatura HMAC
- [ ] **Autenticação JWT:** histórico de pedidos por usuário (diferencial P2 do desafio)
- [ ] **Rate limit + Helmet:** hardening HTTP
- [ ] **Validação de `_id`:** retornar `400` em `CastError` em vez de `500`
- [ ] **Logging estruturado:** `pino` ou `winston` no lugar de `console`
- [ ] **Testes adicionais:** webhook, 404 de produto e concorrência
- [ ] **Docker Compose:** diferencial do edital
- [ ] **Deploy em VM:** alternativa ao Render, que hiberna no plano gratuito

## Licença

Distribuído sob a licença **MIT**.

Copyright © 2026 Michael Ribeiro
