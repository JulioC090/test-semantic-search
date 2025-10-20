import { IngestDocumentUseCase } from '@/application/usecases/IngestDocumentUseCase';
import { DocumentChunkingService } from '@/domain/services/DocumentChunkingService';
import { createSqliteClient } from '@/infra/db/createSqliteClient';
import { getEmbedder } from '@/infra/embeddings/EmbedderFactory';
import { createLogger } from '@/infra/logger/createLogger';
import { SqliteDocumentChunkMetaRepository } from '@/infra/repositories/SqliteDocumentChunkMetaRepository';
import { SqliteDocumentRepository } from '@/infra/repositories/SqliteDocumentRepository';
import { SqliteEmbeddingRepository } from '@/infra/repositories/SqliteEmbeddingRepository';
import { SqliteIngestionPersistenceService } from '@/infra/services/SqliteIngestionPersistenceService';
import fs from 'fs';
import path from 'path';

const inputPath = process.argv[2];
if (!inputPath) {
  console.error(
    '❌ Please provide a path to a file or directory: pnpm tsx scripts/ingest.ts ./docs',
  );
  process.exit(1);
}

function listTextFilesRecursive(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listTextFilesRecursive(fullPath));
    } else if (/\.(txt|md)$/i.test(entry.name)) {
      files.push(fullPath);
    }
  }

  return files;
}

(async () => {
  const logger = createLogger('ingest');

  try {
    logger.info('🚀 Starting ingestion process...');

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

    const stats = fs.statSync(inputPath);
    let files: string[];

    if (stats.isDirectory()) {
      files = listTextFilesRecursive(inputPath);
    } else if (/\.(txt|md)$/i.test(inputPath)) {
      files = [inputPath];
    } else {
      logger.warn(
        { path: inputPath },
        'Provided path is not a .txt or .md file, aborting.',
      );
      process.exit(1);
    }

    logger.info({ count: files.length }, 'Valid files found for ingestion.');

    for (const file of files) {
      logger.info({ file }, 'Ingesting document...');
      try {
        await usecase.execute(file);
        logger.info({ file }, 'Document ingested successfully.');
      } catch (err) {
        logger.error({ file, err }, 'Failed to ingest document.');
      }
    }

    logger.info('Ingestion process completed successfully.');
  } catch (err) {
    console.error('💀 Fatal error during ingestion:', err);
    process.exit(1);
  }
})();
