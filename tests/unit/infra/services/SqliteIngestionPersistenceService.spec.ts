import { describe, it, beforeEach, expect, vi, Mock } from 'vitest';
import { SqliteClient } from '@/infra/db/SqliteClient';
import { Document } from '@/domain/entities/Document';
import { DocumentChunkMeta } from '@/domain/entities/DocumentChunkMeta';
import { Embedding } from '@/domain/entities/Embedding';
import { SqliteIngestionPersistenceService } from '@/infra/services/SqliteIngestionPersistenceService';
import {
  DocumentRepository,
  DocumentChunkMetaRepository,
  EmbeddingRepository,
} from '@/domain/repositories/interfaces';
import { Logger } from 'pino';

describe('SqliteIngestionPersistenceService', () => {
  let mockClient: Pick<SqliteClient, 'getConnection'>;
  let mockDb: { transaction: Mock };
  let mockLogger: Pick<Logger, 'info' | 'error'>;
  let documentRepo: Pick<DocumentRepository, 'save'>;
  let chunkRepo: Pick<DocumentChunkMetaRepository, 'bulkInsert'>;
  let embeddingRepo: Pick<EmbeddingRepository, 'bulkInsert'>;
  let service: SqliteIngestionPersistenceService;

  beforeEach(() => {
    vi.clearAllMocks();

    documentRepo = { save: vi.fn() };
    chunkRepo = { bulkInsert: vi.fn() };
    embeddingRepo = { bulkInsert: vi.fn() };

    mockLogger = { info: vi.fn(), error: vi.fn() } as Pick<
      Logger,
      'info' | 'error'
    >;

    mockDb = {
      transaction: vi.fn().mockImplementation((fn: () => void) => fn),
    };

    mockClient = {
      getConnection: vi.fn().mockReturnValue(mockDb),
    };

    service = new SqliteIngestionPersistenceService(
      documentRepo as DocumentRepository,
      chunkRepo as DocumentChunkMetaRepository,
      embeddingRepo as EmbeddingRepository,
      mockClient as SqliteClient,
      mockLogger as Logger,
    );
  });

  it('persists document, chunks e embeddings atomically', async () => {
    const document: Document = { id: 1 } as Document;

    const chunk1 = {
      toPrimitives: vi.fn().mockReturnValue({ id: 1 }),
    } as unknown as DocumentChunkMeta;
    const chunk2 = {
      toPrimitives: vi.fn().mockReturnValue({ id: 2 }),
    } as unknown as DocumentChunkMeta;
    const chunks: DocumentChunkMeta[] = [chunk1, chunk2];

    const embeddings: Embedding[] = [
      { vector: [1, 2, 3] } as Embedding,
      { vector: [4, 5, 6] } as Embedding,
    ];

    const savedChunks: DocumentChunkMeta[] = [
      { id: 100 } as DocumentChunkMeta,
      { id: 200 } as DocumentChunkMeta,
    ];

    (documentRepo.save as Mock).mockReturnValue(document);
    (chunkRepo.bulkInsert as Mock).mockReturnValue(savedChunks);

    const createChunkSpy = vi
      .spyOn(DocumentChunkMeta, 'create')
      .mockImplementation((d: unknown) => d as DocumentChunkMeta);
    const createEmbeddingSpy = vi
      .spyOn(Embedding, 'create')
      .mockImplementation((d: unknown) => d as Embedding);

    await service.saveFullIngestion(document, chunks, embeddings);

    expect(mockClient.getConnection).toHaveBeenCalled();
    expect(mockDb.transaction).toHaveBeenCalled();
    expect(documentRepo.save).toHaveBeenCalledWith(document);
    expect(chunkRepo.bulkInsert).toHaveBeenCalled();
    expect(embeddingRepo.bulkInsert).toHaveBeenCalled();
    expect(createChunkSpy).toHaveBeenCalledTimes(2);
    expect(createEmbeddingSpy).toHaveBeenCalledTimes(2);
    expect(mockLogger.info).toHaveBeenCalledWith(
      { docId: document.id },
      'Document, chunks and embeddings persisted atomically',
    );
  });

  it('logs and rethrows error when transaction fails', async () => {
    const document: Document = { id: 1 } as Document;
    const chunks: DocumentChunkMeta[] = [];
    const embeddings: Embedding[] = [];

    const tx = vi.fn().mockImplementation(() => {
      throw new Error('tx failed');
    });
    mockDb.transaction.mockReturnValue(tx);

    await expect(
      service.saveFullIngestion(document, chunks, embeddings),
    ).rejects.toThrow('tx failed');

    expect(mockLogger.error).toHaveBeenCalledWith(
      { err: expect.any(Error) },
      'Failed to persist ingestion atomically',
    );
  });
});
