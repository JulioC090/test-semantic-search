import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Embedding } from '@/domain/entities/Embedding';
import fc from 'fast-check';
import { expectImmutable } from '@/tests/helpers/expectImmutable';
import {
  baseEmbeddingProps,
  createEmbedding,
} from '@/tests/fixtures/embeddingFixture';

const ERRORS = {
  CHUNK_ID_INVALID: /Embedding.chunkId must be a positive integer/,
  VECTOR_EMPTY: /Embedding.vector must be a non-empty array/,
  VECTOR_INVALID: /Embedding.vector must contain only numbers/,
  RECONSTITUTE_ID_REQUIRED: /Reconstitute requires id to be provided/,
};

describe('Embedding Entity', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-01-01T00:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('Creation', () => {
    it('creates valid embedding with defaults', () => {
      const emb = createEmbedding();
      expect(emb).toBeInstanceOf(Embedding);
      expect(emb.chunkId).toBe(1);
      expect(emb.vector).toEqual([1, 2, 3]);
      expect(emb.sourceType).toBe('content');
      expectImmutable(emb);
    });

    it('accepts custom sourceType', () => {
      const emb = createEmbedding({ sourceType: 'metadata' });
      expect(emb.sourceType).toBe('metadata');
    });

    it.each([
      [{ chunkId: 0 }, ERRORS.CHUNK_ID_INVALID],
      [{ chunkId: -5 }, ERRORS.CHUNK_ID_INVALID],
      [{ vector: [] }, ERRORS.VECTOR_EMPTY],
      [{ vector: [1, 'x'] }, ERRORS.VECTOR_INVALID],
    ])('validates invariants: %o', (patch, regex) => {
      expect(() => createEmbedding(patch)).toThrow(regex);
    });
  });

  describe('Normalization', () => {
    it('produces new instance with normalized vector', () => {
      const original = createEmbedding({ vector: [3, 4] });
      vi.advanceTimersByTime(500);
      const normalized = original.normalize();
      const normLength = Math.sqrt(
        normalized.vector.reduce((s, v) => s + v * v, 0),
      );

      expect(normLength).toBeCloseTo(1, 5);
      expect(normalized).not.toBe(original);
      expectImmutable(normalized);
    });

    it('returns same instance when norm is zero', () => {
      const zeroEmb = createEmbedding({ vector: [0, 0, 0] });
      const same = zeroEmb.normalize();
      expect(same).toBe(zeroEmb);
    });
  });

  describe('Reconstitution', () => {
    it('restores from persisted data', () => {
      const emb = Embedding.reconstitute({ ...baseEmbeddingProps, id: 99 });
      expect(emb.id).toBe(99);
      expect(emb.chunkId).toBe(1);
    });

    it('requires id for reconstitution', () => {
      expect(() => Embedding.reconstitute(baseEmbeddingProps)).toThrow(
        ERRORS.RECONSTITUTE_ID_REQUIRED,
      );
    });
  });

  describe('Serialization', () => {
    it('serializes to primitives', () => {
      const emb = createEmbedding({ id: 50, sourceType: 'meta' });
      const obj = emb.toPrimitives();

      expect(obj).toMatchObject({
        id: 50,
        chunkId: 1,
        vector: [1, 2, 3],
        sourceType: 'meta',
      });
    });

    it('ensures round-trip consistency', () => {
      const original = createEmbedding({ id: 77 });
      const restored = Embedding.reconstitute(original.toPrimitives());
      expect(restored.toPrimitives()).toMatchObject(original.toPrimitives());
    });

    it('produces deep copies', () => {
      const emb = createEmbedding();
      const copy = emb.toPrimitives();
      copy.vector[0] = 999;
      expect(emb.vector[0]).toBe(1);
    });
  });

  describe('Property-based validation', () => {
    it('creates valid embeddings for arbitrary numeric vectors', () => {
      fc.assert(
        fc.property(
          fc.record({
            chunkId: fc.integer({ min: 1, max: 1000 }),
            vector: fc.array(
              fc.double({ noNaN: true, noDefaultInfinity: true }),
              {
                minLength: 1,
                maxLength: 50,
              },
            ),
          }),
          (props) => {
            const emb = Embedding.create(props);
            expect(emb.chunkId).toBeGreaterThan(0);
            expect(emb.vector.length).toBeGreaterThan(0);
          },
        ),
      );
    });
  });
});
