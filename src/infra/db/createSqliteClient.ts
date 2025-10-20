import { createLogger } from '@/infra/logger/createLogger';
import { SqliteClient } from './SqliteClient';
import { SqliteClientOptions } from './types';

let singleton: SqliteClient | null = null;

export function createSqliteClient(opts?: SqliteClientOptions): SqliteClient {
  if (!singleton) {
    const logger = createLogger('sqlite');
    singleton = new SqliteClient(opts ?? {}, logger);
  }
  return singleton;
}
