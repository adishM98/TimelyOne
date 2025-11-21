# All-in-One Calendar

A **self-hosted, single-user** calendar platform that connects Google Calendar and Microsoft Teams Calendar into a unified interface.

> Privacy-focused personal calendar hub designed for individual use. No SaaS, no subscriptions, just your data on your server.

## Features

- **🔐 Self-Hosted**: Full control over your data - deploy on your own server
- **👤 Single-User**: Optimized for personal use, not multi-tenant bloat
- **📅 Multi-Calendar Integration**: Connect Google Calendar and Microsoft Teams
- **🎯 Unified View**: See all events from all calendars in one clean interface
- **✏️ Meeting Management**: Create, edit, and delete meetings across platforms
- **⚠️ Smart Conflict Detection**: Automatic scheduling conflict warnings
- **🔗 Personal Booking Link**: Calendly-style scheduling for others to book time with you
- **🚀 Easy Deployment**: Docker Compose setup or manual installation

## Why Self-Hosted?

- **Privacy First**: Your calendar data stays on your server
- **No Subscriptions**: One-time setup, no recurring fees
- **Customizable**: Modify the code to fit your needs
- **Lightweight**: Designed for single-user efficiency

## Tech Stack

- **Frontend**: Next.js 14+, React 19, TypeScript
- **UI**: shadcn/ui, Tailwind CSS 4
- **Database**: PostgreSQL with Prisma ORM
- **APIs**: Google Calendar API, Microsoft Graph API
- **Deployment**: Docker, Docker Compose

## Quick Start (Docker - Recommended)

The fastest way to get started is using Docker Compose:

```bash
# 1. Clone the repository
git clone <repository-url>
cd all-in-one-calendar

# 2. Configure environment
cp .env.example .env
nano .env  # Edit with your settings

# 3. Start the application
docker-compose up -d

# 4. Open http://localhost:3000 and complete setup wizard
```

That's it! See [Deployment Guide](docs/DEPLOYMENT.md) for production setup.

## Development Setup

### Prerequisites

- Node.js 20+ and npm
- PostgreSQL 14+
- Git

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Set up the database

Make sure PostgreSQL is running, then create and configure the database:

```bash
# Create the database
npm run db:create

# Or manually with createdb
createdb all_in_one_calendar
```

### 3. Configure environment variables

Copy the example environment file and update with your settings:

```bash
cp .env.example .env
```

Update `.env` with your database connection string:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/all_in_one_calendar?schema=public"

# API credentials (configure later when setting up OAuth)
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
MICROSOFT_CLIENT_ID=""
MICROSOFT_CLIENT_SECRET=""
MICROSOFT_TENANT_ID=""
```

### 4. Run database migrations

```bash
npm run db:migrate
```

### 5. Generate Prisma Client

```bash
npm run prisma:generate
```

### 6. Start the development server

```bash
npm run dev
```

The app will be available at [http://localhost:3000](http://localhost:3000)

### First-Time Setup

On first launch, you'll be greeted with a setup wizard:

1. **Open** http://localhost:3000
2. **Complete the setup form**:
   - Enter your name and email
   - Optionally set a password (or use reverse proxy auth)
3. **Start using your calendar!**

The setup wizard only appears once. After setup, you'll go straight to the calendar view.

## Deployment

For production deployment (VPS, cloud, home server), see the comprehensive [Deployment Guide](docs/DEPLOYMENT.md).

Quick options:
- **Docker Compose**: Easiest, includes database
- **Manual**: Traditional VPS deployment with nginx/PM2
- **Reverse Proxy**: Use with Caddy, Traefik, or nginx

## Project Structure

```
├── src/
│   ├── app/                  # Next.js app router pages
│   │   ├── page.tsx         # Home page with calendar view
│   │   ├── connections/     # Calendar connections page
│   │   └── booking/         # Booking link page
│   ├── components/          # React components
│   │   ├── ui/              # shadcn/ui components
│   │   ├── navigation.tsx   # Navigation header
│   │   └── calendar-view.tsx # Main calendar view
│   └── lib/                 # Utilities and Prisma client
│       ├── prisma.ts        # Prisma client instance
│       └── utils.ts         # Utility functions
├── prisma/
│   ├── schema.prisma        # Database schema
│   └── migrations/          # Database migrations
└── public/                  # Static assets
```

## Database Schema

### Users
- User accounts with email and basic info

### Calendar Connections
- OAuth tokens for Google and Microsoft calendars
- Support for multiple calendar accounts per user

### Events
- Cached calendar events from all connected calendars
- Includes metadata, attendees, and recurrence rules

## Development Status

### Phase 1: Foundation ✅ (Completed)
- [x] Next.js project setup with TypeScript
- [x] shadcn/ui integration
- [x] PostgreSQL database with Prisma
- [x] Basic UI structure (navigation, calendar view)
- [x] Database migrations
- [x] Single-user architecture
- [x] Setup wizard
- [x] Docker deployment configuration

### Phase 2: OAuth & Calendar Integration (In Progress)
- [ ] Google Calendar OAuth implementation
- [ ] Microsoft Teams Calendar OAuth implementation
- [ ] Event fetching and caching
- [ ] Real-time sync operations

### Phase 3: Meeting Management
- [ ] Create new meetings
- [ ] Edit existing meetings
- [ ] Delete meetings
- [ ] Conflict detection
- [ ] Multi-calendar support

### Phase 4: Personal Booking Link
- [ ] Booking page generation
- [ ] Availability calculation
- [ ] External scheduling interface
- [ ] Automatic conflict prevention

## Scripts

### Development
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

### Database Management
- `npm run db:create` - Create a new PostgreSQL database
- `npm run db:migrate` - Create and apply new migrations (development)
- `npm run db:migrate:deploy` - Apply migrations (production)
- `npm run db:reset` - Drop database, recreate, and run all migrations
- `npm run db:push` - Push schema changes without creating migrations
- `npm run db:studio` - Open Prisma Studio (database GUI)
- `npm run db:seed` - Seed database with initial data (if configured)

### Prisma
- `npm run prisma:generate` - Generate Prisma Client

## Contributing

This is currently a development project. Contributions welcome!

## License

MIT License - see LICENSE file for details
