import path from 'node:path';

export const DB_CONFIG = {
  defaultFile: path.join(process.cwd(), 'data.sqlite'),
  migrationsDir: path.join(__dirname, '../../migrations'),
};
