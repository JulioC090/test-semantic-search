import { describe, it, expect, vi } from 'vitest';
import { validateEmbedding } from '@/utils/validateEmbedding';

vi.mock('@/config/embeddings.config', () => ({
  EMBEDDING_CONFIG: { dimensions: 3 },
}));

describe('validateEmbedding', () => {
  it('passes for valid finite numbers', () => {
    expect(() => validateEmbedding([0.1, -2.3, 4])).not.toThrow();
  });

  it('throws for NaN or infinite values', () => {
    expect(() => validateEmbedding([0, NaN, 1])).toThrow(
      /Embedding.vector contains invalid numbers/,
    );
    expect(() => validateEmbedding([Infinity, 0, 1])).toThrow(
      /Embedding.vector contains invalid numbers/,
    );
  });

  it('throws if vector exceeds max dimensions', () => {
    const tooLong = [1, 2, 3, 4];
    expect(() => validateEmbedding(tooLong)).toThrow(
      /Embedding.vector exceeds dimension 3/,
    );
  });
});
