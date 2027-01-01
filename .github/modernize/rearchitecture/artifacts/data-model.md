# Modelo de dados existente

## Escopo e evidência

O frontend e o backend executáveis não contêm entidades ORM nem acesso a banco. O arquivo local `_PostgreSQL/myfirstlibrary.sql` contém um esquema inicial e, a partir da linha 40, uma proposta alternativa comentada como algo a avaliar posteriormente. O arquivo está em diretório ignorado pelo Git e não é referenciado pelo backend. Assim, o inventário abaixo descreve o SQL presente, não um esquema confirmado como implantado.

## Esquema inicial no SQL

### `users`

- `id_user SERIAL`, chave primária e única, não nula.
- `user_name VARCHAR(100) NOT NULL`.
- `user_email VARCHAR(255) UNIQUE NOT NULL`.
- `status VARCHAR(55)`, anulável.

### `user_creation_data`

- `user_data_id SERIAL`, chave primária e única, não nula.
- `last_login_at`, `update_at`, `create_at`, `deleted_at`: `TIMESTAMP`, anuláveis.
- `user_id INT UNIQUE NOT NULL`, FK para `users(id_user)`, `ON DELETE CASCADE`.
- Relação: no máximo um registro de metadados para cada usuário.

### `my_library`

- `id_book SERIAL`, chave primária e única, não nula.
- `book_desc VARCHAR(500)`, `book_cover BYTEA`, `book_title VARCHAR(150)`, todos anuláveis.
- `user_id INT NOT NULL`, FK para `users(id_user)`, `ON DELETE CASCADE`.
- Relação: um usuário pode possuir vários livros.

### `book_library_data`

- `book_data_id SERIAL`, chave primária e única, não nula.
- `reading VARCHAR(75)`, `create_at TIMESTAMP`, `deleted_at TIMESTAMP`, anuláveis.
- `book_id INT NOT NULL`, FK para `my_library(id_book)`, `ON DELETE CASCADE`.
- Relação: um livro pode possuir vários registros de dados de leitura.

## Alternativa posterior anotada no mesmo arquivo

O bloco iniciado por `CREATE TYPE` propõe `user_status` (`active`, `inactive`, `banned`) e `reading_status` (`want_to_read`, `reading`, `finished`, `abandoned`), além de novas definições de `users` e `books`. Essa versão muda nomes e combina dados de perfil/leitura nas tabelas principais. É uma proposta textual posterior, não uma migração aplicada; o mesmo script contém nomes de tabela duplicados se ambos os blocos forem executados juntos.

## Entidades-chave

1. **User** — conta com nome, email e status.
2. **UserCreationData** — timestamps de criação/atualização, último login e exclusão lógica.
3. **MyLibrary book** — livro associado ao usuário, com título, descrição e capa binária.
4. **BookLibraryData** — status/timestamps relacionados à leitura do livro.

## Transações

Nenhum limite transacional está definido no SQL ou no código backend executável analisado.

