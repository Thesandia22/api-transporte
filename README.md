# API Transporte

API REST de transporte por aplicativo (estilo Uber) em **Node.js + Express + PostgreSQL**.

Permite cadastrar motoristas e passageiros, solicitar viagens, calcular a tarifa no servidor e acompanhar todo o ciclo de vida da viagem: solicitação → aceite → início → conclusão (ou cancelamento).

> Projeto de portfólio de **Miguel Alejandro Mendez Arroyo (ALEJOSAN)** — Desenvolvedor Full Stack Júnior.
> Inspirado no trabalho freelance remoto realizado na Colômbia (fev–dez/2024), com plataformas de transporte tipo Uber.

## O que a API faz

- **Motoristas:** CRUD completo, com status (`available`, `busy`, `offline`) e filtro por status.
- **Passageiros:** CRUD completo.
- **Viagens:** criação com cálculo automático da tarifa, aceite por um motorista disponível, início, conclusão e cancelamento — tudo em transação no banco, para não deixar a viagem e o motorista em estados inconsistentes.
- **Tarifa:** `R$ 5,00 base + R$ 2,50/km`, com tarifa mínima de `R$ 8,00` (ver `src/utils/fare.js`).
- **Validação:** Zod em todos os corpos de requisição; erros retornam `400` com detalhes por campo.
- **Health check:** `GET /health` verifica a API e a conexão com o banco.

## Stack

- Node.js 18+ (ES Modules)
- Express 4
- PostgreSQL 16 (`pg`)
- Zod (validação)
- dotenv, cors
- nodemon (dev)
- Docker Compose (banco local)

## Como rodar localmente

### 1. Pré-requisitos

- Node.js 18+ e npm
- Docker e Docker Compose (recomendado para o banco) **ou** um PostgreSQL local

### 2. Subir o banco

```bash
docker compose up -d
```

Isso sobe o PostgreSQL na porta `5432` e aplica `sql/schema.sql` na primeira inicialização (tabelas + dados de exemplo).

Sem Docker, crie o banco manualmente e rode o schema:

```bash
createdb api_transporte
psql "postgres://postgres:postgres@localhost:5432/api_transporte" -f sql/schema.sql
```

### 3. Configurar variáveis de ambiente

```bash
cp .env.example .env
```

O padrão já funciona com o Docker Compose:

```env
PORT=3000
DATABASE_URL=postgres://postgres:postgres@localhost:5432/api_transporte
```

### 4. Instalar e rodar

```bash
npm install
npm run dev
```

A API estará em `http://localhost:3000`.

Verifique com:

```bash
curl http://localhost:3000/health
# {"status":"ok","db":"up"}
```

### 5. Testes

```bash
npm test
```

Testes unitários do cálculo da tarifa (`node:test`, sem dependências extras).

## Endpoints

Base: `http://localhost:3000`

| Método | Endpoint | Descrição |
| ------ | -------- | --------- |
| GET | `/health` | Status da API e do banco |
| GET | `/api/drivers` | Lista motoristas (`?status=available`) |
| POST | `/api/drivers` | Cria motorista |
| GET | `/api/drivers/:id` | Busca motorista |
| PATCH | `/api/drivers/:id` | Atualiza motorista |
| DELETE | `/api/drivers/:id` | Remove motorista |
| GET | `/api/riders` | Lista passageiros |
| POST | `/api/riders` | Cria passageiro |
| GET | `/api/riders/:id` | Busca passageiro |
| PATCH | `/api/riders/:id` | Atualiza passageiro |
| DELETE | `/api/riders/:id` | Remove passageiro |
| GET | `/api/trips` | Lista viagens (`?status=&rider_id=&driver_id=`) |
| POST | `/api/trips` | Solicita viagem (tarifa calculada) |
| GET | `/api/trips/:id` | Busca viagem |
| POST | `/api/trips/:id/accept` | Motorista aceita a viagem |
| POST | `/api/trips/:id/start` | Inicia a viagem |
| POST | `/api/trips/:id/finish` | Conclui a viagem |
| POST | `/api/trips/:id/cancel` | Cancela a viagem |

### Exemplos (curl)

Criar passageiro:

```bash
curl -X POST http://localhost:3000/api/riders \
  -H 'Content-Type: application/json' \
  -d '{"name":"Miguel Mendez","email":"miguel@exemplo.com","phone":"(48) 99137-4429"}'
```

Solicitar viagem (12,5 km → R$ 5 + 2,5 × 12,5 = R$ 36,25):

```bash
curl -X POST http://localhost:3000/api/trips \
  -H 'Content-Type: application/json' \
  -d '{"rider_id":"<ID_DO_PASSAGEIRO>","origin":"Palhoça, SC","destination":"São José, SC","distance_km":12.5}'
```

Aceitar a viagem:

```bash
curl -X POST http://localhost:3000/api/trips/<ID_DA_VIAGEM>/accept \
  -H 'Content-Type: application/json' \
  -d '{"driver_id":"<ID_DO_MOTORISTA>"}'
```

Depois: `POST /api/trips/<ID>/start` e `POST /api/trips/<ID>/finish` (ou `/cancel`).

Há mais exemplos prontos no arquivo `examples.http` (funciona com a extensão REST Client do VS Code).

### Regras do ciclo de vida

- Só é possível aceitar uma viagem `requested`, e apenas com um motorista `available` — ao aceitar, ele fica `busy`.
- Só é possível iniciar uma viagem `accepted` e concluir uma `in_progress`.
- Cancelar só é permitido em `requested` ou `accepted`.
- Ao concluir ou cancelar, o motorista volta a ficar `available`.
- Transições inválidas retornam `409 Conflict`.

## Estrutura do projeto

```text
api-transporte/
├── docker-compose.yml      # PostgreSQL local
├── examples.http           # Requisições de exemplo (REST Client)
├── package.json
├── .env.example
├── sql/
│   └── schema.sql          # Tabelas drivers, riders, trips + seed
├── src/
│   ├── server.js           # Entrypoint: conecta no banco e escuta a porta
│   ├── app.js              # App Express (rotas, middlewares)
│   ├── db.js               # Pool do PostgreSQL (DATABASE_URL)
│   ├── middleware/
│   │   ├── errorHandler.js # Erros 400 (Zod), 409 (unicidade), 404 e 500
│   │   └── validate.js     # Validação do body com Zod
│   ├── routes/
│   │   ├── drivers.js      # CRUD de motoristas
│   │   ├── riders.js       # CRUD de passageiros
│   │   └── trips.js        # Viagens + ciclo de vida em transação
│   └── utils/
│       └── fare.js         # Cálculo da tarifa
└── test/
    └── fare.test.js        # Testes do cálculo da tarifa
```

## Próximos passos

- Autenticação com JWT (motorista / passageiro) e rotas protegidas.
- Paginação e filtros nas listagens.
- Estimativa de tarifa sem criar a viagem (`GET /api/trips/estimate?distance_km=...`).
- Geolocalização / cálculo de distância a partir de origem e destino.
- Testes de integração com banco de testes (ex.: `pg-mem` ou Testcontainers).
- Deploy (ex.: Render / Railway) + CI com GitHub Actions.

## English summary

A ride-hailing REST API in Node.js + Express + PostgreSQL: drivers and riders CRUD, trip requests with server-side fare calculation (R$ 5 base + R$ 2.50/km, R$ 8 minimum), and the full trip lifecycle (request → accept → start → finish / cancel) in database transactions. Run it with `docker compose up -d`, `npm install`, `npm run dev`; health check at `GET /health`.

## Licença

MIT
