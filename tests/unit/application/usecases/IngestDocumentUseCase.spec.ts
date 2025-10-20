import { describe, it, beforeEach, expect, vi, Mock } from 'vitest';
import { IngestDocumentUseCase } from '@/application/usecases/IngestDocumentUseCase';
import { DocumentFactory } from '@/domain/factories/DocumentFactory';
import { Embedding } from '@/domain/entities/Embedding';
import { DocumentRepository } from '@/domain/repositories/interfaces';
import { IEmbedder } from '@/infra/embeddings/types';
import { DocumentChunkingService } from '@/domain/services/DocumentChunkingService';
import { IngestionPersistenceService } from '@/application/services/types';
import { Logger } from 'pino';

vi.mock('@/domain/factories/DocumentFactory', () => ({
  DocumentFactory: { fromFile: vi.fn() },
}));

vi.mock('@/domain/entities/Embedding', () => ({
  Embedding: { create: vi.fn((data) => ({ ...data })) },
}));

describe('IngestDocumentUseCase', () => {
  let documentRepo: DocumentRepository;
  let embedder: IEmbedder;
  let logger: Logger;
  let chunkingService: DocumentChunkingService;
  let ingestionService: IngestionPersistenceService;
  let usecase: IngestDocumentUseCase;

  beforeEach(() => {
    vi.clearAllMocks();

    documentRepo = {
      findByChecksum: vi.fn(),
    } as unknown as DocumentRepository;

    embedder = {
      embed: vi.fn().mockResolvedValue({ vector: [0.1, 0.2], dims: 2 }),
    } as unknown as IEmbedder;

    logger = {
      info: vi.fn(),
      debug: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
      fatal: vi.fn(),
      trace: vi.fn(),
      level: 'info',
      child: vi.fn(),
    } as unknown as Logger;

    chunkingService = {
      splitDocument: vi.fn(),
    } as unknown as DocumentChunkingService;

    ingestionService = {
      saveFullIngestion: vi.fn().mockResolvedValue(undefined),
    } as unknown as IngestionPersistenceService;

    usecase = new IngestDocumentUseCase({
      documentRepo,
      embedder,
      logger,
      chunkingService,
      ingestionService,
      chunkSize: 2,
    });
  });

  it('ingests new document, generating embeddings and saving ingestion', async () => {
    const fakeDoc = { checksum: 'abc123', title: 'Doc', path: '/tmp/doc.txt' };
    (DocumentFactory.fromFile as Mock).mockResolvedValue(fakeDoc);
    (documentRepo.findByChecksum as Mock).mockReturnValue(null);
    (chunkingService.splitDocument as Mock).mockReturnValue([
      { content: 'chunk1' },
      { content: 'chunk2' },
    ]);

    const result = await usecase.execute('/tmp/doc.txt');

    expect(DocumentFactory.fromFile).toHaveBeenCalledWith('/tmp/doc.txt');
    expect(documentRepo.findByChecksum).toHaveBeenCalledWith('abc123');
    expect(chunkingService.splitDocument).toHaveBeenCalledWith(fakeDoc, 2);
    expect(embedder.embed).toHaveBeenCalledTimes(2);
    expect(Embedding.create).toHaveBeenCalledTimes(2);
    expect(ingestionService.saveFullIngestion).toHaveBeenCalledWith(
      fakeDoc,
      expect.any(Array),
      expect.arrayContaining([expect.objectContaining({ vector: [0.1, 0.2] })]),
    );
    expect(logger.info).toHaveBeenCalledWith(
      { title: 'Doc' },
      'Document ingested successfully',
    );
    expect(result).toBe(fakeDoc);
  });

  it('skips ingestion when identical checksum exists', async () => {
    const fakeDoc = { checksum: 'abc123', title: 'Existing' };
    (DocumentFactory.fromFile as Mock).mockResolvedValue(fakeDoc);
    (documentRepo.findByChecksum as Mock).mockReturnValue(fakeDoc);

    const result = await usecase.execute('/tmp/existing.txt');

    expect(logger.warn).toHaveBeenCalledWith(
      { filePath: '/tmp/existing.txt' },
      'Skipping ingestion: identical checksum',
    );
    expect(chunkingService.splitDocument).not.toHaveBeenCalled();
    expect(ingestionService.saveFullIngestion).not.toHaveBeenCalled();
    expect(result).toBe(fakeDoc);
  });
});
