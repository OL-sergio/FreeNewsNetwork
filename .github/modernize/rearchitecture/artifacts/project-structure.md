# Estrutura do projeto

## Classificação

Workspace npm com dois pacotes, de natureza full-stack pretendida: `frontend` é um servidor web Express renderizado no servidor e `backend` é um pacote separado planejado como API. No estado atual observado, somente o frontend contém implementação executável; os sete arquivos JavaScript do backend estão vazios.

## Módulos de topo

| Módulo | Responsabilidade observada |
|---|---|
| `frontend/` | Aplicação Express, páginas EJS, APIs de notícias e acesso ao serviço backend configurado. |
| `backend/` | Pacote Node/Express declarado, com configuração, rotas, controladores e modelo ainda vazios. |
| `_PostgreSQL/` | Script SQL local de desenho do esquema; não há código backend que o execute. |
| `_Documentation/` | Diagramas de versões do projeto. |
| `_Postman/` | Diretório para artefatos Postman; seu conteúdo não foi usado para inferir comportamento executável. |

O `package.json` da raiz declara `backend` e `frontend` como npm workspaces. Os pacotes têm manifests e lockfiles separados, mas o `.gitignore` exclui `package*`; esses arquivos estavam presentes localmente, porém não rastreados pelo Git.

## Camadas e contagem de arquivos

Contagem dos arquivos rastreados e presentes no checkout, excluindo dependências instaladas. Dois arquivos frontend rastreados estão ausentes por alterações locais preexistentes; contagens abaixo refletem os arquivos presentes.

| Pacote/camada | Arquivos | Observação |
|---|---:|---|
| Frontend — inicialização | 1 | `app.js` |
| Frontend — rotas | 1 | Sete rotas GET no mesmo router |
| Frontend — controladores | 3 | Home, saúde do backend e notícias |
| Frontend — serviços | 2 | Proxy de saúde e cliente NewsAPI |
| Frontend — modelo | 1 | Resposta de saúde do backend |
| Frontend — configuração | 1 | Resolução da URL do backend |
| Frontend — componentes | 1 | Arquivo vazio |
| Frontend — views EJS | 6 | Home, login e quatro parciais |
| Frontend — assets públicos | 6 | CSS, JavaScript e SVG |
| Backend — inicialização | 1 | `server.js`, vazio |
| Backend — config/controllers/db/middleware/model/routes | 6 | Um arquivo em cada camada; todos vazios |
| Total de arquivos rastreados presentes | 30 | Inclui README vazio; exclui arquivos removidos localmente |

## Arquitetura em camadas

No frontend, `app.js` configura Express, EJS, parsing JSON/form, assets estáticos e o router. `src/routes/index.js` mapeia a home e seis endpoints HTTP para controladores. Os controladores formatam respostas e erros; `newsService.js` chama a NewsAPI externa por Axios. `backendHealthController.js` consulta o backend por `backendService.js`. A view `index.ejs` fornece a estrutura inicial e `public/js/dom-index.js` busca e renderiza notícias no navegador.

O backend não apresenta camadas funcionais ainda: seus arquivos sob `src/config`, `controllers`, `db`, `middleware`, `model` e `routes`, além de `server.js`, têm zero bytes. Portanto, rotas `/health` ou persistência PostgreSQL não podem ser confirmadas no código executável.

## Entradas e navegação

- Frontend: `frontend/app.js`; executa `app.listen` quando invocado diretamente, usando `PORT` ou `3000`.
- Router: `frontend/src/routes/index.js`; `GET /`, `GET /api/backend-health`, `GET /api/news`, `GET /api/news/popular`, `GET /api/news/most-viewed`, `GET /api/news/top-story` e `GET /api/news/category`.
- Página principal: `GET /` renderiza `views/index.ejs`; o JavaScript da página chama os endpoints de notícias para carregar manchetes, categoria, destaque e populares.
- Backend: `backend/server.js` é o `main` declarado no manifesto, mas está vazio; não há entrypoint funcional confirmado.
- Autenticação: há uma view de login, mas não há rota que a renderize no router presente. Os arquivos frontend de autenticação removidos no checkout não foram usados na análise.

## Áreas funcionais

1. **Exibição de notícias** — home, notícias por categoria, manchetes, populares, mais vistas e destaque semanal, alimentadas pela NewsAPI.
2. **Conectividade/saúde do backend** — endpoint frontend que consulta `GET /health` na URL configurada e devolve o corpo/status recebido ou um erro de indisponibilidade.
3. **Autenticação e biblioteca pessoal de livros (planejadas)** — existem view SQL/EJS, mas não há fluxo de autenticação, CRUD ou persistência conectado no código executável analisado.

## Configuração e documentação relevantes

- `package.json` raiz: scripts de workspace e declaração dos pacotes.
- `backend/package.json`, `frontend/package.json` e respectivos lockfiles: dependências e comandos `start`; estão excluídos do controle de versão pela regra `package*`.
- `frontend/src/config/environment.js`: seleção de `BACKEND_URL` e valores específicos do Render.
- `frontend/app.js`: configuração Express, diretório de views e porta.
- `_PostgreSQL/myfirstlibrary.sql`: desenho local de tabelas atual e uma proposta alternativa comentada; não consumido pelo backend vazio.
- `frontend/.env`: arquivo local presente; seu conteúdo não foi lido.
- `.gitignore`: exclui manifests `package*`, diretórios `.github` e diretórios iniciados por `_`, incluindo artefatos e documentação locais.
- Workflows `.gitHub/workflows/build.yml` em diretórios raiz/backend/frontend declaram análise SonarQube Cloud, não um build/teste de aplicação.

