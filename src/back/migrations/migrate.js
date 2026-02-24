import sqlite3 from 'sqlite3';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Run database migrations
 * @param {string} dbPath - Path to the SQLite database file
 */
export async function runMigrations(dbPath) {
    return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(dbPath, (err) => {
            if (err) {
                reject(new Error(`Failed to connect to database: ${err.message}`));
                return;
            }
        });

        // Create migrations table to track applied migrations
        db.run(`
            CREATE TABLE IF NOT EXISTS migrations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                filename TEXT NOT NULL UNIQUE,
                applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        `, (err) => {
            if (err) {
                reject(new Error(`Failed to create migrations table: ${err.message}`));
                return;
            }

            // Check if initial schema migration has been applied
            db.get(
                "SELECT filename FROM migrations WHERE filename = ?",
                ['001_initial_schema.sql'],
                (err, row) => {
                    if (err) {
                        reject(new Error(`Failed to check migrations: ${err.message}`));
                        return;
                    }

                    if (!row) {
                        // Apply initial schema migration
                        try {
                            const migrationSQL = readFileSync(
                                join(__dirname, '001_initial_schema.sql'),
                                'utf8'
                            );

                            db.exec(migrationSQL, (err) => {
                                if (err) {
                                    reject(new Error(`Failed to apply migration: ${err.message}`));
                                    return;
                                }

                                // Record the migration as applied
                                db.run(
                                    "INSERT INTO migrations (filename) VALUES (?)",
                                    ['001_initial_schema.sql'],
                                    (err) => {
                                        if (err) {
                                            reject(new Error(`Failed to record migration: ${err.message}`));
                                            return;
                                        }

                                        console.log('✅ Database migration completed successfully');
                                        db.close();
                                        resolve();
                                    }
                                );
                            });
                        } catch (fileErr) {
                            reject(new Error(`Failed to read migration file: ${fileErr.message}`));
                        }
                    } else {
                        console.log('✅ Database schema is up to date');
                        db.close();
                        resolve();
                    }
                }
            );
        });
    });
}

// Allow running migrations directly
if (import.meta.url === `file://${process.argv[1]}`) {
    const dbPath = process.argv[2] || join(process.cwd(), '../../db/database.db');
    runMigrations(dbPath)
        .then(() => {
            console.log('Migration completed successfully');
            process.exit(0);
        })
        .catch((err) => {
            console.error('Migration failed:', err.message);
            process.exit(1);
        });
}