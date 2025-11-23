#!/usr/bin/env node

/**
 * Flexible Database Setup Script
 *
 * Creates a PostgreSQL database with support for:
 * - DATABASE_URL parsing
 * - Individual PG_* environment variables
 * - Custom database names via CLI
 * - Force recreation with --force flag
 *
 * Usage:
 *   node scripts/setup-db.js                    # Use default/env database name
 *   node scripts/setup-db.js --name mydb        # Create custom database
 *   node scripts/setup-db.js --force            # Drop and recreate
 *   node scripts/setup-db.js --name mydb --force # Force custom database
 */

const { Client } = require('pg');

// Parse command-line arguments
const args = process.argv.slice(2);
const flags = {
  name: null,
  force: false,
  verbose: false,
};

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--name' && args[i + 1]) {
    flags.name = args[i + 1];
    i++;
  } else if (args[i] === '--force') {
    flags.force = true;
  } else if (args[i] === '--verbose' || args[i] === '-v') {
    flags.verbose = true;
  }
}

/**
 * Parse DATABASE_URL to extract connection components
 */
function parseDatabaseUrl(url) {
  try {
    // Format: postgresql://user:password@host:port/database
    const urlObj = new URL(url);

    return {
      host: urlObj.hostname,
      port: parseInt(urlObj.port) || 5432,
      user: urlObj.username,
      password: decodeURIComponent(urlObj.password || ''),
      database: urlObj.pathname.slice(1).split('?')[0], // Remove leading / and query params
    };
  } catch (error) {
    throw new Error(`Invalid DATABASE_URL format: ${error.message}`);
  }
}

/**
 * Get database configuration from environment
 * Priority: CLI args > PG_* variables > DATABASE_URL > defaults
 */
function getDatabaseConfig() {
  let config = {
    host: 'localhost',
    port: 5432,
    user: 'postgres',
    password: '',
    database: 'all_in_one_calendar',
  };

  // Try DATABASE_URL first
  if (process.env.DATABASE_URL) {
    try {
      const parsed = parseDatabaseUrl(process.env.DATABASE_URL);
      config = { ...config, ...parsed };
    } catch (error) {
      console.warn(`Warning: ${error.message}`);
      console.warn('Falling back to PG_* environment variables or defaults\n');
    }
  }

  // Override with PG_* variables if provided
  if (process.env.PG_HOST) config.host = process.env.PG_HOST;
  if (process.env.PG_PORT) config.port = parseInt(process.env.PG_PORT);
  if (process.env.PG_USER) config.user = process.env.PG_USER;
  if (process.env.PG_PASSWORD) config.password = process.env.PG_PASSWORD;
  if (process.env.PG_DATABASE) config.database = process.env.PG_DATABASE;

  // CLI argument takes highest priority
  if (flags.name) {
    config.database = flags.name;
  }

  return config;
}

/**
 * Check if database exists
 */
async function databaseExists(client, dbName) {
  const result = await client.query(
    'SELECT 1 FROM pg_database WHERE datname = $1',
    [dbName]
  );
  return result.rows.length > 0;
}

/**
 * Create database
 */
async function createDatabase(config) {
  const { database, ...connectionConfig } = config;

  // Connect to postgres database to create new database
  const client = new Client({
    ...connectionConfig,
    database: 'postgres', // Connect to default postgres database
  });

  try {
    await client.connect();

    if (flags.verbose) {
      console.log(`Connected to PostgreSQL at ${config.host}:${config.port}`);
    }

    // Check if database exists
    const exists = await databaseExists(client, database);

    if (exists) {
      if (flags.force) {
        console.log(`Database '${database}' exists. Dropping due to --force flag...`);

        // Terminate existing connections to the database
        await client.query(`
          SELECT pg_terminate_backend(pg_stat_activity.pid)
          FROM pg_stat_activity
          WHERE pg_stat_activity.datname = $1
            AND pid <> pg_backend_pid()
        `, [database]);

        // Drop the database
        await client.query(`DROP DATABASE "${database}"`);
        console.log(`Dropped database '${database}'`);
      } else {
        console.log(`Database '${database}' already exists. Use --force to recreate.`);
        return { success: true, alreadyExists: true };
      }
    }

    // Create the database
    await client.query(`CREATE DATABASE "${database}"`);
    console.log(`✓ Successfully created database '${database}'`);

    if (flags.verbose) {
      console.log(`\nConnection details:`);
      console.log(`  Host: ${config.host}`);
      console.log(`  Port: ${config.port}`);
      console.log(`  User: ${config.user}`);
      console.log(`  Database: ${database}`);
    }

    return { success: true, created: true };

  } catch (error) {
    throw error;
  } finally {
    await client.end();
  }
}

/**
 * Main execution
 */
async function main() {
  try {
    console.log('TimelyOne Database Setup\n');

    const config = getDatabaseConfig();

    if (flags.verbose) {
      console.log('Configuration:');
      console.log(`  Database: ${config.database}`);
      console.log(`  Host: ${config.host}:${config.port}`);
      console.log(`  User: ${config.user}`);
      console.log('');
    }

    const result = await createDatabase(config);

    if (result.alreadyExists) {
      process.exit(2); // Exit code 2: already exists
    } else if (result.created) {
      process.exit(0); // Exit code 0: success
    }

  } catch (error) {
    console.error('Error creating database:');

    if (error.code === 'ECONNREFUSED') {
      console.error(`  Cannot connect to PostgreSQL at ${error.address}:${error.port}`);
      console.error('  Make sure PostgreSQL is running and accessible.');
    } else if (error.code === '28P01') {
      console.error('  Authentication failed. Check your username and password.');
    } else if (error.code === '3D000') {
      console.error('  Database does not exist.');
    } else if (error.code === '42501') {
      console.error('  Permission denied. User does not have permission to create databases.');
    } else {
      console.error(`  ${error.message}`);
      if (flags.verbose) {
        console.error('\nFull error:');
        console.error(error);
      }
    }

    console.error('\nEnvironment configuration:');
    console.error('  DATABASE_URL:', process.env.DATABASE_URL ? 'Set' : 'Not set');
    console.error('  PG_HOST:', process.env.PG_HOST || 'Not set');
    console.error('  PG_PORT:', process.env.PG_PORT || 'Not set');
    console.error('  PG_USER:', process.env.PG_USER || 'Not set');
    console.error('  PG_PASSWORD:', process.env.PG_PASSWORD ? '***' : 'Not set');
    console.error('  PG_DATABASE:', process.env.PG_DATABASE || 'Not set');

    process.exit(1); // Exit code 1: error
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = { getDatabaseConfig, parseDatabaseUrl };
