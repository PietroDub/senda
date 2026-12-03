# senda

Aplicação de agenda de sessões em TypeScript, com autenticação profissional, cadastro protegido de pacientes e organização da agenda. A API REST é organizada por domínio em controllers, serviços e módulos NestJS.

## Stack

- NestJS 12 e TypeScript na API.
- Next.js 16 App Router na aplicação web.
- MongoDB 8 em replica set local.
- Prisma ORM 6.19.3: a documentação oficial consultada indica esta linha como a compatível com MongoDB; Prisma 7 ainda não possui esse conector.
- Node.js 24.15 LTS ou superior na linha 24.

## Rodar com Docker Compose

1. Copie `.env.example` para `.env`.
2. Gere uma chave de criptografia de 32 bytes com `node -p "require('crypto').randomBytes(32).toString('hex')"` e coloque o resultado em `PATIENT_DATA_KEY`.
3. Troque `JWT_SECRET`, `MONGODB_ROOT_PASSWORD` e `MONGODB_APP_PASSWORD` por valores locais seus.
4. Inicie a aplicação:

```sh
docker compose up --build
```

O Mongo local é configurado como replica set e recebe o usuário de aplicação `senda`, com senha definida por `MONGODB_APP_PASSWORD`. O serviço de inicialização publica o schema antes de subir a API. Abra `http://localhost:3000` e use **Primeiro acesso? Criar conta** para cadastrar a conta profissional inicial. O registro só é permitido uma vez.

Para usar uma conta fictícia criada pelo seed em vez do cadastro pela tela:

```sh
docker compose run --rm api-init ./node_modules/.bin/tsx prisma/seed.ts
```

O e-mail e senha do seed vêm de `SEED_ADMIN_EMAIL` e `SEED_ADMIN_PASSWORD` no `.env`. A senha do usuário de banco MongoDB é definida por `MONGODB_APP_PASSWORD`.

Parar preservando dados: `docker compose down`. Para apagar o banco local: `docker compose down -v`.

## Rodar sem Docker

Instale Node.js 24.15 ou superior na linha 24, inicie uma instância MongoDB com replica set e crie um usuário de aplicação `senda`. Copie `apps/api/.env.example` para `apps/api/.env`, gere `PATIENT_DATA_KEY` como descrito na etapa Docker e configure `DATABASE_URL`, `JWT_SECRET` e a senha inicial. Então execute na pasta raiz:

```sh
npm run install:all
npm run db:generate
npm run db:push
npm run dev
```

Após subir, crie a primeira conta pela tela. Se preferir uma conta fictícia pré-criada, rode `npm run db:seed` antes e entre com os valores de `SEED_ADMIN_EMAIL` e `SEED_ADMIN_PASSWORD` do arquivo `apps/api/.env`.

Aplicação web: `http://localhost:3000`; API: `http://localhost:3333/api/v1`.

## Segunda implementação

- Cadastro, consulta, edição e exclusão de pacientes, com e-mail obrigatório para os lembretes da próxima etapa.
- Cadastro, consulta, edição, alteração de status e exclusão de sessões.
- Cada registro pertence à conta autenticada; a API valida essa propriedade em todas as operações.
- Nome, e-mail e telefone são armazenados cifrados com AES-256-GCM. `PATIENT_DATA_KEY` precisa continuar o mesmo para ler os dados existentes; a rotação da chave exigirá uma migração própria.
- Sessões usam os estados `SCHEDULED`, `CONFIRMED`, `CANCELLED` e `RESCHEDULE_REQUESTED`.

O frontend centraliza os tipos e as chamadas à API em `apps/web/lib/api.ts`; um único encaminhador Next em `apps/web/app/api/[...path]/route.ts` protege o token de sessão HttpOnly e repassa as requisições. No NestJS, autenticação, pacientes e sessões continuam separados em seus próprios controllers, serviços e módulos.

## Fluxo de autenticação

A API emite JWT após validar a credencial com bcryptjs. O frontend recebe o token no seu endpoint interno e o grava em cookie `HttpOnly`, `SameSite=Lax` e `Secure` em produção; o token não fica disponível ao JavaScript do navegador. O proxy do Next direciona visitantes sem cookie para o login, e a página protegida valida o token novamente na API. A rota de sessão na API valida o JWT por middleware NestJS; a checagem de interface não substitui a proteção no backend.

## Rotas

- `GET /api/v1/health`: verificação do serviço e conexão com MongoDB.
- `POST /api/v1/auth/login`: recebe `{ "email": "...", "password": "..." }`.
- `POST /api/v1/auth/register`: cria a primeira conta profissional; recebe `{ "name": "...", "email": "...", "password": "..." }` e exige senha com ao menos 12 caracteres. Para compatibilidade com bcrypt, o limite é 72 bytes.
- `GET /api/v1/auth/session`: rota protegida; requer `Authorization: Bearer <token>`.
- `GET/POST /api/v1/patients`: listar e cadastrar pacientes.
- `GET/PATCH/DELETE /api/v1/patients/:id`: consultar, editar ou excluir um paciente.
- `GET/POST /api/v1/sessions`: listar e agendar sessões.
- `GET/PATCH/DELETE /api/v1/sessions/:id`: consultar, ajustar ou excluir uma sessão.

Use dados fictícios nesta etapa local. Antes de qualquer uso com dados reais, faça uma revisão de segurança e privacidade e defina uma estratégia de backup e rotação da chave de criptografia.
