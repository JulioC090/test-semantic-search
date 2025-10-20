import { describe, it, beforeEach, expect, vi, Mock } from 'vitest';
import { SqliteClient } from '@/infra/db/SqliteClient';
import { MigrationManager } from '@/infra/db/MigrationManager';
import { Logger } from 'pino';
import Database from 'better-sqlite3';
import * as sqliteVec from 'sqlite-vec';
import { DB_CONFIG } from '@/config/db.config';

vi.mock('better-sqlite3');
vi.mock('node:fs', () => {
  const existsSync = vi.fn();
  const mkdirSync = vi.fn();
  return { default: { existsSync, mkdirSync }, existsSync, mkdirSync };
});

vi.mock('node:path', async () => {
  const actual = await vi.importActual<typeof import('node:path')>('node:path');
  return {
    ...actual,
    dirname: vi.fn(() => '/fake/dir'),
  };
});

vi.mock('sqlite-vec', () => ({ load: vi.fn() }));
vi.mock('@/infra/db/MigrationManager', () => ({
  MigrationManager: vi.fn().mockImplementation(() => ({
    runPendingMigrations: vi.fn(),
  })),
}));
vi.mock('@/config/db.config', () => ({
  DB_CONFIG: {
    defaultFile: '/fake/db.sqlite',
    migrationsDir: '/fake/migrations',
  },
}));

describe('SqliteClient', () => {
  let fs: typeof import('node:fs');
  let mockDb: ReturnType<typeof Database>;
  let logger: Logger;
  let migrationManager: { runPendingMigrations: Mock };

  beforeEach(async () => {
    vi.clearAllMocks();
    fs = await import('node:fs');

    mockDb = {
      pragma: vi.fn(),
      defaultSafeIntegers: vi.fn(),
      close: vi.fn(),
    } as unknown as ReturnType<typeof Database>;

    (Database as unknown as Mock).mockImplementation(() => mockDb);

    migrationManager = { runPendingMigrations: vi.fn() };
    (MigrationManager as unknown as Mock).mockImplementation(
      () => migrationManager,
    );

    logger = {
      info: vi.fn(),
      debug: vi.fn(),
      error: vi.fn(),
      warn: vi.fn(),
      fatal: vi.fn(),
      trace: vi.fn(),
      level: 'info',
      child: vi.fn(),
    } as unknown as Logger;
  });

  it('creates directory and initializes database when it does not exist', () => {
    (fs.existsSync as Mock).mockReturnValue(false);

    const client = new SqliteClient({ file: '/fake/db.sqlite' }, logger);

    expect(fs.existsSync).toHaveBeenCalledWith('/fake');
    expect(fs.mkdirSync).toHaveBeenCalledWith('/fake', { recursive: true });
    expect(Database).toHaveBeenCalledWith('/fake/db.sqlite', {
      readonly: false,
      fileMustExist: false,
    });
    expect(sqliteVec.load).toHaveBeenCalledWith(expect.anything());
    expect(MigrationManager).toHaveBeenCalledWith(
      expect.anything(),
      DB_CONFIG.migrationsDir,
      logger,
    );
    expect(migrationManager.runPendingMigrations).toHaveBeenCalled();
    expect(client.getConnection()).toBeDefined();
  });

  it('uses DB_CONFIG.defaultFile when no file path is provided', () => {
    (fs.existsSync as Mock).mockReturnValue(true);

    new SqliteClient({}, logger);

    expect(Database).toHaveBeenCalledWith(DB_CONFIG.defaultFile, {
      readonly: false,
      fileMustExist: false,
    });
  });

  it('does not recreate directory when it already exists', () => {
    (fs.existsSync as Mock).mockReturnValue(true);

    new SqliteClient({ file: '/fake/db.sqlite' }, logger);

    expect(fs.mkdirSync).not.toHaveBeenCalled();
  });

  it('applies database pragmas correctly', () => {
    (fs.existsSync as Mock).mockReturnValue(true);

    new SqliteClient({ file: '/fake/db.sqlite' }, logger);

    expect(mockDb.pragma).toHaveBeenCalledWith('journal_mode = WAL');
    expect(mockDb.pragma).toHaveBeenCalledWith('foreign_keys = ON');
    expect(mockDb.pragma).toHaveBeenCalledWith('synchronous = NORMAL');
    expect(mockDb.defaultSafeIntegers).toHaveBeenCalledWith(true);
  });

  it('respects readOnly flag during initialization', () => {
    (fs.existsSync as Mock).mockReturnValue(true);

    new SqliteClient({ file: '/fake/db.sqlite', readOnly: true }, logger);

    expect(Database).toHaveBeenCalledWith('/fake/db.sqlite', {
      readonly: true,
      fileMustExist: false,
    });
  });

  it('closes database connection properly', () => {
    (fs.existsSync as Mock).mockReturnValue(true);

    const client = new SqliteClient({ file: '/fake/db.sqlite' }, logger);
    client.close();

    expect(mockDb.close).toHaveBeenCalled();
  });
});
