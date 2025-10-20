import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { LOGGER_CONFIG } from '@/config/logger.config';
import pino from 'pino';
import { getSharedFileTransport } from '@/infra/logger/fileTransport';
import { createLogger } from '@/infra/logger/createLogger';

vi.mock('pino');
vi.mock('@/infra/logger/fileTransport', () => ({
  getSharedFileTransport: vi.fn(),
}));

describe('createLogger', () => {
  const mockTransport = vi.fn();
  const mockPinoInstance = { info: vi.fn(), error: vi.fn() };

  beforeEach(() => {
    vi.resetAllMocks();
    (pino as unknown as Mock).mockReturnValue(mockPinoInstance);
    (pino.transport as unknown as Mock).mockImplementation(mockTransport);
    delete process.env.LOG_LEVEL;
  });

  it('creates logger with pretty transport when verbose is true', () => {
    (getSharedFileTransport as Mock).mockReturnValue(undefined);
    LOGGER_CONFIG.verbose = true;

    createLogger('TestLogger');

    expect(pino.transport).toHaveBeenCalledWith({
      targets: expect.arrayContaining([
        expect.objectContaining({
          target: 'pino-pretty',
          options: expect.objectContaining({
            colorize: true,
            translateTime: 'SYS:standard',
          }),
        }),
      ]),
    });
    expect(pino).toHaveBeenCalledWith(
      { name: 'TestLogger', level: 'info' },
      undefined,
    );
  });

  it('creates logger with file transport when available', () => {
    LOGGER_CONFIG.verbose = false;
    const fakeFileTransport = { target: 'pino/file', level: 'debug' };
    (getSharedFileTransport as Mock).mockReturnValue(fakeFileTransport);

    createLogger('WithFile');

    expect(pino.transport).toHaveBeenCalledWith({
      targets: [fakeFileTransport],
    });
  });

  it('creates logger without transport when no targets', () => {
    LOGGER_CONFIG.verbose = false;
    (getSharedFileTransport as Mock).mockReturnValue(undefined);

    createLogger('Simple');

    expect(pino).toHaveBeenCalledWith(
      { name: 'Simple', level: 'info' },
      undefined,
    );
  });

  it('respects LOG_LEVEL from environment', () => {
    process.env.LOG_LEVEL = 'debug';
    (getSharedFileTransport as Mock).mockReturnValue(undefined);
    LOGGER_CONFIG.verbose = false;

    createLogger('EnvLogger');

    expect(pino).toHaveBeenCalledWith(
      { name: 'EnvLogger', level: 'debug' },
      undefined,
    );
  });
});
