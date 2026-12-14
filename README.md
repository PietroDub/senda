# Clínica Bornello

Aplicação web com API REST para cadastro de pacientes, agendamento de consultas e envio de lembretes à Clínica Bornello, que atende odontologia e psicologia. A identidade da interface e dos e-mails segue a clínica; os identificadores internos do banco mantêm o namespace já usado pelo projeto.

Os documentos anexados citam Laravel e MySQL. Este repositório mantém NestJS, Next.js, TypeScript e MongoDB conforme a stack definida anteriormente.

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

O Mongo local é configurado como replica set e recebe o usuário de aplicação `senda`, com senha definida por `MONGODB_APP_PASSWORD`. O serviço de inicialização publica o schema antes de subir a API. Abra `http://localhost:3000` e use **Primeiro acesso? Criar conta** para cadastrar a primeira conta profissional da clínica. O registro só é permitido uma vez nesta versão.

Para usar uma conta fictícia criada pelo seed em vez do cadastro pela tela:

```sh
docker compose run --rm api-init ./node_modules/.bin/tsx prisma/seed.ts
```

O e-mail e senha do seed vêm de `SEED_ADMIN_EMAIL` e `SEED_ADMIN_PASSWORD` no `.env`. A senha do usuário de banco MongoDB é definida por `MONGODB_APP_PASSWORD`.

Parar preservando dados: `docker compose down`. Para apagar o banco local: `docker compose down -v`.

O Mailpit recebe os e-mails de desenvolvimento. Consulte a caixa de entrada em `http://localhost:8025`; a porta SMTP local é `1025`.

## Rodar localmente pelo npm (sem Docker)

Instale Node.js 24.15 ou superior na linha 24, MongoDB Community Server e `mongosh`. O projeto inicia uma instância MongoDB isolada na porta `27019`, sem alterar a instância que você já usa na porta padrão. A instância local usa o diretório `.local/mongodb` dentro do projeto e configura o replica set necessário ao Prisma. O script encontra o MongoDB instalado no caminho padrão do Windows; se estiver em outro local, defina `MONGOD_PATH`.

```sh
npm run dev:database
npm run db:generate
npm run db:push
npm run db:backfill-reminders
npm run dev
```

O comando `dev:database` inicia somente o MongoDB local; API e frontend rodam pelo npm. Os e-mails de demonstração são impressos no terminal da API quando `SMTP_HOST=console`, então você pode abrir os links de resposta por ali sem Mailpit. Após subir, crie a primeira conta pela tela. Se preferir uma conta fictícia pré-criada, rode `npm run db:seed` antes e entre com os valores de `SEED_ADMIN_EMAIL` e `SEED_ADMIN_PASSWORD` do arquivo `apps/api/.env`.

Para usar a instância MongoDB existente, altere `DATABASE_URL` em `apps/api/.env` e confirme que ela está configurada como replica set; o Prisma ORM 6 exige essa configuração para o conector MongoDB. A configuração padrão do projeto não acessa nem altera essa instância.

## Rodar com Docker Compose (opcional)

Docker Compose continua disponível como alternativa. Copie `.env.example` para `.env`, configure os segredos locais e execute `docker compose up --build`. Esse caminho executa a API, o frontend, MongoDB e Mailpit em containers.

Aplicação web: `http://localhost:3000`; API: `http://localhost:3333/api/v1`.

## Cadastro e agenda

- Cadastro, consulta, edição e exclusão de pacientes, com e-mail obrigatório para os lembretes.
- Cadastro, consulta, edição, alteração de status e exclusão de consultas. O modelo e os endpoints internos ainda usam o nome `Session`/`sessions`.
- Cada registro pertence à conta autenticada; a API valida essa propriedade em todas as operações.
- Nome, e-mail e telefone são armazenados cifrados com AES-256-GCM. `PATIENT_DATA_KEY` precisa continuar o mesmo para ler os dados existentes; a rotação da chave exigirá uma migração própria.
- Sessões usam os estados `SCHEDULED`, `CONFIRMED`, `CANCELLED` e `RESCHEDULE_REQUESTED`.

O frontend centraliza os tipos e as chamadas à API em `apps/web/lib/api.ts`; um único encaminhador Next em `apps/web/app/api/[...path]/route.ts` protege o token de sessão HttpOnly e repassa as requisições. No NestJS, autenticação, pacientes e sessões continuam separados em seus próprios controllers, serviços e módulos.

## Fluxo de autenticação

A API emite JWT após validar a credencial com bcryptjs. O frontend recebe o token no seu endpoint interno e o grava em cookie `HttpOnly`, `SameSite=Lax` e `Secure` em produção; o token não fica disponível ao JavaScript do navegador. O proxy do Next direciona visitantes sem cookie para o login, e a página protegida valida o token novamente na API. A rota de sessão na API valida o JWT por middleware NestJS; a checagem de interface não substitui a proteção no backend.

## Lembretes e respostas

- Um agendador verifica a cada minuto as consultas elegíveis e envia o lembrete 24 horas antes. Se o envio falhar, a consulta continua pendente para nova tentativa.
- O e-mail inclui links separados para confirmar, cancelar ou pedir remarcação. Cada link contém um token aleatório de uso único; o banco guarda somente o hash, os demais links são revogados após uma resposta e o token expira no horário da consulta.
- A página do link mostra a ação antes de pedir confirmação. A API limita a 20 consultas/respostas por minuto por endereço IP e avisa a profissional por e-mail após registrar a escolha.
- Os e-mails de desenvolvimento são capturados pelo Mailpit. No Compose, abra `http://localhost:8025`. Para SMTP externo, configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` e `APP_PUBLIC_URL`.
- O Compose executa a atualização do schema e preenche o horário de lembrete dos registros de consultas que já existiam.

## Adequações funcionais pendentes

As documentações atualizadas descrevem a Clínica Bornello e as áreas de odontologia e psicologia. A identidade visual e os textos já refletem essa mudança, mas os seguintes pontos ainda exigem implementação para cobrir a operação descrita:

- **Mais de uma conta profissional:** atualmente só é possível criar a primeira conta; as consultas e pacientes pertencem a esse único usuário.
- **Especialidade e responsável pela consulta:** o cadastro ainda não distingue odontologia de psicologia nem associa cada consulta a um profissional. O modelo precisa incluir esses campos e permitir filtrar a agenda.
- **Prazo do lembrete:** o código atual fixa o envio em 24 horas antes. A documentação nova diz apenas “algumas horas”; é necessário definir o intervalo desejado ou torná-lo configurável.
- **Testes e evidências:** o relatório atualizado registra testes realizados, mas o repositório ainda não contém uma suíte de testes automatizados nem evidências desses testes.

Esses itens não foram adicionados nesta alteração, que se limitou à identidade e à linguagem visual. Os identificadores técnicos `senda` do banco, dos pacotes e do cookie de sessão foram preservados para não trocar a base de dados nem invalidar uma configuração local existente.

## Rotas

- `GET /api/v1/health`: verificação do serviço e conexão com MongoDB.
- `POST /api/v1/auth/login`: recebe `{ "email": "...", "password": "..." }`.
- `POST /api/v1/auth/register`: cria a primeira conta profissional; recebe `{ "name": "...", "email": "...", "password": "..." }` e exige senha com ao menos 12 caracteres. Para compatibilidade com bcrypt, o limite é 72 bytes.
- `GET /api/v1/auth/session`: rota protegida; requer `Authorization: Bearer <token>`.
- `GET/POST /api/v1/patients`: listar e cadastrar pacientes.
- `GET/PATCH/DELETE /api/v1/patients/:id`: consultar, editar ou excluir um paciente.
- `GET/POST /api/v1/sessions`: listar e agendar consultas (o endpoint interno ainda se chama `sessions`).
- `GET/PATCH/DELETE /api/v1/sessions/:id`: consultar, ajustar ou excluir uma consulta.
- `GET/POST /api/v1/session-actions/:token`: visualizar a ação associada ao link e consumi-lo após confirmação do paciente. As rotas públicas têm limite de tentativas.

Use dados fictícios nesta etapa local. Antes de qualquer uso com dados reais, faça uma revisão de segurança e privacidade e defina uma estratégia de backup e rotação da chave de criptografia.
