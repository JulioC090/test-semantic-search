import { Document } from '@/domain/entities/Document';
import { DocumentChunkMeta } from '@/domain/entities/DocumentChunkMeta';
import { Embedding } from '@/domain/entities/Embedding';

export type Paginated<T> = {
  items: T[];
  total: number;
  page: number;
  perPage: number;
};

export interface DocumentRepository {
  save(document: Document): Document;
  findById(id: number): Document | null;
  findByChecksum(checksum: string): Document | null;
  findByPath(path: string): Document | null;
  deleteById(id: number): void;
  list(page?: number, perPage?: number): Paginated<Document>;
}

export interface DocumentChunkMetaRepository {
  save(chunk: DocumentChunkMeta): DocumentChunkMeta;
  findById(id: number): DocumentChunkMeta | null;
  findByDocumentId(documentId: number): DocumentChunkMeta[];
  deleteById(id: number): void;
  bulkInsert(chunks: DocumentChunkMeta[]): DocumentChunkMeta[];
}

export interface EmbeddingRepository {
  save(entity: Embedding): Embedding;
  findByChunkId(chunkId: number): Embedding | null;
  searchByEmbedding(
    queryEmbedding: number[],
    limit?: number,
  ): Array<{ id: number; chunkId: number; distance: number }>;
  bulkInsert(embeddings: Embedding[]): Embedding[];
}
