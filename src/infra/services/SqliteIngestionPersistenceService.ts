import {
  DocumentRepository,
  DocumentChunkMetaRepository,
  EmbeddingRepository,
} from '@/domain/repositories/interfaces';
import { Document } from '@/domain/entities/Document';
import { DocumentChunkMeta } from '@/domain/entities/DocumentChunkMeta';
import { Embedding } from '@/domain/entities/Embedding';
import { SqliteClient } from '@/infra/db/SqliteClient';
import { Logger } from 'pino';
import { IngestionPersistenceService } from '@/application/services/types';

export class SqliteIngestionPersistenceService
  implements IngestionPersistenceService
{
  constructor(
    private readonly documentRepo: DocumentRepository,
    private readonly chunkRepo: DocumentChunkMetaRepository,
    private readonly embeddingRepo: EmbeddingRepository,
    private readonly dbClient: SqliteClient,
    private readonly logger: Logger,
  ) {}

  async saveFullIngestion(
    document: Document,
    chunks: DocumentChunkMeta[],
    embeddings: Embedding[],
  ): Promise<void> {
    const db = this.dbClient.getConnection();

    const tx = db.transaction(() => {
      const savedDoc = this.documentRepo.save(document);
      const linkedChunks = chunks.map((c) =>
        DocumentChunkMeta.create({
          ...c.toPrimitives(),
          documentId: savedDoc.id!,
        }),
      );

      const savedChunks = this.chunkRepo.bulkInsert(linkedChunks);
      const embeddingsToSave = savedChunks.map((chunk, i) =>
        Embedding.create({ chunkId: chunk.id!, vector: embeddings[i].vector }),
      );

      this.embeddingRepo.bulkInsert(embeddingsToSave);
    });

    try {
      tx();
      this.logger.info(
        { docId: document.id },
        'Document, chunks and embeddings persisted atomically',
      );
    } catch (err) {
      this.logger.error({ err }, 'Failed to persist ingestion atomically');
      throw err;
    }
  }
}
