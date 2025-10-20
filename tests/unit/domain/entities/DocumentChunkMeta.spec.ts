import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { DocumentChunkMeta } from '@/domain/entities/DocumentChunkMeta';
import fc from 'fast-check';
import { expectImmutable } from '@/tests/helpers/expectImmutable';
import { nonBlankString } from '@/tests/helpers/nonBlankString';
import {
  baseChunkProps,
  createMeta,
} from '@/tests/fixtures/documentChunkMetaFixture';

vi.mock('@/utils/checksum', () => ({
  computeStringChecksum: vi.fn((s: string) => `chk-${s.trim()}`),
}));

const ERRORS = {
  DOC_ID_INVALID: /DocumentChunkMeta.documentId must be integer > 0/,
  CHUNK_INDEX_INVALID: /DocumentChunkMeta.chunkIndex must be integer >= 0/,
  CONTENT_REQUIRED: /DocumentChunkMeta.content is required/,
  TOKEN_COUNT_INVALID: /DocumentChunkMeta.tokenCount must be integer >= 0/,
};

describe('DocumentChunkMeta Entity', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-01-01T00:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('Creation', () => {
    it('creates normalized metadata with defaults', () => {
      const meta = createMeta();
      expect(meta).toBeInstanceOf(DocumentChunkMeta);
      expect(meta.documentId).toBe(1);
      expect(meta.chunkIndex).toBe(0);
      expect(meta.content).toBe('Hello world');
      expect(meta.tokenCount).toBe(2);
      expect(meta.contentChecksum).toBe('chk-Hello world');
      expect(meta.createdAt).toBeInstanceOf(Date);
      expectImmutable(meta);
    });

    it('exposes optional positional fields correctly', () => {
      const meta = createMeta({
        startLine: 10,
        startCol: 5,
        endLine: 20,
        endCol: 15,
      });

      expect(meta.startLine).toBe(10);
      expect(meta.startCol).toBe(5);
      expect(meta.endLine).toBe(20);
      expect(meta.endCol).toBe(15);
    });

    it('defaults positional fields to null when not provided', () => {
      const meta = createMeta();
      expect(meta.startLine).toBeNull();
      expect(meta.startCol).toBeNull();
      expect(meta.endLine).toBeNull();
      expect(meta.endCol).toBeNull();
    });

    it.each([
      [{ documentId: 1.2 }, ERRORS.DOC_ID_INVALID],
      [{ chunkIndex: -1 }, ERRORS.CHUNK_INDEX_INVALID],
      [{ chunkIndex: 2.5 }, ERRORS.CHUNK_INDEX_INVALID],
      [{ content: '' }, ERRORS.CONTENT_REQUIRED],
      [{ content: '   ' }, ERRORS.CONTENT_REQUIRED],
      [{ tokenCount: -1 }, ERRORS.TOKEN_COUNT_INVALID],
      [{ tokenCount: 3.14 }, ERRORS.TOKEN_COUNT_INVALID],
    ])('validates invariants: %o', (patch, regex) => {
      expect(() => createMeta(patch)).toThrow(regex);
    });
  });

  describe('Updates', () => {
    it('creates a new instance when content changes', () => {
      const original = createMeta({ content: 'Alpha' });
      vi.advanceTimersByTime(1000);
      const updated = original.withUpdatedContent(' Beta test ');
      expect(updated.content).toBe('Beta test');
      expect(updated.tokenCount).toBe(2);
      expect(updated.contentChecksum).toBe('chk-Beta test');
      expect(updated.createdAt.getTime()).toBeGreaterThan(
        original.createdAt.getTime(),
      );
      expectImmutable(updated);
    });
  });

  describe('Reconstitution', () => {
    it('restores persisted chunk with id', () => {
      const meta = DocumentChunkMeta.reconstitute({
        ...baseChunkProps,
        id: 10,
      });
      expect(meta.id).toBe(10);
      expect(meta.documentId).toBe(1);
    });

    it('requires id for reconstitution', () => {
      expect(() => DocumentChunkMeta.reconstitute(baseChunkProps)).toThrow(
        /id/,
      );
    });
  });

  describe('Serialization', () => {
    it('serializes to primitives and preserves snapshot', () => {
      const meta = createMeta({ id: 77, tokenCount: 9 });
      const obj = meta.toPrimitives();
      expect(obj).toMatchObject({
        id: 77,
        documentId: 1,
        chunkIndex: 0,
        tokenCount: 9,
        content: 'Hello world',
      });
    });

    it('ensures round-trip consistency', () => {
      const original = createMeta({ id: 5, tokenCount: 3 });
      const restored = DocumentChunkMeta.reconstitute(original.toPrimitives());
      expect(restored.toPrimitives()).toMatchObject(original.toPrimitives());
    });

    it('produces deep copies', () => {
      const meta = createMeta();
      const copy = meta.toPrimitives();
      copy.content = 'Modified';
      expect(meta.content).not.toBe('Modified');
    });
  });

  describe('Property-based validation', () => {
    it('creates valid chunks for non-empty content', () => {
      fc.assert(
        fc.property(
          fc.record({
            documentId: fc.integer({ min: 1, max: 1000 }),
            chunkIndex: fc.nat(),
            content: nonBlankString,
            tokenCount: fc.nat(),
          }),
          (props) => {
            const meta = DocumentChunkMeta.create(props);
            expect(meta.documentId).toBeGreaterThanOrEqual(1);
            expect(meta.chunkIndex).toBeGreaterThanOrEqual(0);
            expect(meta.tokenCount).toBeGreaterThanOrEqual(0);
          },
        ),
      );
    });
  });
});
