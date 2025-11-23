# Docker Deployment

This folder contains Docker deployment files for TimelyOne.

## Quick Start

### Prerequisites

- Docker and Docker Compose installed
- Composio API key from [app.composio.dev](https://app.composio.dev)

### 1. Configure Environment

Create a `.env` file in the **project root** (not in deploy folder):

```bash
cd ..  # Go to project root
cp .env.example .env
nano .env
```

Update the following in `.env`:

```env
# Database password
DB_PASSWORD="your_secure_database_password"

# Auth secret (generate with: openssl rand -base64 32)
NEXTAUTH_SECRET="your_random_secret_here"

# Application URL (your domain or IP)
APP_URL="http://localhost:3000"  # Change for production

# Composio credentials
COMPOSIO_API_KEY="your_composio_api_key"
COMPOSIO_GOOGLE_AUTH_CONFIG_ID="default"
COMPOSIO_MICROSOFT_TEAMS_AUTH_CONFIG_ID="default"
```

### 2. Start Services

From the **deploy** folder:

```bash
docker-compose up -d
```

This will:
- Pull PostgreSQL and Node.js images
- Build the application
- Run database migrations
- Start both services

### 3. Access Application

Open your browser to:
```
http://localhost:3000
```

Complete the first-time setup wizard.

## Management Commands

### View Logs

```bash
# View all logs
docker-compose logs

# Follow logs
docker-compose logs -f

# View specific service
docker-compose logs app
docker-compose logs postgres
```

### Stop Services

```bash
docker-compose down
```

### Restart Services

```bash
docker-compose restart
```

### Rebuild Application

After code changes:

```bash
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

### Update Application

```bash
# Pull latest code
git pull

# Rebuild and restart
docker-compose down
docker-compose build
docker-compose up -d
```

## Data Management

### Backup Database

```bash
# Backup to file
docker exec calendar-db pg_dump -U calendar_user all_in_one_calendar > backup.sql

# Or use the volume
docker run --rm -v timelyone_postgres_data:/data -v $(pwd):/backup alpine tar czf /backup/postgres-backup.tar.gz -C /data .
```

### Restore Database

```bash
# From SQL dump
docker exec -i calendar-db psql -U calendar_user all_in_one_calendar < backup.sql

# From volume backup
docker run --rm -v timelyone_postgres_data:/data -v $(pwd):/backup alpine tar xzf /backup/postgres-backup.tar.gz -C /data
```

### Access Database

```bash
# PostgreSQL CLI
docker exec -it calendar-db psql -U calendar_user -d all_in_one_calendar

# Prisma Studio (from project root)
npm run db:studio
```

## Production Deployment

### Recommended Setup

1. **Use HTTPS**: Deploy behind a reverse proxy (nginx, Caddy, Traefik)
2. **Strong Secrets**: Generate random NEXTAUTH_SECRET
3. **Secure Database**: Use strong DB_PASSWORD
4. **Backups**: Set up automated database backups
5. **Monitoring**: Add health checks and monitoring

### Example nginx Configuration

```nginx
server {
    listen 80;
    server_name calendar.yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### Example Caddy Configuration

```caddy
calendar.yourdomain.com {
    reverse_proxy localhost:3000
}
```

### Environment Variables for Production

```env
NODE_ENV="production"
APP_URL="https://calendar.yourdomain.com"
NEXTAUTH_URL="https://calendar.yourdomain.com"
NEXTAUTH_SECRET="<generated-with-openssl-rand-base64-32>"
DB_PASSWORD="<strong-random-password>"
COMPOSIO_API_KEY="<your-composio-api-key>"
```

## Troubleshooting

### Container won't start

```bash
# Check logs
docker-compose logs app

# Check if port is already used
lsof -i :3000

# Rebuild
docker-compose build --no-cache
```

### Database connection fails

```bash
# Check database is healthy
docker-compose ps

# Check DATABASE_URL uses 'postgres' as host (not localhost)
# Correct: postgresql://calendar_user:password@postgres:5432/...
```

### Permission errors

```bash
# Fix volume permissions
docker-compose down
docker volume rm timelyone_postgres_data timelyone_app_data
docker-compose up -d
```

## Volumes

Docker Compose creates two persistent volumes:

- `postgres_data`: PostgreSQL database
- `app_data`: Application data (uploads, logs)

### List Volumes

```bash
docker volume ls | grep timelyone
```

### Remove Volumes (WARNING: Deletes all data)

```bash
docker-compose down -v
```

## File Structure

```
deploy/
├── docker-compose.yml   # Service definitions
├── Dockerfile          # Application image
└── README.md           # This file
```

## Advanced Configuration

### Custom Port

Edit `docker-compose.yml`:

```yaml
ports:
  - "8080:3000"  # Expose on port 8080
```

### Custom Database

To use external PostgreSQL:

1. Remove `postgres` service from docker-compose.yml
2. Set DATABASE_URL to external database
3. Run migrations manually: `npm run db:migrate:deploy`

### Resource Limits

Add to `docker-compose.yml`:

```yaml
deploy:
  resources:
    limits:
      cpus: '2'
      memory: 2G
    reservations:
      memory: 512M
```

## Support

For more deployment options, see:
- [DEPLOYMENT.md](../docs/DEPLOYMENT.md) - Comprehensive deployment guide
- [TROUBLESHOOTING.md](../docs/TROUBLESHOOTING.md) - Common issues
- [DATABASE.md](../docs/DATABASE.md) - Database management

---

**Note**: All commands in this README should be run from the `deploy/` folder unless otherwise specified.
