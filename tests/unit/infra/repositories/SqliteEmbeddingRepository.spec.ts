import { describe, it, beforeEach, expect, vi, Mock } from 'vitest';
import { SqliteClient } from '@/infra/db/SqliteClient';
import { Embedding } from '@/domain/entities/Embedding';
import { EmbeddingMapper } from '@/application/mappers/EmbeddingMapper';
import { SqliteEmbeddingRepository } from '@/infra/repositories/SqliteEmbeddingRepository';

vi.mock('@/application/mappers/EmbeddingMapper', () => ({
  EmbeddingMapper: {
    toPersistence: vi.fn(),
    toDomain: vi.fn(),
  },
}));

describe('SqliteEmbeddingRepository', () => {
  let mockClient: { getConnection: Mock };
  let mockDb: {
    prepare: Mock;
    transaction: Mock;
  };
  let repository: SqliteEmbeddingRepository;
  let insertStmt: { run: Mock };
  let findByChunkStmt: { get: Mock };
  let findByIdStmt: { get: Mock };
  let searchStmt: { all: Mock };

  beforeEach(() => {
    vi.clearAllMocks();

    insertStmt = { run: vi.fn().mockReturnValue({ lastInsertRowid: 1 }) };
    findByChunkStmt = { get: vi.fn() };
    findByIdStmt = { get: vi.fn() };
    searchStmt = { all: vi.fn() };

    mockDb = {
      prepare: vi
        .fn()
        .mockReturnValueOnce(insertStmt)
        .mockReturnValueOnce(findByChunkStmt)
        .mockReturnValueOnce(searchStmt)
        .mockReturnValueOnce(findByIdStmt),
      transaction: vi.fn().mockImplementation((fn) => fn),
    };

    mockClient = {
      getConnection: vi.fn().mockReturnValue(mockDb),
    };

    repository = new SqliteEmbeddingRepository(
      mockClient as unknown as SqliteClient,
    );
  });

  it('saves an embedding and returns domain entity', () => {
    const entity = {} as Embedding;
    const persistence = { chunk_id: 1 };
    const rawRow = { id: 1, chunk_id: 1 };

    (EmbeddingMapper.toPersistence as Mock).mockReturnValue(persistence);
    findByChunkStmt.get.mockReturnValue(rawRow);
    (EmbeddingMapper.toDomain as Mock).mockReturnValue({ id: 1 });

    const result = repository.save(entity);

    expect(insertStmt.run).toHaveBeenCalledWith(persistence);
    expect(findByChunkStmt.get).toHaveBeenCalledWith({ chunk_id: 1 });
    expect(result).toEqual({ id: 1 });
  });

  it('returns embedding by chunk id', () => {
    const rawRow = { id: 2 };
    findByChunkStmt.get.mockReturnValue(rawRow);
    (EmbeddingMapper.toDomain as Mock).mockReturnValue({ id: 2 });

    const result = repository.findByChunkId(2);

    expect(findByChunkStmt.get).toHaveBeenCalledWith({ chunk_id: 2 });
    expect(result).toEqual({ id: 2 });
  });

  it('returns null when chunk not found', () => {
    findByChunkStmt.get.mockReturnValue(undefined);

    const result = repository.findByChunkId(999);

    expect(result).toBeNull();
  });

  it('searches embeddings by vector', () => {
    const rows = [
      { id: 1, chunk_id: 10, distance: 0.1 },
      { id: 2, chunk_id: 20, distance: 0.2 },
    ];
    searchStmt.all.mockReturnValue(rows);

    const result = repository.searchByEmbedding([1, 2, 3], 2);

    expect(searchStmt.all).toHaveBeenCalledWith(expect.any(Float32Array), 2);
    expect(result).toEqual([
      { id: 1, chunkId: 10, distance: 0.1 },
      { id: 2, chunkId: 20, distance: 0.2 },
    ]);
  });

  it('bulk inserts embeddings inside a transaction', () => {
    const embeddings = [{} as Embedding, {} as Embedding];
    const rows = [
      { id: 1, chunk_id: 1, embedding: [1, 2], source_type: 'a' },
      { id: 2, chunk_id: 2, embedding: [3, 4], source_type: 'b' },
    ];

    (EmbeddingMapper.toPersistence as Mock)
      .mockReturnValueOnce(rows[0])
      .mockReturnValueOnce(rows[1]);

    findByIdStmt.get.mockReturnValueOnce(rows[0]).mockReturnValueOnce(rows[1]);

    (EmbeddingMapper.toDomain as Mock)
      .mockReturnValueOnce({ id: 1 })
      .mockReturnValueOnce({ id: 2 });

    const result = repository.bulkInsert(embeddings);

    expect(insertStmt.run).toHaveBeenCalledTimes(2);
    expect(findByIdStmt.get).toHaveBeenCalledTimes(2);
    expect(result).toEqual([{ id: 1 }, { id: 2 }]);
  });
});
