import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import * as sqliteVec from 'sqlite-vec';
import { SqliteClientOptions } from './types';
import { MigrationManager } from './MigrationManager';
import { Logger } from 'pino';
import { DB_CONFIG } from '@/config/db.config';

export class SqliteClient {
  private db: Database.Database;
  private migrationManager: MigrationManager;

  constructor(
    private opts: SqliteClientOptions,
    private logger: Logger,
  ) {
    const filePath = this.opts.file ?? DB_CONFIG.defaultFile;
    const dir = path.dirname(filePath);

    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    this.db = new Database(filePath, {
      readonly: !!opts.readOnly,
      fileMustExist: false,
    });

    this.configurePragmas();
    this.loadExtensions();

    this.migrationManager = new MigrationManager(
      this.db,
      opts.migrationsDir ?? DB_CONFIG.migrationsDir,
      this.logger,
    );

    this.migrationManager.runPendingMigrations();
  }

  private configurePragmas(): void {
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('foreign_keys = ON');
    this.db.pragma('synchronous = NORMAL');
    this.db.defaultSafeIntegers(true);
  }

  private loadExtensions(): void {
    sqliteVec.load(this.db);
  }

  public getConnection(): Database.Database {
    return this.db;
  }

  public close(): void {
    this.db.close();
  }
}
