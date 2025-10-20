import { describe, it, beforeEach, expect, vi, Mock } from 'vitest';
import { MigrationManager } from '@/infra/db/MigrationManager';
import { Logger } from 'pino';
import { Database } from 'better-sqlite3';

vi.mock('node:fs', () => {
  const readdirSync = vi.fn();
  const readFileSync = vi.fn();
  return { default: { readdirSync, readFileSync }, readdirSync, readFileSync };
});

vi.mock('node:path', async () => {
  const actual = await vi.importActual<typeof import('node:path')>('node:path');
  return {
    ...actual,
    join: vi.fn((...args: string[]) => actual.join(...args)),
  };
});

describe('MigrationManager', () => {
  let mockDb: { exec: Mock; prepare: Mock };
  let mockLogger: Logger;
  let manager: MigrationManager;
  let fs: typeof import('node:fs');

  beforeEach(async () => {
    vi.clearAllMocks();
    fs = await import('node:fs');

    mockDb = {
      exec: vi.fn(),
      prepare: vi.fn().mockReturnValue({
        all: vi.fn().mockReturnValue([]),
        run: vi.fn(),
      }),
    };

    mockLogger = {
      info: vi.fn(),
      debug: vi.fn(),
      error: vi.fn(),
      warn: vi.fn(),
      fatal: vi.fn(),
      trace: vi.fn(),
      level: 'info',
      child: vi.fn(),
    } as unknown as Logger;

    manager = new MigrationManager(
      mockDb as unknown as Database,
      '/fake/dir',
      mockLogger,
    );
  });

  it('applies new .sql migrations and logs progress', () => {
    (fs.readdirSync as Mock).mockReturnValue([
      '001_init.sql',
      '002_add_table.sql',
    ]);
    (fs.readFileSync as Mock).mockReturnValue('CREATE TABLE test;');
    (mockDb.prepare as Mock).mockReturnValue({
      all: vi.fn().mockReturnValue([]),
      run: vi.fn(),
    });

    manager.runPendingMigrations();

    expect(fs.readdirSync).toHaveBeenCalledWith('/fake/dir');
    expect(fs.readFileSync).toHaveBeenCalledTimes(2);
    expect(mockDb.exec).toHaveBeenCalledWith(
      expect.stringContaining('CREATE TABLE'),
    );
    expect(mockLogger.info).toHaveBeenCalledWith(
      'All pending migrations applied.',
    );
  });

  it('skips already applied migrations', () => {
    (fs.readdirSync as Mock).mockReturnValue(['001_init.sql']);
    (fs.readFileSync as Mock).mockReturnValue('CREATE TABLE test;');
    (mockDb.prepare as Mock).mockReturnValueOnce({
      all: vi.fn().mockReturnValue([{ name: '001_init.sql' }]),
    });

    manager.runPendingMigrations();

    expect(mockLogger.debug).toHaveBeenCalledWith(
      { file: '001_init.sql' },
      'Migration already applied, skipping.',
    );
  });

  it('ignores empty SQL files', () => {
    (fs.readdirSync as Mock).mockReturnValue(['003_empty.sql']);
    (fs.readFileSync as Mock).mockReturnValue(' ');
    (mockDb.exec as Mock).mockClear();

    manager.runPendingMigrations();

    expect(mockDb.exec).not.toHaveBeenCalled();
    expect(mockLogger.info).toHaveBeenCalledWith(
      'All pending migrations applied.',
    );
  });
});
