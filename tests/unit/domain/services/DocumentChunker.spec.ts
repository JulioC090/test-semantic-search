import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DocumentChunker } from '@/domain/services/DocumentChunker';
import { DocumentChunkMetaFactory } from '@/domain/factories/DocumentChunkMetaFactory';
import { createMeta } from '@/tests/fixtures/documentChunkMetaFixture';
import { DocumentChunkMeta } from '@/domain/entities/DocumentChunkMeta';

describe('DocumentChunker', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('splits content into chunks with correct metadata', () => {
    const factorySpy = vi
      .spyOn(DocumentChunkMetaFactory, 'fromContent')
      .mockImplementation((content, opts) => createMeta({ ...opts, content }));

    const content = ['A', 'B', 'C', 'D', 'E'].join('\n');
    const result = DocumentChunker.split(content, 2, 42);

    expect(factorySpy).toHaveBeenCalledTimes(3);
    expect(result).toHaveLength(3);

    expect(result[0]).toMatchObject({
      documentId: 42,
      chunkIndex: 0,
      startLine: 1,
      endLine: 2,
      content: 'A\nB',
    });

    expect(result[1]).toMatchObject({
      chunkIndex: 1,
      startLine: 3,
      endLine: 4,
      content: 'C\nD',
    });

    expect(result[2]).toMatchObject({
      chunkIndex: 2,
      startLine: 5,
      endLine: 6,
      content: 'E',
    });
  });

  it('returns empty array when given empty content', () => {
    const result = DocumentChunker.split('', 3, 99);
    expect(result).toEqual([]);
  });

  it('handles chunkSize larger than total lines', () => {
    const factorySpy = vi
      .spyOn(DocumentChunkMetaFactory, 'fromContent')
      .mockImplementation((content, opts) => createMeta({ ...opts, content }));

    const content = ['x', 'y', 'z'].join('\n');
    const result = DocumentChunker.split(content, 10, 1);

    expect(factorySpy).toHaveBeenCalledTimes(1);
    expect(result[0]).toMatchObject({
      content: 'x\ny\nz',
      documentId: 1,
      startLine: 1,
      endLine: 10,
    });
  });

  it('assigns null documentId when not provided', () => {
    const spy = vi
      .spyOn(DocumentChunkMetaFactory, 'fromContent')
      .mockImplementation((content, opts) => createMeta({ ...opts, content }));

    DocumentChunker.split('foo\nbar', 1);
    expect(spy).toHaveBeenCalledWith(
      'foo',
      expect.objectContaining({ documentId: null }),
    );
  });

  it('ensures deterministic chunking for identical input', () => {
    const input = ['a', 'b', 'c', 'd'].join('\n');
    const first = DocumentChunker.split(input, 2);
    const second = DocumentChunker.split(input, 2);

    const relevant = (chunks: DocumentChunkMeta[]) =>
      chunks.map((c) => ({
        content: c.content,
        contentChecksum: c.contentChecksum,
        startLine: c.startLine,
        endLine: c.endLine,
        chunkIndex: c.chunkIndex,
        documentId: c.documentId,
      }));

    expect(relevant(first)).toEqual(relevant(second));
  });
});
