-- DropIndex
DROP INDEX "composio_connections_user_id_provider_key";

-- CreateIndex
CREATE UNIQUE INDEX "composio_connections_user_id_provider_connection_id_key" ON "composio_connections"("user_id", "provider", "connection_id");
