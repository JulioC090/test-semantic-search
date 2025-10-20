import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import {
  DocumentChunkingService,
  DefaultChunkStrategy,
} from '@/domain/services/DocumentChunkingService';
import { DocumentChunker } from '@/domain/services/DocumentChunker';
import { DocumentChunkMeta } from '@/domain/entities/DocumentChunkMeta';
import { createDoc } from '@/tests/fixtures/documentFixture';
import { createMeta } from '@/tests/fixtures/documentChunkMetaFixture';

vi.mock('node:fs');

describe('DocumentChunkingService', () => {
  const fakeContent = ['line1', 'line2', 'line3', 'line4'].join('\n');
  const mockChunks = [
    createMeta({ content: 'line1\nline2', chunkIndex: 0 }),
    createMeta({ content: 'line3\nline4', chunkIndex: 1 }),
  ];

  beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-01-01T00:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('reads document content and delegates split to the strategy', () => {
    const strategy = { split: vi.fn().mockReturnValue(mockChunks) };
    const service = new DocumentChunkingService(strategy);

    const doc = createDoc({ id: 99, path: '/tmp/doc.txt' });
    vi.mocked(fs.readFileSync).mockReturnValue(fakeContent);

    const result = service.splitDocument(doc, 2);

    expect(fs.readFileSync).toHaveBeenCalledWith('/tmp/doc.txt', 'utf8');
    expect(strategy.split).toHaveBeenCalledWith(fakeContent, 2, 99);
    expect(result).toEqual(mockChunks);
  });

  it('uses DefaultChunkStrategy by default', () => {
    const spy = vi.spyOn(DocumentChunker, 'split').mockReturnValue(mockChunks);

    const service = new DocumentChunkingService();
    vi.mocked(fs.readFileSync).mockReturnValue(fakeContent);

    const doc = createDoc({ id: 1, path: '/tmp/sample.txt' });
    const result = service.splitDocument(doc, 2);

    expect(spy).toHaveBeenCalledWith(fakeContent, 2, 1);
    expect(result).toEqual(mockChunks);
  });

  it('throws if fs.readFileSync fails', () => {
    vi.mocked(fs.readFileSync).mockImplementation(() => {
      throw new Error('File not found');
    });

    const service = new DocumentChunkingService();
    const doc = createDoc({ id: 1, path: '/invalid/path.txt' });

    expect(() => service.splitDocument(doc, 2)).toThrow('File not found');
  });

  it('produces valid DocumentChunkMeta objects when using default strategy', () => {
    vi.mocked(fs.readFileSync).mockReturnValue(fakeContent);

    const spy = vi.spyOn(DocumentChunker, 'split').mockReturnValue(mockChunks);

    const service = new DocumentChunkingService(new DefaultChunkStrategy());
    const doc = createDoc({ id: 42 });

    const result = service.splitDocument(doc, 2);

    expect(result.every((c) => c instanceof DocumentChunkMeta)).toBe(true);
    expect(spy).toHaveBeenCalledOnce();
  });

  it('passes the correct documentId to the strategy', () => {
    const strategy = { split: vi.fn().mockReturnValue(mockChunks) };
    const doc = createDoc({ id: 777 });
    const service = new DocumentChunkingService(strategy);

    vi.mocked(fs.readFileSync).mockReturnValue(fakeContent);
    service.splitDocument(doc, 3);

    const call = strategy.split.mock.calls[0];
    expect(call[2]).toBe(777);
  });
});
