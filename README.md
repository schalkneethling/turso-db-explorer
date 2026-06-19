> This project was an experiment and is now frozen in time.

# Turso NL CRUD Explorer

Natural-language CRUD interface for Turso built with Next.js, Tailwind, and shadcn-style components.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Configure env vars:

```bash
cp .env.example .env.local
```

Set:
- `TURSO_DATABASE_URL`
- `TURSO_AUTH_TOKEN`
- `LLM_PROVIDER` (`openai` or `anthropic`)
- `OPENAI_API_KEY` and optional `OPENAI_MODEL` when `LLM_PROVIDER=openai`
- `ANTHROPIC_API_KEY` and optional `ANTHROPIC_MODEL` when `LLM_PROVIDER=anthropic`
- `APP_PASSWORD` (optional local gate)

3. Run:

```bash
npm run dev
```

## API
- `GET /api/schema/tables`
- `GET /api/schema/tables/:table/columns`
- `POST /api/nl/parse`
- `POST /api/crud/preview`
- `POST /api/crud/execute`
