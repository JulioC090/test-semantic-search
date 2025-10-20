import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { SqliteClient } from '@/infra/db/SqliteClient';
import { createLogger } from '@/infra/logger/createLogger';
import type { Logger } from 'pino';

vi.mock('@/infra/db/SqliteClient', () => ({
  SqliteClient: vi.fn(),
}));

vi.mock('@/infra/logger/createLogger', () => ({
  createLogger: vi.fn(),
}));

describe('createSqliteClient', () => {
  let mockLogger: Logger;
  let mockClient: SqliteClient;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();

    mockLogger = { info: vi.fn() } as unknown as Logger;
    mockClient = {} as SqliteClient;

    (createLogger as Mock).mockReturnValue(mockLogger);
    (SqliteClient as Mock).mockImplementation(() => mockClient);
  });

  it('creates a new SqliteClient only once', async () => {
    const { createSqliteClient } = await import(
      '@/infra/db/createSqliteClient'
    );

    const firstInstance = createSqliteClient({ file: '/fake/path.sqlite' });
    const secondInstance = createSqliteClient({ file: '/ignored/path.sqlite' });

    expect(createLogger).toHaveBeenCalledWith('sqlite');
    expect(SqliteClient).toHaveBeenCalledTimes(1);
    expect(SqliteClient).toHaveBeenCalledWith(
      { file: '/fake/path.sqlite' },
      mockLogger,
    );
    expect(secondInstance).toBe(firstInstance);
  });

  it('returns the same instance on subsequent calls without opts', async () => {
    const { createSqliteClient } = await import(
      '@/infra/db/createSqliteClient'
    );

    const instanceA = createSqliteClient();
    const instanceB = createSqliteClient();

    expect(SqliteClient).toHaveBeenCalledTimes(1);
    expect(instanceA).toBe(instanceB);
  });

  it('initializes with empty options when none provided', async () => {
    const { createSqliteClient } = await import(
      '@/infra/db/createSqliteClient'
    );

    createSqliteClient();

    expect(SqliteClient).toHaveBeenCalledWith({}, mockLogger);
  });
});
