# DIAGRAMA 1: ESTRUTURA DE PASTAS E ARQUIVOS (FRONTEND)

```mermaid
graph TD
    classDef root fill:#082c18,stroke:#aaefbe,stroke-width:2px,color:#ffffff;
    classDef folder fill:#0f3d24,stroke:#286a44,stroke-width:1.5px,color:#e9efe9;
    classDef file fill:#fffdf8,stroke:#e4dccb,stroke-width:1px,color:#1a221c;
    classDef config fill:#f6f2e8,stroke:#b68328,stroke-width:1.5px,color:#082c18;
    classDef test fill:#e8e5dd,stroke:#55524b,stroke-width:1px,color:#55524b;
    classDef env fill:#fff1cf,stroke:#7a5200,stroke-width:1.5px,color:#7a5200;

    ROOT["frontend/"]:::root

    ROOT --> PUBLIC["public/"]:::folder
    ROOT --> SRC["src/"]:::folder
    ROOT --> DIST["dist/ (build Vite)"]:::folder
    ROOT --> CONF_PACKAGE["package.json"]:::config
    ROOT --> CONF_LOCK["package-lock.json"]:::config
    ROOT --> CONF_VITE["vite.config.js"]:::config
    ROOT --> CONF_VERCEL["vercel.json"]:::config
    ROOT --> CONF_HTML["index.html"]:::config
    ROOT --> CONF_DOC["DOC.md"]:::config
    ROOT --> CONF_ENV["env: VITE_API_URL"]:::env
    ROOT --> CONF_ENV_EX[".env.example"]:::env
    ROOT --> CONF_ESLINT[".eslintrc.json (airbnb)"]:::config
    ROOT --> CONF_ESLINT_IG[".eslintignore"]:::config
    ROOT --> CONF_GITIG[".gitignore"]:::config

    DIST --> DIST_HTML["dist/index.html"]:::file
    DIST --> DIST_JS["dist/assets/index-*.js"]:::file
    DIST --> DIST_CSS["dist/assets/index-*.css"]:::file

    PUBLIC --> FAV_SVG["favicon.svg"]:::file
    PUBLIC --> FAV_PNG["favicon.png"]:::file

    SRC --> MAIN["main.jsx"]:::file
    SRC --> APP["App.jsx"]:::file
    SRC --> APP_CSS["App.css"]:::file
    SRC --> INDEX_CSS["index.css"]:::file
    SRC --> PAGES["pages/"]:::folder
    SRC --> COMPONENTS["components/"]:::folder
    SRC --> SERVICES["services/"]:::folder
    SRC --> UTILS["utils/"]:::folder
    SRC --> STYLES["styles/"]:::folder

    STYLES --> TOKENS["tokens.css"]:::file
    STYLES --> GLOBAL["global.css"]:::file

    PAGES --> P_CATALOG["Catalog/"]:::folder
    P_CATALOG --> P_CATALOG_JSX["Catalog.jsx"]:::file
    P_CATALOG --> P_CATALOG_CSS["Catalog.css"]:::file

    PAGES --> P_CHECKOUT["Checkout/"]:::folder
    P_CHECKOUT --> P_CHECKOUT_JSX["Checkout.jsx"]:::file

    PAGES --> P_ORDER["Order/"]:::folder
    P_ORDER --> P_ORDER_JSX["Order.jsx"]:::file
    P_ORDER --> P_ORDER_CSS["Order.css"]:::file

    PAGES --> P_LOOKUP["Lookup/"]:::folder
    P_LOOKUP --> P_LOOKUP_JSX["Lookup.jsx"]:::file

    COMPONENTS --> C_HEADER["Header/"]:::folder
    C_HEADER --> C_HEADER_JSX["Header.jsx"]:::file
    C_HEADER --> C_HEADER_CSS["Header.css"]:::file

    COMPONENTS --> C_NAV["Navigation/"]:::folder
    C_NAV --> C_NAV_JSX["Navigation.jsx"]:::file
    C_NAV --> C_NAV_CSS["Navigation.css"]:::file

    COMPONENTS --> C_FOOTER["Footer/"]:::folder
    C_FOOTER --> C_FOOTER_JSX["Footer.jsx"]:::file
    C_FOOTER --> C_FOOTER_CSS["Footer.css"]:::file

    COMPONENTS --> C_CARD["ProductCard/"]:::folder
    C_CARD --> C_CARD_JSX["ProductCard.jsx"]:::file
    C_CARD --> C_CARD_CSS["ProductCard.css"]:::file

    COMPONENTS --> C_FORM["CheckoutForm/"]:::folder
    C_FORM --> C_FORM_JSX["CheckoutForm.jsx"]:::file

    COMPONENTS --> C_BADGE["StatusBadge/"]:::folder
    C_BADGE --> C_BADGE_JSX["StatusBadge.jsx"]:::file
    C_BADGE --> C_BADGE_CSS["StatusBadge.css"]:::file
    C_BADGE --> C_BADGE_TEST["StatusBadge.test.jsx"]:::test

    COMPONENTS --> C_MSG["Message/"]:::folder
    C_MSG --> C_MSG_JSX["Message.jsx"]:::file
    C_MSG --> C_MSG_CSS["Message.css"]:::file
    C_MSG --> C_MSG_TEST["Message.test.jsx"]:::test

    COMPONENTS --> C_BTN["Button.jsx"]:::file

    SERVICES --> S_API["api.js"]:::file
    SERVICES --> S_API_TEST["api.test.js"]:::test

    UTILS --> U_FMT["format.js"]:::file
    UTILS --> U_FMT_TEST["format.test.js"]:::test
    UTILS --> U_VAL["validators.js"]:::file
    UTILS --> U_VAL_TEST["validators.test.js"]:::test
```


# DIAGRAMA 2: HIERARQUIA DE COMPONENTES E ARQUITETURA DE ROTAS

```mermaid
graph TD
    classDef entry fill:#082c18,stroke:#aaefbe,stroke-width:2px,color:#ffffff;
    classDef router fill:#0f3d24,stroke:#b68328,stroke-width:2px,color:#ffffff;
    classDef layout fill:#286a44,stroke:#aaefbe,stroke-width:1.5px,color:#ffffff;
    classDef page fill:#fffdf8,stroke:#082c18,stroke-width:2px,color:#082c18;
    classDef comp fill:#f6f2e8,stroke:#286a44,stroke-width:1.5px,color:#1a221c;
    classDef link fill:#e6f6ea,stroke:#07522e,stroke-width:1px,color:#07522e;

    INDEX["index.html (#root)"]:::entry --> MAIN["main.jsx"]:::entry
    MAIN --> STRICT["React.StrictMode"]:::entry
    STRICT --> BROWSER_ROUTER["BrowserRouter (react-router-dom v5)"]:::router
    BROWSER_ROUTER --> APP["App.jsx (.page)"]:::layout

    subgraph LAYOUT_SHELL ["Estrutura de Layout Base (App.jsx)"]
        APP --> HEADER["Header.jsx (.header)"]:::layout
        APP --> NAV["Navigation.jsx (.navigation)"]:::layout
        APP --> MAIN_CONTENT["main.content (Switch do Router)"]:::router
        APP --> FOOTER["Footer.jsx (.footer)"]:::layout
    end

    subgraph HEADER_ELEMENTS ["Componente Header"]
        HEADER --> HDR_LINK["Link '/' -> MiniLoja Digital"]:::link
    end

    subgraph NAV_ELEMENTS ["Componente Navigation"]
        NAV --> NAV_CATALOG["NavLink exact '/' -> Catálogo"]:::link
        NAV --> NAV_LOOKUP["NavLink '/consultar' -> Consultar pedido"]:::link
    end

    subgraph ROUTER_SWITCH ["Mapeamento de Rotas (Switch)"]
        MAIN_CONTENT -->|exact path='/'| R_CATALOG["Catalog.jsx"]:::page
        MAIN_CONTENT -->|path='/checkout/:productId'| R_CHECKOUT["Checkout.jsx"]:::page
        MAIN_CONTENT -->|path='/pedido/:orderId'| R_ORDER["Order.jsx"]:::page
        MAIN_CONTENT -->|path='/consultar'| R_LOOKUP["Lookup.jsx"]:::page
        MAIN_CONTENT -->|fallback| R_REDIRECT["Redirect to '/'"]:::router
    end

    subgraph CATALOG_TREE ["Árvore da Página Catalog"]
        R_CATALOG --> C_MSG_CAT["Message.jsx (loading / error / empty)"]:::comp
        R_CATALOG --> C_CARD_LIST["ProductCard.jsx (renderiza n produtos)"]:::comp
        C_CARD_LIST --> PC_LINK["Link '/checkout/:id' -> Comprar"]:::link
    end

    subgraph CHECKOUT_TREE ["Árvore da Página Checkout"]
        R_CHECKOUT --> C_BACK_CHK["Link '/' -> Voltar ao catálogo"]:::link
        R_CHECKOUT --> C_MSG_CHK["Message.jsx (loading / error / not found)"]:::comp
        R_CHECKOUT --> C_FORM_CHK["CheckoutForm.jsx"]:::comp
        C_FORM_CHK --> C_BTN_FORM["Button.jsx (type='submit')"]:::comp
    end

    subgraph ORDER_TREE ["Árvore da Página Order"]
        R_ORDER --> C_MSG_ORD["Message.jsx (loading / error / not found)"]:::comp
        R_ORDER --> C_BADGE_ORD["StatusBadge.jsx"]:::comp
        R_ORDER --> C_LNK_LOOKUP["Link '/consultar'"]:::link
        R_ORDER --> C_LNK_CATALOG["Link '/' -> Voltar ao catálogo"]:::link
    end

    subgraph LOOKUP_TREE ["Árvore da Página Lookup"]
        R_LOOKUP --> C_BTN_LOOKUP["Button.jsx (type='submit')"]:::comp
    end
```


# DIAGRAMA 3: HOOKS, GERENCIAMENTO DE ESTADO LOCAL E SESSIONSTORAGE

```mermaid
graph TD
    classDef page fill:#082c18,stroke:#aaefbe,stroke-width:2px,color:#ffffff;
    classDef hook fill:#0f3d24,stroke:#b68328,stroke-width:1.5px,color:#ffffff;
    classDef state fill:#fffdf8,stroke:#286a44,stroke-width:1.5px,color:#1a221c;
    classDef storage fill:#fff1cf,stroke:#7a5200,stroke-width:2px,color:#7a5200;
    classDef context fill:#e8e5dd,stroke:#a62119,stroke-width:1px,stroke-dasharray: 5 5,color:#a62119;

    subgraph CONTEXT_STATUS ["Status da Context API"]
        NO_CONTEXT["React Context API: NÃO UTILIZADA\n(Estado 100% via useState, useEffect, props e Web Storage)"]:::context
    end

    subgraph PAGE_CATALOG ["Catalog.jsx State & Hooks"]
        CATALOG["Catalog.jsx"]:::page
        CATALOG --> ST_CAT_PROD["useState: products ([])"]:::state
        CATALOG --> ST_CAT_LOAD["useState: loading (true)"]:::state
        CATALOG --> ST_CAT_ERR["useState: error ('')"]:::state
        CATALOG --> EFF_CAT_MOUNT["useEffect ([])\n- Executa listProducts()\n- Controla flag cancelled"]:::hook
    end

    subgraph PAGE_CHECKOUT ["Checkout.jsx State & Hooks"]
        CHECKOUT["Checkout.jsx"]:::page
        CHECKOUT --> HK_CHK_PARAMS["useParams(): { productId }"]:::hook
        CHECKOUT --> HK_CHK_NAV["useHistory(): history"]:::hook
        CHECKOUT --> ST_CHK_PROD["useState: product (null)"]:::state
        CHECKOUT --> ST_CHK_LOAD["useState: loading (true)"]:::state
        CHECKOUT --> ST_CHK_ERR["useState: loadError (false)"]:::state
        CHECKOUT --> ST_CHK_SUB["useState: submitting (false)"]:::state
        CHECKOUT --> EFF_CHK_FETCH["useEffect ([productId])\n- Executa getProductById(productId)\n- Controla flag cancelled"]:::hook
    end

    subgraph COMP_CHECKOUT_FORM ["CheckoutForm.jsx State"]
        CHK_FORM["CheckoutForm.jsx"]:::page
        CHK_FORM --> ST_FORM_NAME["useState: name ('')"]:::state
        CHK_FORM --> ST_FORM_EMAIL["useState: email ('')"]:::state
        CHK_FORM --> ST_FORM_ERR["useState: errors ({})"]:::state
        CHK_FORM --> ST_FORM_BANNER["useState: banner ('')"]:::state
    end

    subgraph PAGE_ORDER ["Order.jsx State & Hooks"]
        ORDER["Order.jsx"]:::page
        ORDER --> HK_ORD_PARAMS["useParams(): { orderId }"]:::hook
        ORDER --> HK_ORD_NAV["useHistory(): history"]:::hook
        ORDER --> ST_ORD_DATA["useState: order (null)"]:::state
        ORDER --> ST_ORD_LOAD["useState: loading (true)"]:::state
        ORDER --> ST_ORD_COPY["useState: copied (false)"]:::state
        ORDER --> ST_ORD_ERR["useState: error ('')"]:::state
        ORDER --> ST_ORD_NOTICE["useState: notice ('')"]:::state
        ORDER --> EFF_ORD_POLL["useEffect ([orderId, email])\n- Loop Polling 1500ms (tick())\n- getOrder(orderId, email)\n- Parada em status terminais (paid, failed, expired)"]:::hook
    end

    subgraph PAGE_LOOKUP ["Lookup.jsx State & Hooks"]
        LOOKUP["Lookup.jsx"]:::page
        LOOKUP --> HK_LKP_NAV["useHistory(): history"]:::hook
        LOOKUP --> ST_LKP_ID["useState: orderId ('')"]:::state
        LOOKUP --> ST_LKP_EMAIL["useState: email ('')"]:::state
        LOOKUP --> ST_LKP_BANNER["useState: banner ('')"]:::state
        LOOKUP --> ST_LKP_LOAD["useState: loading (false)"]:::state
    end

    subgraph WEB_STORAGE ["Web Storage System"]
        SESS_STORAGE["sessionStorage"]:::storage
        KEY_FMT["Chave: 'order-email:{orderId}'"]:::storage
        SESS_STORAGE --- KEY_FMT
    end

    CHECKOUT -->|Escrita on submit| SESS_STORAGE
    LOOKUP -->|Escrita on submit| SESS_STORAGE
    ORDER -->|Escrita em handleRetry| SESS_STORAGE
    ORDER -->|Leitura na inicialização| SESS_STORAGE
```


# DIAGRAMA 4: SERVIÇOS, UTILITÁRIOS E GRAFO DE DEPENDÊNCIAS

```mermaid
graph LR
    classDef page fill:#082c18,stroke:#aaefbe,stroke-width:1.5px,color:#ffffff;
    classDef comp fill:#0f3d24,stroke:#286a44,stroke-width:1.5px,color:#ffffff;
    classDef service fill:#fff1cf,stroke:#b68328,stroke-width:2px,color:#7a5200;
    classDef util fill:#e6f6ea,stroke:#07522e,stroke-width:1.5px,color:#07522e;

    subgraph MODULE_SERVICES ["services/api.js"]
        S_REQ_HELPER["req(path, options) [interno]"]:::service
        S_NORM_HELPER["normalize(obj) [interno]"]:::service
        S_LIST_PROD["listProducts()"]:::service
        S_GET_PROD_ID["getProductById(id)"]:::service
        S_CREATE_ORD["createOrder({ productId, name, email })"]:::service
        S_GET_ORD["getOrder(id, email)"]:::service
        S_SET_GW["setGatewayStatus(id, status)"]:::service
        S_FIND_ORD["findOrder(id, email)"]:::service
        S_CONST_LIFETIME["PIX_LIFETIME = 15 * 60 * 1000"]:::service
        S_CONST_STATUS["STATUS_TEXT = { pending, paid, failed, expired }"]:::service

        S_LIST_PROD --> S_REQ_HELPER
        S_LIST_PROD --> S_NORM_HELPER
        S_GET_PROD_ID -->|reutiliza| S_LIST_PROD
        S_CREATE_ORD --> S_REQ_HELPER
        S_CREATE_ORD --> S_NORM_HELPER
        S_GET_ORD --> S_REQ_HELPER
        S_GET_ORD --> S_NORM_HELPER
        S_SET_GW --> S_REQ_HELPER
        S_SET_GW --> S_NORM_HELPER
        S_FIND_ORD --> S_REQ_HELPER
        S_FIND_ORD --> S_NORM_HELPER
    end

    subgraph MODULE_UTILS_FMT ["utils/format.js"]
        U_MONEY["money(cents)"]:::util
        U_DATE["formatDateTime(timestamp)"]:::util
        U_COUNT["formatCountdown(order, lifetimeMs)"]:::util
    end

    subgraph MODULE_UTILS_VAL ["utils/validators.js"]
        U_VAL_CUST["validateCustomer(name, email)"]:::util
    end

    subgraph CONSUMERS ["Consumidores (Páginas & Componentes)"]
        P_CATALOG["Catalog.jsx"]:::page
        P_CHECKOUT["Checkout.jsx"]:::page
        C_CHK_FORM["CheckoutForm.jsx"]:::comp
        P_ORDER["Order.jsx"]:::page
        C_BADGE["StatusBadge.jsx"]:::comp
        C_CARD["ProductCard.jsx"]:::comp
        P_LOOKUP["Lookup.jsx"]:::page
    end

    P_CATALOG -->|import| S_LIST_PROD

    P_CHECKOUT -->|import| S_GET_PROD_ID
    P_CHECKOUT -->|import| S_CREATE_ORD
    P_CHECKOUT -->|import| U_MONEY

    C_CHK_FORM -->|import| U_VAL_CUST

    C_CARD -->|import| U_MONEY

    C_BADGE -->|import| S_CONST_STATUS

    P_ORDER -->|import| S_CREATE_ORD
    P_ORDER -->|import| S_GET_ORD
    P_ORDER -->|import| S_SET_GW
    P_ORDER -->|import| S_CONST_LIFETIME
    P_ORDER -->|import| U_MONEY
    P_ORDER -->|import| U_DATE
    P_ORDER -->|import| U_COUNT

    P_LOOKUP -->|import| S_FIND_ORD
```


# DIAGRAMA 5: FLUXO DE DADOS END-TO-END (JORNADA DO USUÁRIO)

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuário
    participant C as Catalog.jsx
    participant PC as ProductCard.jsx
    participant CK as Checkout.jsx
    participant CF as CheckoutForm.jsx
    participant V as validators.js
    participant O as Order.jsx
    participant LK as Lookup.jsx
    participant SS as sessionStorage
    participant API as services/api.js
    participant BE as Backend REST API

    rect rgb(246, 242, 232)
        note over U, BE: FASE 1 — NAVEGAÇÃO E CATÁLOGO
        U->>C: Acessa rota "/"
        C->>API: listProducts()
        API->>BE: GET /api/products
        BE-->>API: 200 OK [ { _id, name, priceCents, ... } ]
        API-->>C: array com id normalizado
        C->>PC: renderiza ProductCard com prop product
        PC->>U: exibe produto + botão "Comprar"
    end

    rect rgb(230, 246, 234)
        note over U, BE: FASE 2 — CHECKOUT E CRIAÇÃO DO PEDIDO
        U->>PC: clica "Comprar"
        PC->>CK: navega para "/checkout/:productId"
        CK->>API: getProductById(productId)
        API->>BE: GET /api/products
        BE-->>API: 200 OK [products]
        API-->>CK: produto selecionado
        CK->>CF: renderiza CheckoutForm onSubmit={handleSubmit}
        U->>CF: preenche nome + e-mail e envia
        CF->>V: validateCustomer(name, email)
        alt dados inválidos
            V-->>CF: { name?, email? }
            CF->>U: erros inline nos campos
        else dados válidos
            CF->>CK: onSubmit({ name, email }, setBanner)
            CK->>API: createOrder({ productId, name, email })
            API->>BE: POST /api/orders
            BE-->>API: 201 { _id, status: 'pending', pixCode, ... }
            API-->>CK: pedido normalizado
            CK->>SS: setItem('order-email:{id}', email)
            CK->>U: history.push('/pedido/{id}')
        end
    end

    rect rgb(253, 246, 226)
        note over U, BE: FASE 3 — ACOMPANHAMENTO COM POLLING
        U->>O: abre "/pedido/:orderId"
        O->>SS: getItem('order-email:{orderId}')
        loop a cada 1500ms enquanto pending
            O->>API: getOrder(orderId, email)
            API->>BE: GET /api/orders/:id?email=:email
            BE-->>API: 200 { status, pixCode, createdAt, ... }
            API-->>O: pedido atualizado
            O->>U: StatusBadge + formatCountdown
        end
    end

    rect rgb(233, 239, 233)
        note over U, BE: FASE 4 — AÇÕES NA PÁGINA DE PEDIDO
        alt copiar código Pix
            U->>O: "Copiar código"
            O->>U: clipboard.writeText(pixCode)
        else atualizar manualmente
            U->>O: "Atualizar status"
            O->>API: getOrder(orderId, email)
            API-->>O: pedido atualizado
        else sandbox
            U->>O: "Aprovar" / "Recusar" / "Expirar"
            O->>API: setGatewayStatus(orderId, status)
            API->>BE: POST /api/orders/:id/sandbox-status
            BE-->>API: 200 { status atualizado }
            API-->>O: interrompe polling se terminal
        else gerar novo Pix
            U->>O: "Gerar novo Pix"
            O->>API: createOrder({ productId, customerName, customerEmail })
            API-->>O: novo pedido
            O->>SS: setItem('order-email:{novoId}', email)
            O->>U: history.push('/pedido/{novoId}')
        end
    end

    rect rgb(240, 240, 240)
        note over U, BE: FASE 5 — CONSULTA DIRETA DE PEDIDO
        U->>LK: "/consultar" + código + e-mail
        LK->>API: findOrder(orderId, email)
        API->>BE: GET /api/orders/:id?email=:email
        alt 404 não encontrado
            BE-->>API: 404
            API-->>LK: null
            LK->>U: banner "Pedido não encontrado"
        else encontrado
            BE-->>API: 200 { order }
            API-->>LK: order
            LK->>SS: setItem('order-email:{id}', email)
            LK->>U: history.push('/pedido/{id}')
        end
    end
```


# DIAGRAMA 6: COMUNICAÇÃO COM API/BACKEND E MÁQUINA DE ESTADOS DO PEDIDO

```mermaid
graph TD
    classDef client fill:#082c18,stroke:#aaefbe,stroke-width:2px,color:#ffffff;
    classDef endpoint fill:#0f3d24,stroke:#b68328,stroke-width:2px,color:#ffffff;
    classDef pending fill:#fff1cf,stroke:#7a5200,stroke-width:2px,color:#7a5200;
    classDef paid fill:#e6f6ea,stroke:#07522e,stroke-width:2px,color:#07522e;
    classDef failed fill:#fde6e2,stroke:#a62119,stroke-width:2px,color:#a62119;
    classDef err fill:#fde6e2,stroke:#a62119,stroke-width:1px,color:#a62119;
    classDef env fill:#fff1cf,stroke:#7a5200,stroke-width:1.5px,color:#7a5200;

    ENV_VAR["import.meta.env.VITE_API_URL\n(frontend/.env)"]:::env

    subgraph CLIENT_HTTP ["Camada HTTP (services/api.js)"]
        REQ["req(path, options)\n- base: VITE_API_URL (sem barra final)\n- header: Content-Type application/json\n- trata res.ok\n- normalize: _id -> id"]:::client
    end

    ENV_VAR -->|base URL de todas as chamadas| REQ

    subgraph BACKEND_ENDPOINTS ["Endpoints REST do Backend"]
        EP_PROD["GET /api/products\n-> [ { _id, name, priceCents, description, cover, type } ]"]:::endpoint
        EP_CR_ORD["POST /api/orders\nbody: { productId, name, email }\n-> 201 { _id, status: pending, pixCode, amountCents, createdAt }"]:::endpoint
        EP_GET_ORD["GET /api/orders/:id?email=:email\n-> 200 { _id, status, pixCode, ... } ou 404"]:::endpoint
        EP_SANDBOX["POST /api/orders/:id/sandbox-status\nbody: { status }\n-> 200 { _id, status: paid | failed | expired }"]:::endpoint
    end

    REQ --> EP_PROD
    REQ --> EP_CR_ORD
    REQ --> EP_GET_ORD
    REQ --> EP_SANDBOX

    subgraph ERROR_HANDLING ["Tratamento de Erros HTTP"]
        E_404["404 Not Found\n-> getOrder / findOrder devolvem null"]:::err
        E_400["400 Bad Request\n-> throw Error com err.fields"]:::err
        E_500["500 Server Error\n-> throw Error('Erro na requisição')"]:::err
    end

    EP_GET_ORD -.->|pedido inexistente| E_404
    EP_CR_ORD -.->|campos inválidos / erro| E_400
    EP_PROD -.->|falha do servidor| E_500

    subgraph ORDER_STATE_MACHINE ["Máquina de Estados do Pedido (Order.jsx)"]
        ST_PENDING["status: pending\n'Aguardando pagamento'\n- exibe pixCode (Copia e Cola)\n- countdown formatCountdown (15 min)\n- polling ativo 1500ms"]:::pending
        ST_PAID["status: paid\n'Pagamento confirmado'\n- exibe Acesso liberado\n- link de download\n- polling interrompido"]:::paid
        ST_FAILED["status: failed\n'Pagamento recusado'\n- botão 'Gerar novo Pix'\n- polling interrompido"]:::failed
        ST_EXPIRED["status: expired\n'Pix expirado. Gere um novo'\n- botão 'Gerar novo Pix'\n- polling interrompido"]:::failed

        ST_PENDING -->|sandbox 'paid'| ST_PAID
        ST_PENDING -->|sandbox 'failed'| ST_FAILED
        ST_PENDING -->|sandbox 'expired'| ST_EXPIRED
    end

    EP_CR_ORD -->|cria pedido| ST_PENDING
    EP_SANDBOX -->|altera status| ORDER_STATE_MACHINE
    EP_GET_ORD -->|lê status atual| ORDER_STATE_MACHINE
```
