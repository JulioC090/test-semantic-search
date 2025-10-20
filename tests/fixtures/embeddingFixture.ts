import { Embedding } from '@/domain/entities/Embedding';

export const baseEmbeddingProps = { chunkId: 1, vector: [1, 2, 3] };

export const createEmbedding = (overrides = {}) =>
  Embedding.create({ ...baseEmbeddingProps, ...overrides });
