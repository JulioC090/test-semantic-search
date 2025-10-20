import fs from 'node:fs';
import path from 'node:path';
import { Database } from 'better-sqlite3';
import { Logger } from 'pino';

type Migration = {
  id: number;
  name: string;
  applied_at: string;
};

export class MigrationManager {
  constructor(
    private db: Database,
    private migrationsDir: string,
    private logger: Logger,
  ) {
    this.ensureMigrationsTable();
  }

  private ensureMigrationsTable() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL,
        applied_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);
  }

  public runPendingMigrations(): void {
    const files = fs
      .readdirSync(this.migrationsDir)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    const migrations = this.db
      .prepare('SELECT name FROM schema_migrations')
      .all() as Array<Migration>;

    const applied = new Set(migrations.map((r: Migration) => r.name));

    for (const file of files) {
      if (applied.has(file)) {
        this.logger.debug({ file }, 'Migration already applied, skipping.');
        continue;
      }

      const filePath = path.join(this.migrationsDir, file);
      const sql = fs.readFileSync(filePath, 'utf8').trim();
      if (!sql) continue;

      this.logger.info({ file }, 'Running migration...');
      this.db.exec(sql);

      this.db
        .prepare('INSERT INTO schema_migrations (name) VALUES (?)')
        .run(file);
    }

    this.logger.info('All pending migrations applied.');
  }
}
