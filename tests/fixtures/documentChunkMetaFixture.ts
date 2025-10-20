import { DocumentChunkMeta } from '@/domain/entities/DocumentChunkMeta';

export const baseChunkProps = {
  documentId: 1,
  chunkIndex: 0,
  content: 'Hello world',
};

export const createMeta = (overrides = {}): DocumentChunkMeta =>
  DocumentChunkMeta.create({ ...baseChunkProps, ...overrides });
