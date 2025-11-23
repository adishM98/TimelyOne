# Troubleshooting Guide

Common issues and solutions for TimelyOne.

---

## Table of Contents

1. [Installation Issues](#installation-issues)
2. [Setup & Configuration](#setup--configuration)
3. [Calendar Connection Problems](#calendar-connection-problems)
4. [Event Sync Issues](#event-sync-issues)
5. [Booking Link Problems](#booking-link-problems)
6. [Authentication Issues](#authentication-issues)
7. [Docker Issues](#docker-issues)
8. [Database Problems](#database-problems)
9. [Performance Issues](#performance-issues)
10. [Error Messages](#common-error-messages)

---

## Installation Issues

### Node.js Version Mismatch

**Problem:** `npm install` fails with version errors

**Solution:**
```bash
# Check Node version
node --version  # Should be 20+

# Install/update Node.js
# Use nvm (recommended):
nvm install 20
nvm use 20

# Or download from nodejs.org
```

### Missing Dependencies

**Problem:** Build fails with missing package errors

**Solution:**
```bash
# Clean install
rm -rf node_modules package-lock.json
npm install

# Or force clean install
npm ci
```

### Prisma Generation Fails

**Problem:** `Prisma Client not found` error

**Solution:**
```bash
# Regenerate Prisma Client
npm run prisma:generate

# If still fails, try:
npx prisma generate
```

---

## Setup & Configuration

### Setup Wizard Loops

**Problem:** Setup page keeps showing even after completing setup

**Symptoms:**
- Redirected to `/setup` repeatedly
- Setup form doesn't save
- No error messages

**Solutions:**

**1. Check Database Connection:**
```bash
# Test PostgreSQL connection
psql -h localhost -U postgres -d all_in_one_calendar

# If fails, check:
# - PostgreSQL is running: pg_ctl status
# - DATABASE_URL in .env is correct
```

**2. Verify Migrations:**
```bash
# Check migration status
npm run db:studio

# Rerun migrations
npm run db:reset  # WARNING: Deletes all data
npm run db:migrate
```

**3. Check API Route:**
```bash
# View logs for errors
# Look for errors in terminal where `npm run dev` is running

# Test setup API directly
curl http://localhost:3000/api/setup
```

**4. Clear Browser Data:**
- Clear cookies for localhost:3000
- Try incognito/private window
- Hard refresh (Ctrl+Shift+R / Cmd+Shift+R)

### Environment Variables Not Loading

**Problem:** App can't connect to database or APIs

**Solution:**

**1. Verify .env file location:**
```bash
# Must be in project root
ls -la .env

# If missing, create from example
cp .env.example .env
```

**2. Check .env syntax:**
```env
# ✅ Correct
DATABASE_URL="postgresql://user:pass@localhost:5432/dbname"

# ❌ Wrong (no spaces)
DATABASE_URL = "postgresql://..."

# ❌ Wrong (no quotes for special characters)
DATABASE_URL=postgresql://user:p@ss@localhost:5432/dbname
```

**3. Restart development server:**
```bash
# Kill and restart
npm run dev
```

### Composio API Keys Not Working

**Problem:** Calendar connections fail with API errors

**Solution:**

**1. Verify API Key:**
- Log in to [app.composio.dev](https://app.composio.dev)
- Go to Settings → API Keys
- Copy fresh key
- Update .env

**2. Check Auth Config IDs:**
```bash
# In Composio dashboard:
# 1. Go to Connected Accounts
# 2. Select Google Calendar
# 3. Copy Auth Config ID
# 4. Update COMPOSIO_GOOGLE_AUTH_CONFIG_ID in .env
```

**3. Environment Variables Format:**
```env
COMPOSIO_API_KEY="sk_composio_xxxxx"
COMPOSIO_GOOGLE_AUTH_CONFIG_ID="default"
COMPOSIO_MICROSOFT_TEAMS_AUTH_CONFIG_ID="default"
```

---

## Calendar Connection Problems

### OAuth Window Doesn't Open

**Problem:** Clicking "Add Google Calendar" does nothing

**Solutions:**

**1. Check Popup Blocker:**
- Disable popup blocker for localhost:3000
- Try Ctrl+Click (Cmd+Click on Mac)
- Check browser console for errors

**2. Test OAuth URL Manually:**
```javascript
// In browser console
fetch('/api/calendar/connect', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ provider: 'google' })
})
.then(r => r.json())
.then(d => window.open(d.redirectUrl))
```

### OAuth Callback Fails

**Problem:** After Google authorization, redirect fails

**Symptoms:**
- Error: "Callback failed"
- Stuck on Google authorization page
- Redirect to wrong URL

**Solutions:**

**1. Check NEXTAUTH_URL:**
```env
# .env
NEXTAUTH_URL="http://localhost:3000"

# For production:
NEXTAUTH_URL="https://your-domain.com"
```

**2. Verify Composio Callback URL:**
- In Composio dashboard, check redirect URL
- Should match your NEXTAUTH_URL

**3. Check Browser Cookies:**
- Enable third-party cookies for development
- Check cookie settings in browser

### Connection Shows as "INACTIVE"

**Problem:** Connected account not syncing

**Solutions:**

**1. Reconnect Account:**
- Click "Disconnect"
- Click "Add Google Calendar" again
- Re-authorize

**2. Check Composio Connection:**
```bash
# View logs
# Check for Composio API errors in terminal

# Test Composio connection manually
# (requires Composio SDK CLI)
```

---

## Event Sync Issues

### Events Not Appearing

**Problem:** Calendar is connected but events don't show

**Solutions:**

**1. Manual Sync:**
- Go to Connections page
- Click "Sync All"
- Wait for success message

**2. Check Calendar Selection:**
- Expand connected account
- Verify toggle is ON for desired calendars
- Click "Sync All" after changing

**3. Verify Date Range:**
- Events might be outside current view
- Switch to Month view for overview
- Navigate to dates where events should be

**4. Check Event Count:**
- On Connections page, check "241 events" indicator
- If 0, sync might have failed
- Check terminal logs for errors

### Sync Takes Too Long

**Problem:** Sync button spins forever

**Solutions:**

**1. Force Full Sync:**
- Click "Force Full Sync"
- This ignores sync tokens and refetches all events
- Useful after changing calendar settings

**2. Reduce Event Count:**
- Deselect calendars with many events
- Google Calendar has rate limits
- Sync may take time for large calendars (1000+ events)

**3. Check Network:**
```bash
# Test Google Calendar API connectivity
curl -I https://www.googleapis.com/calendar/v3/

# Check for proxy/firewall issues
```

### Events Duplicating

**Problem:** Same event appears multiple times

**Solutions:**

**1. Check Calendar Selection:**
- You might have same calendar connected twice
- Deselect duplicate calendars

**2. Force Full Sync:**
- This clears and refetches all events
- Removes duplicates

**3. Database Cleanup:**
```bash
# Last resort: reset sync state
npm run db:studio

# Manually delete duplicate events
# Or run full database reset (WARNING: loses all data)
npm run db:reset
```

---

## Booking Link Problems

### Booking Page Shows 404

**Problem:** `/book/my-slug` returns "Not Found"

**Solutions:**

**1. Verify Slug:**
- Go to Booking Link page
- Check exact slug (case-sensitive)
- Try `/book/your-exact-slug`

**2. Check Active Status:**
- Booking link might be inactive
- Toggle "Active" switch on Booking Link page

**3. Database Check:**
```bash
# Open Prisma Studio
npm run db:studio

# Check BookingLink table
# Verify slug exists and isActive = true
```

### No Available Time Slots

**Problem:** Booking page shows "No available times"

**Solutions:**

**1. Check Working Hours:**
- Go to Booking Link configuration
- Verify working hours are set
- Ensure day of week is enabled

**2. Verify Calendar Selection:**
- Booking link must have calendar selected
- Calendar must be synced and have events

**3. Check Timezone:**
```javascript
// In browser console on booking page
console.log(new Date().getTimezoneOffset())
// Compare with configured timezone
```

**4. Try Different Date:**
- Some days might be fully booked
- Try multiple future dates
- Check for buffer time conflicts

### Booking Creates Event But Errors

**Problem:** Event created but error message shown

**Solutions:**

**1. Check Google Meet Creation:**
- Requires Google Calendar API permissions
- May need to reconnect calendar

**2. Check Calendar Permissions:**
- Verify calendar is writable
- Some calendars are read-only

---

## Authentication Issues

### Can't Login

**Problem:** Login fails with "Invalid credentials"

**Solutions:**

**1. Verify Password:**
- Password is case-sensitive
- Try "Forgot password" if available
- Or reset via database:

```bash
npm run db:studio
# Update user password hash
```

**2. Check Email:**
- Email must match exactly
- Check for trailing spaces

**3. Cookie Issues:**
- Clear browser cookies
- Try incognito mode
- Check browser cookie settings

### Logged Out Unexpectedly

**Problem:** Session expires randomly

**Solutions:**

**1. Check NEXTAUTH_SECRET:**
```env
# Must be set and consistent
NEXTAUTH_SECRET="your_secret_here"

# Generate new one:
openssl rand -base64 32
```

**2. Cookie Settings:**
- Enable cookies for your domain
- Check third-party cookie settings

---

## Docker Issues

### Container Won't Start

**Problem:** `docker-compose up` fails

**Solutions:**

**1. Check Docker Status:**
```bash
# Verify Docker is running
docker ps

# Check Docker Compose version
docker-compose --version  # Should be 2.0+
```

**2. Port Already in Use:**
```bash
# Check if port 3000 is used
lsof -i :3000

# Change port in docker-compose.yml:
ports:
  - "3001:3000"
```

**3. View Logs:**
```bash
# See container logs
docker-compose logs app

# Follow logs
docker-compose logs -f
```

**4. Rebuild Containers:**
```bash
# Force rebuild
docker-compose down
docker-compose build --no-cache
docker-compose up
```

### Database Connection Fails in Docker

**Problem:** App can't connect to PostgreSQL

**Solutions:**

**1. Check DATABASE_URL:**
```env
# Use service name from docker-compose.yml
DATABASE_URL="postgresql://postgres:password@db:5432/all_in_one_calendar"

# NOT localhost!
```

**2. Wait for Database:**
```bash
# Database might not be ready
# Check docker-compose.yml for depends_on
# Wait 10-15 seconds after starting

# Or add healthcheck
```

**3. Verify Network:**
```bash
# Check Docker network
docker network ls
docker network inspect timelyone_default
```

---

## Database Problems

### Migration Fails

**Problem:** `npm run db:migrate` errors

**Solutions:**

**1. Check PostgreSQL:**
```bash
# Verify PostgreSQL is running
pg_isready -h localhost -p 5432

# Start PostgreSQL if needed
brew services start postgresql  # macOS
sudo systemctl start postgresql  # Linux
```

**2. Database Doesn't Exist:**
```bash
# Create database
createdb all_in_one_calendar

# Or use npm script
npm run db:create
```

**3. Permission Issues:**
```sql
-- Grant permissions
GRANT ALL PRIVILEGES ON DATABASE all_in_one_calendar TO postgres;
```

**4. Reset and Retry:**
```bash
# Nuclear option: delete and recreate
dropdb all_in_one_calendar
createdb all_in_one_calendar
npm run db:migrate
```

### Prisma Studio Won't Open

**Problem:** `npm run db:studio` fails or shows errors

**Solutions:**

**1. Kill Existing Process:**
```bash
# Find and kill Prisma Studio
lsof -i :5555
kill -9 <PID>

# Try again
npm run db:studio
```

**2. Use Different Port:**
```bash
npx prisma studio --port 5556
```

**3. Clear Prisma Cache:**
```bash
rm -rf node_modules/.prisma
npm run prisma:generate
```

---

## Performance Issues

### Slow Page Load

**Problem:** Calendar takes long to load

**Solutions:**

**1. Too Many Events:**
- Limit sync range to recent events only
- Deselect unused calendars
- Consider archiving old events

**2. Database Indexing:**
```sql
-- Check for missing indexes
-- (should be handled by migrations)
\d composio_calendar_events

-- Ensure index on calendarId, startTime, endTime exists
```

**3. Optimize Queries:**
```bash
# Enable PostgreSQL logging
# Check slow queries in logs
```

### High Memory Usage

**Problem:** App uses too much RAM

**Solutions:**

**1. Restart Application:**
```bash
# Development
Ctrl+C
npm run dev

# Production
pm2 restart timelyone
```

**2. Limit Event Count:**
- Sync fewer calendars
- Reduce event retention period

**3. Check for Memory Leaks:**
```bash
# Monitor Node.js process
node --inspect npm run dev
# Use Chrome DevTools to profile
```

---

## Common Error Messages

### "Foreign key constraint violated"

**Cause:** Trying to delete a record that's referenced by another

**Solution:**
- Disconnect booking links before disconnecting calendar
- Use `force: true` parameter in API call
- Check for dependent records first

### "Cannot find module '@prisma/client'"

**Cause:** Prisma Client not generated

**Solution:**
```bash
npm run prisma:generate
```

### "ECONNREFUSED ::1:5432"

**Cause:** Can't connect to PostgreSQL

**Solution:**
- Verify PostgreSQL is running
- Check DATABASE_URL
- Try localhost instead of ::1

### "Invalid `prisma.xxx.create()` invocation"

**Cause:** Missing required field or invalid data

**Solution:**
- Check API request includes all required fields
- Verify data types match schema
- Check Prisma logs for details

### "Failed to fetch"

**Cause:** API endpoint unreachable

**Solution:**
- Check development server is running
- Verify no CORS issues
- Check browser console for details

---

## Getting Additional Help

### Debug Mode

Enable verbose logging:

```env
# .env
DEBUG=true
LOG_LEVEL=debug
```

### Check Logs

**Development:**
- Terminal where `npm run dev` is running
- Browser console (F12)

**Production:**
```bash
# PM2 logs
pm2 logs timelyone

# Docker logs
docker-compose logs -f app

# System logs
journalctl -u timelyone
```

### Collect Debug Information

When reporting issues, include:

1. **Environment:**
   - Node.js version: `node --version`
   - npm version: `npm --version`
   - OS: `uname -a` (Linux/Mac)
   - PostgreSQL version: `psql --version`

2. **Error Details:**
   - Full error message
   - Stack trace
   - Steps to reproduce

3. **Logs:**
   - Server logs
   - Browser console
   - Database logs

### Resources

- **Documentation**: Check `/docs` folder
- **GitHub Issues**: Search existing issues
- **Composio Docs**: https://docs.composio.dev
- **Next.js Docs**: https://nextjs.org/docs
- **Prisma Docs**: https://www.prisma.io/docs

---

## Still Having Issues?

If none of these solutions work:

1. **Check GitHub Issues**: Your issue might already be reported
2. **Create New Issue**: Provide debug information listed above
3. **Community**: Ask in discussions
4. **Documentation**: Review all docs in `/docs` folder

---

**Remember:** Most issues are configuration-related. Double-check environment variables, database connection, and API keys before diving deeper.
