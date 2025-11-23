# Database Management Guide

This guide covers common database operations for the TimelyOne application.

## Quick Reference

```bash
# Create database
npm run db:create

# Create database with custom name
npm run db:create -- --name my_custom_db

# Force recreate database (drop and recreate)
npm run db:create:force

# Run migrations (development)
npm run db:migrate

# Reset database (drop, recreate, migrate)
npm run db:reset

# Open database GUI
npm run db:studio

# Generate Prisma Client
npm run prisma:generate
```

---

## Initial Setup

### 1. Create Database

The database creation script supports multiple connection methods and custom database names.

#### Basic Usage

```bash
npm run db:create
```

This creates a PostgreSQL database using your environment configuration. The database name and connection details are determined by your `.env` file.

#### Connection Methods

**Method 1: DATABASE_URL (Recommended)**

Set in your `.env` file:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/all_in_one_calendar?schema=public"
```

The script will parse this URL to extract all connection details.

**Method 2: Individual PG_* Variables**

Alternatively, use individual PostgreSQL variables:
```env
PG_HOST="localhost"
PG_PORT="5432"
PG_USER="postgres"
PG_PASSWORD="postgres"
PG_DATABASE="all_in_one_calendar"
```

**Priority:** CLI arguments > PG_* variables > DATABASE_URL > defaults

#### Advanced Options

**Custom Database Name:**
```bash
npm run db:create -- --name my_custom_database
```

**Force Recreate (Drop and Recreate):**
```bash
npm run db:create:force
```

This will:
1. Terminate all connections to the database
2. Drop the existing database
3. Create a new database with the same name

**⚠️ Warning:** Force recreate will delete all data!

**Verbose Output:**
```bash
npm run db:create -- --verbose
```

Shows detailed connection information and debug output.

#### What Happens

The script will:
1. Read connection details from `DATABASE_URL` or `PG_*` variables
2. Connect to PostgreSQL (using the `postgres` database)
3. Check if the target database exists
4. Create the database if it doesn't exist
5. Report success or appropriate error messages

#### Exit Codes

- `0` - Success (database created)
- `1` - Error (connection failed, permissions, etc.)
- `2` - Database already exists (not an error)

#### Common Errors

**Connection Refused:**
```
Cannot connect to PostgreSQL at 127.0.0.1:5432
Make sure PostgreSQL is running and accessible.
```

**Solution:** Start PostgreSQL service
```bash
# macOS (Homebrew)
brew services start postgresql

# Linux (systemd)
sudo systemctl start postgresql

# Docker
docker-compose up -d postgres
```

**Authentication Failed:**
```
Authentication failed. Check your username and password.
```

**Solution:** Verify `PG_USER` and `PG_PASSWORD` or `DATABASE_URL` credentials.

**Permission Denied:**
```
Permission denied. User does not have permission to create databases.
```

**Solution:** Grant create database permission:
```sql
ALTER USER postgres CREATEDB;
```

### 2. Run Migrations

```bash
npm run db:migrate
```

This will:
- Apply all pending migrations to your database
- Generate Prisma Client automatically
- Create a new migration if schema has changed

**What you'll see:**
```
Environment variables loaded from .env
Prisma schema loaded from prisma/schema.prisma
Datasource "db": PostgreSQL database "all_in_one_calendar"

✔ Applied migration 20251120144316_init
```

---

## Common Operations

### Reset Database

**⚠️ Warning: This will delete ALL data!**

```bash
npm run db:reset
```

This will:
1. Drop the database
2. Recreate it
3. Run all migrations from scratch
4. Run seed script (if configured)

**Use cases:**
- Starting fresh after major schema changes
- Clearing test data
- Fixing migration conflicts

### View/Edit Data (GUI)

```bash
npm run db:studio
```

Opens Prisma Studio at `http://localhost:5555` where you can:
- Browse all tables
- View records
- Edit data directly
- Delete records
- Run simple queries

Great for:
- Debugging data issues
- Manually editing records
- Viewing relationships

### Push Schema Changes (No Migration)

```bash
npm run db:push
```

Pushes schema changes directly to database without creating a migration file.

**When to use:**
- Rapid prototyping
- Temporary schema changes
- Local development experiments

**When NOT to use:**
- Production deployments (use migrations instead)
- When you need version control of schema changes

---

## Migration Workflows

### Creating a New Migration

1. **Edit your schema** in `prisma/schema.prisma`:
   ```prisma
   model User {
     id    String @id @default(cuid())
     name  String
     email String @unique
     phone String? // New field
   }
   ```

2. **Create and apply migration:**
   ```bash
   npm run db:migrate
   ```

3. **Name your migration** when prompted:
   ```
   ? Enter a name for the new migration: › add_user_phone
   ```

### Applying Migrations in Production

```bash
npm run db:migrate:deploy
```

This applies migrations without prompting or creating new ones.

**Use in:**
- Production deployments
- CI/CD pipelines
- Automated scripts

---

## Troubleshooting

### Database Connection Errors

**Error:** `Can't reach database server`

**Solutions:**
1. Check PostgreSQL is running:
   ```bash
   pg_isready
   ```

2. Verify DATABASE_URL in `.env`:
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/all_in_one_calendar"
   ```

3. Test connection manually:
   ```bash
   psql $DATABASE_URL
   ```

### Migration Conflicts

**Error:** `Migration ... cannot be rolled back`

**Solution:** Reset database:
```bash
npm run db:reset
```

Or manually resolve:
```bash
# Mark migration as applied without running
npx prisma migrate resolve --applied "20251120144316_init"

# Or mark as rolled back
npx prisma migrate resolve --rolled-back "20251120144316_init"
```

### Schema Out of Sync

**Error:** `The database schema is not in sync`

**Solution:**
```bash
# Option 1: Run pending migrations
npm run db:migrate

# Option 2: Push schema (if no migration needed)
npm run db:push

# Option 3: Reset database (nuclear option)
npm run db:reset
```

### Prisma Client Not Generated

**Error:** `Cannot find module '@prisma/client'`

**Solution:**
```bash
npm run prisma:generate
```

---

## Backup & Restore

### Backup Database

```bash
# Full backup
pg_dump all_in_one_calendar > backup.sql

# Schema only
pg_dump --schema-only all_in_one_calendar > schema.sql

# Data only
pg_dump --data-only all_in_one_calendar > data.sql

# Compressed backup
pg_dump all_in_one_calendar | gzip > backup.sql.gz
```

### Restore Database

```bash
# Drop and recreate
dropdb all_in_one_calendar
createdb all_in_one_calendar

# Restore from backup
psql all_in_one_calendar < backup.sql

# From compressed backup
gunzip -c backup.sql.gz | psql all_in_one_calendar
```

### Automated Backups (Production)

Add to crontab:
```bash
# Daily backup at 2 AM, keep 30 days
0 2 * * * pg_dump all_in_one_calendar | gzip > /backups/calendar_$(date +\%Y\%m\%d).sql.gz

# Clean old backups
0 3 * * * find /backups -name "calendar_*.sql.gz" -mtime +30 -delete
```

---

## Docker Database Management

### Using Docker Compose

```bash
# Start database only
docker-compose up -d postgres

# View database logs
docker-compose logs -f postgres

# Connect to database
docker-compose exec postgres psql -U calendar_user all_in_one_calendar

# Backup from Docker
docker-compose exec postgres pg_dump -U calendar_user all_in_one_calendar > backup.sql

# Restore to Docker
cat backup.sql | docker-compose exec -T postgres psql -U calendar_user all_in_one_calendar
```

### Database Volume Management

```bash
# View volumes
docker volume ls

# Backup volume
docker run --rm -v timelyone_postgres_data:/data -v $(pwd):/backup alpine tar czf /backup/postgres-backup.tar.gz /data

# Restore volume
docker run --rm -v timelyone_postgres_data:/data -v $(pwd):/backup alpine tar xzf /backup/postgres-backup.tar.gz -C /

# Delete volume (WARNING: deletes all data)
docker-compose down -v
```

---

## Seeding Data

### Create Seed Script

Create `prisma/seed.ts`:

```typescript
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  // Create example user
  const user = await prisma.user.upsert({
    where: { email: 'demo@example.com' },
    update: {},
    create: {
      email: 'demo@example.com',
      name: 'Demo User',
    },
  })

  console.log('Seeded user:', user)
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
```

### Configure Seed in package.json

```json
{
  "prisma": {
    "seed": "ts-node --compiler-options {\"module\":\"CommonJS\"} prisma/seed.ts"
  }
}
```

### Run Seed

```bash
npm run db:seed
```

---

## Performance Tips

### Analyze Query Performance

```sql
-- Enable query timing
\timing

-- Explain query
EXPLAIN ANALYZE SELECT * FROM events WHERE user_id = 'xxx';

-- View slow queries
SELECT * FROM pg_stat_statements ORDER BY mean_exec_time DESC LIMIT 10;
```

### Create Indexes

Indexes are defined in `prisma/schema.prisma`:

```prisma
model Event {
  // ... fields ...

  @@index([userId, startTime])  // Composite index
  @@index([endTime])            // Single column index
}
```

### Connection Pooling

Prisma uses connection pooling automatically. Configure in `.env`:

```env
DATABASE_URL="postgresql://user:pass@localhost:5432/db?schema=public&connection_limit=10&pool_timeout=20"
```

---

## Advanced Operations

### Introspect Existing Database

If you have an existing database and want to generate Prisma schema:

```bash
npx prisma db pull
```

### Generate SQL Migration Without Applying

```bash
npx prisma migrate dev --create-only
```

Then edit `prisma/migrations/.../migration.sql` before applying.

### View Migration Status

```bash
npx prisma migrate status
```

Shows which migrations are applied and which are pending.

---

## Getting Help

- [Prisma Documentation](https://www.prisma.io/docs)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Prisma Migrate Guide](https://www.prisma.io/docs/concepts/components/prisma-migrate)
- [Prisma Schema Reference](https://www.prisma.io/docs/reference/api-reference/prisma-schema-reference)
