import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { LOGGER_CONFIG } from '@/config/logger.config';
import { TransportTargetOptions } from 'pino';

vi.mock('node:fs');

describe('getSharedFileTransport', () => {
  let getSharedFileTransport: (
    level: string,
  ) => TransportTargetOptions | undefined;
  let getSharedLogFilePath: () => string | undefined;

  const originalConfig = { ...LOGGER_CONFIG };

  beforeEach(async () => {
    vi.resetModules();
    vi.clearAllMocks();
    LOGGER_CONFIG.logDir = path.join('var', 'log');
    vi.doMock('@/config/logger.config', () => ({ LOGGER_CONFIG }));

    const mod = await import('@/infra/logger/fileTransport');
    getSharedFileTransport = mod.getSharedFileTransport;
    getSharedLogFilePath = mod.getSharedLogFilePath;
  });

  afterEach(() => {
    Object.assign(LOGGER_CONFIG, originalConfig);
  });

  it('creates a transport with proper path and level', () => {
    const mkdirSpy = vi.spyOn(fs, 'mkdirSync');
    const transport = getSharedFileTransport('info');

    expect(transport?.level).toBe('info');
    expect(transport?.target).toBe('pino/file');
    expect(mkdirSpy).toHaveBeenCalledTimes(1);

    const callArg = mkdirSpy.mock.calls[0][0] as string;
    expect(callArg.replace(/\\/g, '/')).toMatch(/var\/log$/);
  });

  it('returns same instance on subsequent calls', () => {
    const first = getSharedFileTransport('info');
    const second = getSharedFileTransport('debug');
    expect(second).toBe(first);
  });

  it('returns undefined when LOGGER_CONFIG.logDir is falsy', () => {
    LOGGER_CONFIG.logDir = '';
    const result = getSharedFileTransport('info');
    expect(result).toBeUndefined();
  });

  it('creates timestamped log filename', () => {
    const mkdirSpy = vi.spyOn(fs, 'mkdirSync');
    const transport = getSharedFileTransport('debug');

    expect(mkdirSpy).toHaveBeenCalledOnce();

    const dest = transport?.options!.destination;
    expect(dest).toMatch(/app-\d{4}-\d{2}-\d{2}T/);
    expect(dest.endsWith('.log')).toBe(true);
  });

  it('stores log file path for retrieval', () => {
    getSharedFileTransport('info');
    const pathResult = getSharedLogFilePath();
    expect(pathResult).toContain('app-');
    expect(pathResult).toMatch(/\.log$/);
  });
});
