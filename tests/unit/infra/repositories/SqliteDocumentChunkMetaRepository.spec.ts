import { describe, it, beforeEach, expect, vi, Mock } from 'vitest';
import { SqliteClient } from '@/infra/db/SqliteClient';
import { DocumentChunkMeta } from '@/domain/entities/DocumentChunkMeta';
import { SqliteDocumentChunkMetaRepository } from '@/infra/repositories/SqliteDocumentChunkMetaRepository';
import { DocumentChunkMetaMapper } from '@/application/mappers/DocumentChunkMetaMapper';

vi.mock('@/application/mappers/DocumentChunkMetaMapper', () => ({
  DocumentChunkMetaMapper: {
    toPersistence: vi.fn(),
    toDomain: vi.fn(),
  },
}));

describe('SqliteDocumentChunkMetaRepository', () => {
  let mockClient: { getConnection: Mock };
  let mockDb: { prepare: Mock; transaction: Mock };
  let repository: SqliteDocumentChunkMetaRepository;
  let insertStmt: { run: Mock };
  let findByIdStmt: { get: Mock };
  let findByDocumentIdStmt: { all: Mock };
  let deleteByIdStmt: { run: Mock };

  beforeEach(() => {
    vi.clearAllMocks();

    insertStmt = { run: vi.fn().mockReturnValue({ lastInsertRowid: 1 }) };
    findByIdStmt = { get: vi.fn() };
    findByDocumentIdStmt = { all: vi.fn() };
    deleteByIdStmt = { run: vi.fn() };

    mockDb = {
      prepare: vi
        .fn()
        .mockReturnValueOnce(insertStmt)
        .mockReturnValueOnce(findByIdStmt)
        .mockReturnValueOnce(findByDocumentIdStmt)
        .mockReturnValueOnce(deleteByIdStmt),
      transaction: vi.fn().mockImplementation((fn) => fn),
    };

    mockClient = {
      getConnection: vi.fn().mockReturnValue(mockDb),
    };

    repository = new SqliteDocumentChunkMetaRepository(
      mockClient as unknown as SqliteClient,
    );
  });

  it('saves a chunk meta and returns domain entity', () => {
    const entity = {} as DocumentChunkMeta;
    const persistence = { document_id: 1 };
    const rawRow = { id: 1, document_id: 1 };

    (DocumentChunkMetaMapper.toPersistence as Mock).mockReturnValue(
      persistence,
    );
    findByIdStmt.get.mockReturnValue(rawRow);
    (DocumentChunkMetaMapper.toDomain as Mock).mockReturnValue({ id: 1 });

    const result = repository.save(entity);

    expect(insertStmt.run).toHaveBeenCalled();
    expect(findByIdStmt.get).toHaveBeenCalledWith(1);
    expect(result).toEqual({ id: 1 });
  });

  it('finds chunk meta by id', () => {
    const rawRow = { id: 2 };
    findByIdStmt.get.mockReturnValue(rawRow);
    (DocumentChunkMetaMapper.toDomain as Mock).mockReturnValue({ id: 2 });

    const result = repository.findById(2);

    expect(findByIdStmt.get).toHaveBeenCalledWith(2);
    expect(result).toEqual({ id: 2 });
  });

  it('returns null when chunk meta not found by id', () => {
    findByIdStmt.get.mockReturnValue(undefined);
    const result = repository.findById(999);
    expect(result).toBeNull();
  });

  it('finds chunk metas by document id', () => {
    const rows = [{ id: 1 }, { id: 2 }];
    findByDocumentIdStmt.all.mockReturnValue(rows);
    (DocumentChunkMetaMapper.toDomain as Mock)
      .mockReturnValueOnce({ id: 1 })
      .mockReturnValueOnce({ id: 2 });

    const result = repository.findByDocumentId(10);

    expect(findByDocumentIdStmt.all).toHaveBeenCalledWith(10);
    expect(result).toEqual([{ id: 1 }, { id: 2 }]);
  });

  it('deletes chunk meta by id', () => {
    repository.deleteById(5);
    expect(deleteByIdStmt.run).toHaveBeenCalledWith(5);
  });

  it('bulk inserts chunk metas inside a transaction', () => {
    const chunks = [{} as DocumentChunkMeta, {} as DocumentChunkMeta];
    const rows = [
      { id: 1, document_id: 1 },
      { id: 2, document_id: 2 },
    ];

    (DocumentChunkMetaMapper.toPersistence as Mock)
      .mockReturnValueOnce(rows[0])
      .mockReturnValueOnce(rows[1]);

    findByIdStmt.get.mockReturnValueOnce(rows[0]).mockReturnValueOnce(rows[1]);

    (DocumentChunkMetaMapper.toDomain as Mock)
      .mockReturnValueOnce({ id: 1 })
      .mockReturnValueOnce({ id: 2 });

    const result = repository.bulkInsert(chunks);

    expect(insertStmt.run).toHaveBeenCalledTimes(2);
    expect(findByIdStmt.get).toHaveBeenCalledTimes(2);
    expect(result).toEqual([{ id: 1 }, { id: 2 }]);
  });
});
