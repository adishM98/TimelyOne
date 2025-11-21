-- CreateTable
CREATE TABLE "composio_connections" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "connection_id" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'google',
    "email" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "connected_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_sync_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "composio_connections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "composio_calendars" (
    "id" TEXT NOT NULL,
    "connection_id" TEXT NOT NULL,
    "provider_calendar_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "color" TEXT,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "is_selected" BOOLEAN NOT NULL DEFAULT true,
    "sync_token" TEXT,
    "last_synced_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "composio_calendars_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "composio_calendar_events" (
    "id" TEXT NOT NULL,
    "calendar_id" TEXT NOT NULL,
    "provider_event_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "location" TEXT,
    "start_time" TIMESTAMP(3) NOT NULL,
    "end_time" TIMESTAMP(3) NOT NULL,
    "is_all_day" BOOLEAN NOT NULL DEFAULT false,
    "timezone" TEXT,
    "status" TEXT NOT NULL DEFAULT 'confirmed',
    "transparency" TEXT NOT NULL DEFAULT 'opaque',
    "attendees" JSONB,
    "last_synced_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "composio_calendar_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "composio_connections_entity_id_idx" ON "composio_connections"("entity_id");

-- CreateIndex
CREATE UNIQUE INDEX "composio_connections_user_id_provider_key" ON "composio_connections"("user_id", "provider");

-- CreateIndex
CREATE UNIQUE INDEX "composio_calendars_connection_id_provider_calendar_id_key" ON "composio_calendars"("connection_id", "provider_calendar_id");

-- CreateIndex
CREATE INDEX "composio_calendar_events_calendar_id_start_time_end_time_idx" ON "composio_calendar_events"("calendar_id", "start_time", "end_time");

-- CreateIndex
CREATE UNIQUE INDEX "composio_calendar_events_calendar_id_provider_event_id_key" ON "composio_calendar_events"("calendar_id", "provider_event_id");

-- AddForeignKey
ALTER TABLE "composio_connections" ADD CONSTRAINT "composio_connections_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "composio_calendars" ADD CONSTRAINT "composio_calendars_connection_id_fkey" FOREIGN KEY ("connection_id") REFERENCES "composio_connections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "composio_calendar_events" ADD CONSTRAINT "composio_calendar_events_calendar_id_fkey" FOREIGN KEY ("calendar_id") REFERENCES "composio_calendars"("id") ON DELETE CASCADE ON UPDATE CASCADE;
