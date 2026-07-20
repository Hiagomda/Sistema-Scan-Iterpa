Deployment checklist for Scan Document System

Prerequisites
- Docker and Docker Compose (or CasaOS Docker support)
- Ports: `3000` (app). MariaDB 3306 internal to compose.
- Ensure `uploads/` and `logs/` directories are present and writable by the container or host service.

Quick start (using the provided compose file)

1. Copy example env and edit values:

```
cp .env.example .env
# edit .env and deploy/docker-compose.prod.yml secrets before running
```

2. Create persistent directories (on host, next to project root):

```
mkdir uploads logs
chmod 755 uploads logs
```

Credentials included in the provided compose (change these before production):

- MariaDB root: `R00t!S@fe2026#Xh7`
- Database user: `scan_admin`
- Database password: `it_nti1973`
- App JWT secret: `JwT$S3cr3t!x9Vb2Lpq7`

You should store these secrets in a secure vault and not commit them to Git.

3. Start services (from `deploy` folder):

```
cd deploy
docker compose -f docker-compose.prod.yml up -d --build
```

4. Wait for MariaDB healthcheck to pass, then seed admin user (if needed):

```
# run a temporary container to execute seed script
docker compose -f docker-compose.prod.yml run --rm app node seed-usuarios.js
```

5. Access app: http://<host>:3000

CasaOS note
- If you are using a CasaOS custom app form, put `node:24-bookworm-slim` in the image field.
- Put `sh -c "npm ci --omit=dev && npm start"` in the command field, not in the image field.
- If CasaOS only shows one free-text field, that field is usually for the image name, so this app will not start correctly from that form alone.
- In that case, deploy with the provided Compose file, or use a CasaOS setup that exposes separate image and command fields.
- The `Cannot find module '/npm ci --omit=dev && npm start'` error means Docker/Node is trying to treat the command as a module path, which happens when the shell command is entered in the wrong field.
- Stop or remove any old `gednti-*` app entries so you do not keep reading logs from a different stack.

Important MariaDB settings (if managing DB manually)
- Edit `/etc/mysql/my.cnf` or equivalent and set:

```
[mysqld]
max_allowed_packet=200M
innodb_log_file_size=256M
innodb_file_per_table=1
character-set-server = utf8mb4
collation-server = utf8mb4_unicode_ci
```

Notes and recommendations
- For very large uploads (>100MB) prefer storing on disk or object storage; the app will attempt BLOB only up to `MAX_BLOB_MB`.
- Keep backups of `uploads/` and DB dumps. Use `mysqldump` or physical backups depending on size.
- Run the app as a managed service (systemd/PM2) if not using Docker.
- Add SSL termination (nginx) in front of the app for production.
