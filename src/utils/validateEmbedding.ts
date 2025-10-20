import { EMBEDDING_CONFIG } from '@/config/embeddings.config';

export function validateEmbedding(vector: number[]): void {
  if (vector.some((v) => Number.isNaN(v) || !Number.isFinite(v)))
    throw new Error('Embedding.vector contains invalid numbers');

  if (vector.length > EMBEDDING_CONFIG.dimensions)
    throw new Error(
      `Embedding.vector exceeds dimension ${EMBEDDING_CONFIG.dimensions}`,
    );
}
