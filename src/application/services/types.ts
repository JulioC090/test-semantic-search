import { Document } from '@/domain/entities/Document';
import { DocumentChunkMeta } from '@/domain/entities/DocumentChunkMeta';
import { Embedding } from '@/domain/entities/Embedding';

export interface IngestionPersistenceService {
  saveFullIngestion(
    document: Document,
    chunks: DocumentChunkMeta[],
    embeddings: Embedding[],
  ): Promise<void>;
}
