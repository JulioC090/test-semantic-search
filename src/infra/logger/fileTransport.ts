import { LOGGER_CONFIG } from '@/config/logger.config';
import fs from 'node:fs';
import path from 'node:path';
import { TransportTargetOptions } from 'pino';

let sharedFileTransport: TransportTargetOptions | undefined;
let sharedLogFilePath: string | undefined;

export function getSharedFileTransport(
  level: string,
): TransportTargetOptions | undefined {
  if (!LOGGER_CONFIG.logDir) return undefined;

  if (!sharedFileTransport) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = `app-${timestamp}.log`;
    const logPath = path.resolve(LOGGER_CONFIG.logDir, fileName);

    fs.mkdirSync(path.dirname(logPath), { recursive: true });

    sharedLogFilePath = logPath;
    sharedFileTransport = {
      target: 'pino/file',
      options: { destination: logPath, mkdir: true },
      level,
    };
  }

  return sharedFileTransport;
}

export function getSharedLogFilePath() {
  return sharedLogFilePath;
}
