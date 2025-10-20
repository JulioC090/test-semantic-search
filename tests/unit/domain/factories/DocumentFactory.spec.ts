import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { DocumentFactory } from '@/domain/factories/DocumentFactory';
import { Document } from '@/domain/entities/Document';
import { computeFileChecksum } from '@/utils/checksum';

vi.mock('node:fs');
vi.mock('@/utils/checksum', () => ({
  computeFileChecksum: vi.fn(),
}));

describe('DocumentFactory', () => {
  const mockFilePath = '/tmp/example.txt';
  const mockStats = { size: 1024 } as fs.Stats;
  const mockChecksum = 'abc123';

  beforeEach(() => {
    vi.resetAllMocks();

    (fs.existsSync as Mock).mockReturnValue(true);
    (fs.statSync as Mock).mockReturnValue(mockStats);
    (computeFileChecksum as Mock).mockResolvedValue(mockChecksum);
  });

  it('creates a Document from existing file', async () => {
    const result = await DocumentFactory.fromFile(mockFilePath);

    expect(result).toBeInstanceOf(Document);
    expect(result.path).toBe(mockFilePath);
    expect(result.title).toBe(path.basename(mockFilePath));
    expect(result.checksum).toBe(mockChecksum);
    expect(result.sizeBytes).toBe(mockStats.size);

    expect(fs.existsSync).toHaveBeenCalledWith(mockFilePath);
    expect(fs.statSync).toHaveBeenCalledWith(mockFilePath);
    expect(computeFileChecksum).toHaveBeenCalledWith(mockFilePath);
  });

  it('throws error when file does not exist', async () => {
    (fs.existsSync as Mock).mockReturnValue(false);

    await expect(DocumentFactory.fromFile(mockFilePath)).rejects.toThrow(
      /File not found/,
    );

    expect(fs.statSync).not.toHaveBeenCalled();
    expect(computeFileChecksum).not.toHaveBeenCalled();
  });

  it('propagates checksum computation errors', async () => {
    (computeFileChecksum as Mock).mockRejectedValue(new Error('checksum fail'));

    await expect(DocumentFactory.fromFile(mockFilePath)).rejects.toThrow(
      /checksum fail/,
    );
  });
});
