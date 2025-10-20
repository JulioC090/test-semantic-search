import { LOGGER_CONFIG } from '@/config/logger.config';
import pino, { TransportTargetOptions } from 'pino';
import { getSharedFileTransport } from './fileTransport.js';

export function createLogger(name: string) {
  const level = process.env.LOG_LEVEL || 'info';

  const targets: Array<TransportTargetOptions> = [];

  if (LOGGER_CONFIG.verbose) {
    targets.push({
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'SYS:standard',
        ignore: 'pid,hostname',
      },
      level,
    });
  }

  const fileTransport = getSharedFileTransport(level);
  if (fileTransport) targets.push(fileTransport);

  const transport = targets.length ? pino.transport({ targets }) : undefined;

  return pino({ name, level }, transport);
}
