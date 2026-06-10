TEST PLUS — Local development & deployment

This repository contains a test-hosting web app (frontend static files and a Node/Express backend in `server/`).

Quick local Docker run (builds app, starts Postgres, applies migrations):

```bash
docker-compose up --build
```

The backend listens on http://localhost:4000 and serves the frontend from the project root.

Environment variables used by the container:
- DATABASE_URL — Postgres connection string
- JWT_SECRET — JWT secret for auth
- RUN_MIGRATIONS — when "true" the server runs `server/migrations/init.sql` at startup

Running tests locally (without Docker):

1. Open a shell and change to the `server` folder.
2. Install dependencies: `npm install`.
3. Set `DATABASE_URL` and `JWT_SECRET` in your shell environment.
4. Run `npm test`.

CI
- A GitHub Actions workflow is included at `.github/workflows/ci.yml` which spins up Postgres, applies migrations and runs tests.

Next steps
- Replace `JWT_SECRET` with a strong secret in production.
- Configure a hosted Postgres for production and set `DATABASE_URL` accordingly.
