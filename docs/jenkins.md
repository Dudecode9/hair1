# Jenkins CI/CD

Project CI is defined in [Jenkinsfile](../Jenkinsfile). The pipeline is intended as a release gate for the Help Desk demo stack: it builds the app, starts Docker Compose, and validates key business flows.

## Pipeline Stages

1. **Checkout**
   - checks out repository sources
   - creates `.env` from `.env.example`

2. **Install Dependencies**
   - runs `npm ci` for `frontend`
   - runs `npm ci` for `backend`

3. **Static Checks**
   - runs backend `npm test`
   - runs frontend production build

4. **Docker Build**
   - builds all Docker Compose services

5. **Start Test Stack**
   - removes any previous CI stack
   - starts PostgreSQL, backend, and frontend
   - prints container status

6. **Health Smoke**
   - checks frontend root
   - checks API health endpoints

7. **Auth Smoke**
   - checks admin login
   - checks director login
   - checks `/api/auth/me`
   - checks logout

8. **Business Smoke**
   - creates a ticket without user-selected priority
   - checks priority assignment from category settings
   - changes ticket priority as director
   - creates and lists a backup
   - updates backup settings
   - restores from a backup

9. **Post Actions**
   - archives frontend build output
   - archives Docker logs
   - archives generated JSON backups
   - tears the Docker stack down with volumes
   - removes temporary `.env` and cookie files

## Jenkins Requirements

- Docker and Docker Compose plugin/CLI available on the agent
- Node.js and npm available on the agent
- curl available on the agent
- Jenkins user has permission to run Docker commands

## Credentials and Test Data

The CI pipeline uses demo credentials from `db/init/init.sql`:

- admin: `admin@gmail.com` / `12345678`
- director: `director@gmail.com` / `12345678`

These are injected as pipeline environment variables and are only suitable for demo/test stands.

## Local Equivalent

From the repository root:

```bash
cp .env.example .env
cd frontend && npm ci && npm run build
cd ../backend && npm ci && npm test
cd ..
docker compose up -d --build
./scripts/smoke-check.sh http://localhost
ADMIN_PASSWORD=12345678 DIRECTOR_PASSWORD=12345678 ./scripts/auth-smoke-check.sh http://localhost
./scripts/director-feature-smoke.sh http://localhost
docker compose down -v
```

## Notes

- The pipeline intentionally uses a fresh Docker volume on each run.
- Business smoke checks mutate the CI database, which is acceptable because the stack is disposable.
- Production deployments should use separate secrets and a dedicated deployment job.
