import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { ReadStream } from 'node:fs';
import { computeFileChecksum, computeStringChecksum } from '@/utils/checksum';

vi.mock('node:fs');

describe('computeChecksum', () => {
  const mockContent = 'Hello checksum!';
  const expectedHash = crypto
    .createHash('sha256')
    .update(mockContent)
    .digest('hex');

  beforeEach(() => {
    vi.resetAllMocks();
  });

  describe('computeStringChecksum', () => {
    it('computes deterministic hash for given string', () => {
      const hash1 = computeStringChecksum(mockContent);
      const hash2 = computeStringChecksum(mockContent);
      expect(hash1).toBe(expectedHash);
      expect(hash1).toBe(hash2);
      expect(hash1).toHaveLength(64);
    });

    it('changes hash when content differs', () => {
      const hashA = computeStringChecksum('A');
      const hashB = computeStringChecksum('B');
      expect(hashA).not.toBe(hashB);
    });
  });

  describe('computeFileChecksum', () => {
    type SupportedEvents = 'data' | 'end' | 'error';
    type HandlerMap = Partial<
      Record<SupportedEvents, (arg?: Buffer | Error) => void>
    >;

    let handlers: HandlerMap;

    class MockReadStream {
      on(
        event: SupportedEvents,
        listener: (arg?: Buffer | Error) => void,
      ): this {
        handlers[event] = listener;
        return this;
      }
    }

    beforeEach(() => {
      handlers = {};
      const mockStream = new MockReadStream() as unknown as ReadStream;
      (fs.createReadStream as unknown as Mock).mockReturnValue(mockStream);
    });

    it('computes checksum by reading file stream', async () => {
      const checksumPromise = computeFileChecksum('/tmp/sample.txt');

      handlers['data']?.(Buffer.from(mockContent));
      handlers['end']?.();

      const result = await checksumPromise;
      expect(result).toBe(expectedHash);
      expect(fs.createReadStream).toHaveBeenCalledWith('/tmp/sample.txt');
    });

    it('rejects when stream emits error', async () => {
      const checksumPromise = computeFileChecksum('/tmp/fail.txt');
      handlers['error']?.(new Error('read fail'));
      await expect(checksumPromise).rejects.toThrow('read fail');
    });
  });
});
