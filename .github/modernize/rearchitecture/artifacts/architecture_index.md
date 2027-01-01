# Índice da arquitetura — implementação

## Contexto

Esta análise identificou sete unidades externamente acionáveis no servidor frontend. O pacote backend e a persistência ainda não têm implementação executável observável. Não foi solicitado rewrite/migração, portanto não há `migration_boundary.yaml`; não foram definidos cortes de migração, portanto `seams.yaml` foi omitido.

**This index is not the full contract. Do not implement from this file alone; follow the artifact paths below.**

## Artefatos globais

- `unit_graph.yaml` — todos os workers: gatilhos, fontes, dependências e whitelist de módulos compartilhados. Para cada unidade, use o nome exato e seus `shared_refs`.
- `wire_contracts.yaml` — workers de API/integrations: contratos HTTP, payloads, erros e consultas externas. Filtre por `unit` igual à unidade atribuída; inclua `global` para NewsAPI.
- `shared_modules.yaml` — workers que usam código comum. Filtre `used_by_units`; use somente os campos listados em `shared_refs[].used_fields`.
- `cross_unit_state.yaml` — workers que leem/escrevem contexto implícito. `flows` está vazio; não foi encontrado fluxo de sessão/cookie/static entre unidades.
- `project-structure.md`, `tech-stack.md` e `data-model.md` — contexto geral, stack e SQL local, incluindo as limitações de código não executável.

Não há artefato `seams.yaml`: nenhuma fronteira de migração foi declarada nem necessária nesta análise-only. `migration_boundary.yaml` também foi omitido por não haver pedido de rewrite.

## Implementation Guide

### Global artifacts

- `unit_graph.yaml`
  - Quem lê: todos.
  - Uso: gatilhos, arquivos de evidência, dependências e whitelists.
  - Como filtrar: encontre o nome da unidade; lembre-se de que os endpoints de notícias usam módulos compartilhados, e que `source_anchors` não são escopo de rewrite.
- `wire_contracts.yaml`
  - Quem lê: unidades que expõem ou consomem HTTP.
  - Uso: formas de request/response, erros, autenticação e dependências externas.
  - Como filtrar: linhas da unidade atribuída mais as linhas `unit: global`; a linha do backend `/health` documenta somente o contrato assumido pelo cliente, pois não há handler backend.
- `shared_modules.yaml`
  - Quem lê: unidades cujos `shared_refs` apontam para esses módulos.
  - Uso: roteador/controlador/serviço compartilhados e nomes de campos/métodos permitidos.
  - Como filtrar: `used_by_units` contém o nome da unidade; validar `used_fields` contra `fields`.
- `cross_unit_state.yaml`
  - Quem lê: todos os workers de unidade.
  - Uso: fluxos implícitos de estado e necessidade de confirmação em runtime.
  - Como filtrar: `writer.unit`/`reader.unit`; atualmente não há fluxos registrados.

### Unidade: `home-page`

- Gatilho externo: `GET /`.
- Ler:
  - `units/home-page/behavior.yaml` — renderização observável.
  - `units/home-page/bindings.yaml` — rota e configuração de porta/views.
  - `units/home-page/unit_decomposition.yaml` — apenas candidatos de divisão (`commit: false`).
- Filtrar `wire_contracts.yaml` por `unit: home-page`; `shared_modules.yaml` por `used_by_units`.
- Antes de DONE: reportar caminhos lidos, comportamento preservado, contratos pendentes e evidência de build/test/runtime aplicável.

### Unidade: `backend-health`

- Gatilho externo: `GET /api/backend-health`.
- Ler:
  - `units/backend-health/behavior.yaml` — proxy, timeout e comportamento de falha.
  - `units/backend-health/bindings.yaml` — rota e configuração do backend/Render.
  - `units/backend-health/unit_decomposition.yaml` — apenas candidatos (`commit: false`).
- Filtrar contratos por `unit: backend-health`; ler também `global` quando necessário; shared modules por `used_by_units`.
- Antes de DONE: reportar artefatos lidos, comportamento preservado, incerteza do handler downstream `/health` e evidência de validação.

### Unidade: `news-headlines`

- Gatilho externo: `GET /api/news`.
- Ler `units/news-headlines/behavior.yaml`, `bindings.yaml` e `unit_decomposition.yaml`; a última é advisory (`commit: false`).
- Filtrar `wire_contracts.yaml` por `unit: news-headlines` e `global`; `shared_modules.yaml` por `used_by_units`.
- Antes de DONE: reportar caminhos lidos, limite de oito artigos, erro/API-key e evidência de validação.

### Unidade: `news-popular`

- Gatilho externo: `GET /api/news/popular`.
- Ler `units/news-popular/behavior.yaml`, `bindings.yaml` e `unit_decomposition.yaml`; a última é advisory (`commit: false`).
- Filtrar contratos por `unit: news-popular` e `global`; shared modules por `used_by_units`.
- Antes de DONE: reportar caminhos lidos, limite de três artigos, consulta upstream e evidência de validação.

### Unidade: `news-most-viewed`

- Gatilho externo: `GET /api/news/most-viewed`.
- Ler `units/news-most-viewed/behavior.yaml`, `bindings.yaml` e `unit_decomposition.yaml`; a última é advisory (`commit: false`).
- Filtrar contratos por `unit: news-most-viewed` e `global`; shared modules por `used_by_units`.
- Antes de DONE: reportar caminhos lidos, janela de data/limite de três artigos e evidência de validação.

### Unidade: `news-top-story`

- Gatilho externo: `GET /api/news/top-story`.
- Ler `units/news-top-story/behavior.yaml`, `bindings.yaml` e `unit_decomposition.yaml`; a última é advisory (`commit: false`).
- Filtrar contratos por `unit: news-top-story` e `global`; shared modules por `used_by_units`.
- Antes de DONE: reportar caminhos lidos, janela de sete dias/limite de um artigo e evidência de validação.

### Unidade: `news-category`

- Gatilho externo: `GET /api/news/category?category={category}`.
- Ler `units/news-category/behavior.yaml`, `bindings.yaml` e `unit_decomposition.yaml`; a última é advisory (`commit: false`).
- Filtrar contratos por `unit: news-category` e `global`; shared modules por `used_by_units`.
- Antes de DONE: reportar caminhos lidos, categorias válidas, default `business`, erro 400 e evidência de validação.

## Evidência exigida no fechamento

O worker deve informar `artifacts_read`, comportamentos `must_preserve` implementados, contratos não resolvidos/adiados e evidências concretas de teste/build/runtime. Os manifests declaram scripts de teste placeholders; não trate isso como testes executados ou existentes.
