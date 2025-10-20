import { describe, it, beforeEach, expect, vi, Mock } from 'vitest';
import { Logger } from 'pino';
import { SearchSemanticUseCase } from '@/application/usecases/SearchSemanticUseCase';
import {
  DocumentChunkMetaRepository,
  EmbeddingRepository,
} from '@/domain/repositories/interfaces';
import { IEmbedder } from '@/infra/embeddings/types';

describe('SearchSemanticUseCase', () => {
  let mockEmbeddingRepo: { searchByEmbedding: Mock };
  let mockChunkRepo: { findById: Mock };
  let mockEmbedder: { embed: Mock };
  let mockLogger: Logger;
  let useCase: SearchSemanticUseCase;

  beforeEach(() => {
    vi.clearAllMocks();

    mockEmbeddingRepo = { searchByEmbedding: vi.fn() };
    mockChunkRepo = { findById: vi.fn() };
    mockEmbedder = { embed: vi.fn() };

    mockLogger = {
      info: vi.fn(),
      debug: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
      fatal: vi.fn(),
      trace: vi.fn(),
      level: 'info',
      child: vi.fn(),
    } as unknown as Logger;

    useCase = new SearchSemanticUseCase({
      embeddingRepo: mockEmbeddingRepo as unknown as EmbeddingRepository,
      chunkRepo: mockChunkRepo as unknown as DocumentChunkMetaRepository,
      embedder: mockEmbedder as unknown as IEmbedder,
      logger: mockLogger,
    });
  });

  it('throws when query is empty', async () => {
    await expect(useCase.execute(' ')).rejects.toThrow(
      'Search query cannot be empty.',
    );
  });

  it('performs semantic search and enriches results', async () => {
    const query = 'ai revolution';
    const embedding = [0.1, 0.2, 0.3];
    const chunk = {
      toPrimitives: vi.fn().mockReturnValue({
        content: 'chunk text',
        documentId: 'doc1',
        chunkIndex: 0,
      }),
    };

    mockEmbedder.embed.mockResolvedValue({ vector: embedding, dims: 3 });
    mockEmbeddingRepo.searchByEmbedding.mockReturnValue([
      { chunkId: 1, distance: 0.05 },
    ]);
    mockChunkRepo.findById.mockReturnValue(chunk);

    const result = await useCase.execute(query, 3);

    expect(mockEmbedder.embed).toHaveBeenCalledWith(query);
    expect(mockEmbeddingRepo.searchByEmbedding).toHaveBeenCalledWith(
      embedding,
      3,
    );
    expect(mockChunkRepo.findById).toHaveBeenCalledWith(1);
    expect(result).toEqual([
      {
        distance: 0.05,
        content: 'chunk text',
        documentId: 'doc1',
        chunkIndex: 0,
      },
    ]);
    expect(mockLogger.info).toHaveBeenCalledWith(
      { count: 1 },
      'Semantic search completed successfully.',
    );
  });

  it('skips missing chunks and logs warnings', async () => {
    mockEmbedder.embed.mockResolvedValue({ vector: [1, 2, 3], dims: 3 });
    mockEmbeddingRepo.searchByEmbedding.mockReturnValue([
      { chunkId: 10, distance: 0.2 },
    ]);
    mockChunkRepo.findById.mockReturnValue(undefined);

    const result = await useCase.execute('query');

    expect(result).toEqual([]);
    expect(mockLogger.warn).toHaveBeenCalledWith(
      { chunkId: 10 },
      'Chunk not found, skipping.',
    );
  });

  it('logs debug and info messages throughout execution', async () => {
    mockEmbedder.embed.mockResolvedValue({ vector: [1], dims: 1 });
    mockEmbeddingRepo.searchByEmbedding.mockReturnValue([]);
    mockChunkRepo.findById.mockReturnValue(undefined);

    await useCase.execute('something');

    expect(mockLogger.info).toHaveBeenCalledWith(
      { query: 'something' },
      'Performing semantic search...',
    );
    expect(mockLogger.debug).toHaveBeenCalledWith(
      { dims: 1 },
      'Query embedding generated.',
    );
    expect(mockLogger.debug).toHaveBeenCalledWith(
      { count: 0 },
      'Raw search results retrieved.',
    );
  });
});
