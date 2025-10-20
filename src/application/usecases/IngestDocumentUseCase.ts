import { DocumentRepository } from '@/domain/repositories/interfaces';
import { IEmbedder } from '@/infra/embeddings/types';
import { Logger } from 'pino';
import { DocumentFactory } from '@/domain/factories/DocumentFactory';
import { Embedding } from '@/domain/entities/Embedding';
import { DocumentChunkingService } from '@/domain/services/DocumentChunkingService';
import { IngestionPersistenceService } from '@/application/services/types';

type IngestOptions = {
  documentRepo: DocumentRepository;
  embedder: IEmbedder;
  logger: Logger;
  chunkingService: DocumentChunkingService;
  ingestionService: IngestionPersistenceService;
  chunkSize?: number;
};

export class IngestDocumentUseCase {
  constructor(private readonly opts: IngestOptions) {}

  public async execute(filePath: string) {
    const {
      documentRepo,
      embedder,
      logger,
      chunkingService,
      ingestionService,
      chunkSize = 10,
    } = this.opts;

    const doc = await DocumentFactory.fromFile(filePath);

    const existing = documentRepo.findByChecksum(doc.checksum);

    if (existing) {
      logger.warn({ filePath }, 'Skipping ingestion: identical checksum');
      return existing;
    }

    const chunks = chunkingService.splitDocument(doc, chunkSize);
    logger.info({ chunks: chunks.length }, 'Document split into chunks');

    logger.info('Generating embeddings...');
    const embeddings = await Promise.all(
      chunks.map(async (chunk, index) => {
        const result = await embedder.embed(chunk.content);
        logger.debug({ index, dims: result.dims }, 'Embedding generated');
        return Embedding.create({
          chunkId: 1,
          vector: result.vector,
        });
      }),
    );

    await ingestionService.saveFullIngestion(doc, chunks, embeddings);

    logger.info({ title: doc.title }, 'Document ingested successfully');
    return doc;
  }
}
