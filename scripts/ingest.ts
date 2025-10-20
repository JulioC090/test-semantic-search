import { SqliteIngestionPersistenceService } from '@/infra/services/SqliteIngestionPersistenceService';
import { createSqliteClient } from '@/infra/db/createSqliteClient';
import { createLogger } from '@/infra/logger/createLogger';
import { SqliteDocumentRepository } from '@/infra/repositories/SqliteDocumentRepository';
import { SqliteDocumentChunkMetaRepository } from '@/infra/repositories/SqliteDocumentChunkMetaRepository';
import { SqliteEmbeddingRepository } from '@/infra/repositories/SqliteEmbeddingRepository';
import { getEmbedder } from '@/infra/embeddings/EmbedderFactory';
import { DocumentChunkingService } from '@/domain/services/DocumentChunkingService';
import { IngestDocumentUseCase } from '@/application/usecases/IngestDocumentUseCase';

const file = process.argv[2];
if (!file) {
  console.error(
    '❌ Please provide a file path: pnpm tsx scripts/ingest.ts ./file.txt',
  );
  process.exit(1);
}

(async () => {
  const logger = createLogger('ingest');

  try {
    logger.info('Starting document ingestion process...');

    const client = createSqliteClient({ file: './data/dev.sqlite' });
    const documentRepo = new SqliteDocumentRepository(client);
    const chunkRepo = new SqliteDocumentChunkMetaRepository(client);
    const embeddingRepo = new SqliteEmbeddingRepository(client);
    const ingestionService = new SqliteIngestionPersistenceService(
      documentRepo,
      chunkRepo,
      embeddingRepo,
      client,
      logger,
    );

    logger.debug('Database and ingestion service initialized.');

    logger.info('Loading embedding model...');
    const embedder = getEmbedder();
    logger.info('Embedding model loaded successfully.');

    const chunkingService = new DocumentChunkingService();
    logger.debug('Chunking service initialized.');

    const usecase = new IngestDocumentUseCase({
      documentRepo,
      embedder,
      logger,
      chunkingService,
      ingestionService,
      chunkSize: 10,
    });

    logger.info({ file }, 'Ingesting document...');
    const result = await usecase.execute(file);

    logger.info(
      { id: result.id, title: result.title, path: result.path },
      'Document ingested successfully!',
    );
  } catch (err) {
    console.error('Failed to ingest document:', err);
    process.exit(1);
  }
})();
