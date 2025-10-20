import { EmbedderConfig } from '@/infra/embeddings/types';

export const EMBEDDING_CONFIG: EmbedderConfig = {
  // Xenova/all-MiniLM-L6-v2 - Fast and lightweight (384 dimensions)
  // Xenova/multilingual-e5-large - Better for multiple languages and more precise (1024 dimensions)
  model: process.env.EMBEDDING_MODEL ?? 'Xenova/all-MiniLM-L6-v2',
  pooling: 'mean',
  normalize: true,
  dimensions: 384,
};
