# Stack tecnológica observada

## Linguagens e runtime

- JavaScript CommonJS em Node.js, sem TypeScript.
- Runtime Node não está fixado por `engines`, `.nvmrc` ou configuração equivalente. O ambiente desta análise reportou Node `v26.8.1`; isso é uma observação do ambiente, não um requisito do projeto.
- npm workspaces na raiz. Lockfiles em formato npm `lockfileVersion: 3`.

## Frameworks e dependências diretas

Versões abaixo são as resolvidas pelos lockfiles locais; os manifests especificam os intervalos entre parênteses.

### `frontend`

| Dependência | Manifesto | Lock |
|---|---:|---:|
| axios | `^1.20.0` | 1.20.0 |
| bcrypt | `^6.0.0` | 6.0.0 |
| bootstrap | `^5.3.8` | 5.3.8 |
| dotenv | `^18.0.10` | 18.0.10 |
| ejs | `^7.0.2` | 7.0.2 |
| express | `^5.3.0` | 5.3.0 |
| express-validator | `^7.3.2` | 7.3.2 |
| nodemon (desenvolvimento) | `^3.1.9` | 3.1.14 |

Express fornece servidor e rotas; EJS renderiza HTML; Axios consulta serviços HTTP; Bootstrap fornece CSS; dotenv carrega configuração local.

### `backend`

| Dependência | Manifesto | Lock |
|---|---:|---:|
| axios | `^1.20.0` | 1.20.0 |
| bcrypt | `^6.0.0` | 6.0.0 |
| cors | `^2.8.6` | 2.8.6 |
| dotenv | `^18.0.9` | 18.0.9 |
| express | `^5.3.0` | 5.3.0 |
| express-validator | `^7.3.2` | 7.3.2 |
| helmet | `^8.3.0` | 8.3.0 |
| pg | `^8.23.1` | 8.23.1 |
| nodemon (desenvolvimento) | `^3.1.9` | 3.1.14 |

As dependências de PostgreSQL, segurança, validação e autenticação estão declaradas, mas os arquivos backend estão vazios; seu uso efetivo não foi observado.

### Raiz

O manifesto raiz declara os workspaces `backend` e `frontend` e scripts para iniciar cada um. Não declara dependências diretas. Os manifests e lockfiles estavam disponíveis no checkout, mas são ignorados por Git pela regra `package*`.

## Execução e configuração

- Frontend: `npm start` executa `node app.js`; porta `PORT`, padrão `3000`.
- Backend: manifesto declara `node server.js`; o arquivo está vazio e não configura listener.
- `BACKEND_URL` escolhe o destino do frontend (padrão `http://localhost:5000`); em Render também considera `RENDER`, `RENDER_SERVICE_ID` e `RENDER_BACKEND_URL`.
- `NEWS_API_KEY` é requerida no momento da chamada para a NewsAPI.
- Backend declara `pg`, porém não há conexão efetiva de banco implementada em `backend/src/config/database.js`, que está vazio.

## Integrações e APIs

- NewsAPI v2 (`/top-headlines` e `/everything`) chamada via Axios, com timeouts de 10 segundos.
- Endpoint de saúde downstream `/health` chamado via Axios, com timeout de 5 segundos.
- PostgreSQL é indicado por dependência e SQL local; não há ORM nem código de persistência ativo.

## APIs obsoletas e versões de runtime

Não foi identificado uso de API explicitamente deprecated/end-of-life nas fontes executáveis. Os manifests não definem faixa de Node/npm, requisito de compilador ou alvo de linguagem. Esta análise registra apenas dependências e versões disponíveis nos lockfiles, sem avaliar CVEs.

