import { describe, it, beforeEach, expect, vi, Mock } from 'vitest';
import { SqliteClient } from '@/infra/db/SqliteClient';
import { SqliteDocumentRepository } from '@/infra/repositories/SqliteDocumentRepository';
import { DocumentMapper } from '@/application/mappers/DocumentMapper';
import { Document } from '@/domain/entities/Document';
import Database from 'better-sqlite3';

vi.mock('@/application/mappers/DocumentMapper', () => ({
  DocumentMapper: {
    toPersistence: vi.fn(),
    toDomain: vi.fn(),
  },
}));

describe('SqliteDocumentRepository', () => {
  let mockClient: { getConnection: Mock };
  let mockDb: {
    prepare: Mock;
    transaction: Mock;
  };
  let repository: SqliteDocumentRepository;
  let insertStmt: { run: Mock };
  let updateStmt: { run: Mock };
  let findByIdStmt: { get: Mock };
  let findByChecksumStmt: { get: Mock };
  let findByPathStmt: { get: Mock };
  let countStmt: { get: Mock };
  let deleteStmt: { run: Mock };
  let listStmt: { all: Mock };

  beforeEach(() => {
    vi.clearAllMocks();

    insertStmt = { run: vi.fn().mockReturnValue({ lastInsertRowid: 1 }) };
    updateStmt = { run: vi.fn() };
    findByIdStmt = { get: vi.fn() };
    findByChecksumStmt = { get: vi.fn() };
    findByPathStmt = { get: vi.fn() };
    countStmt = { get: vi.fn() };
    deleteStmt = { run: vi.fn() };
    listStmt = { all: vi.fn() };

    mockDb = {
      prepare: vi
        .fn()
        .mockReturnValueOnce(insertStmt)
        .mockReturnValueOnce(updateStmt)
        .mockReturnValueOnce(findByIdStmt)
        .mockReturnValueOnce(findByChecksumStmt)
        .mockReturnValueOnce(findByPathStmt)
        .mockReturnValueOnce(countStmt)
        .mockReturnValueOnce(listStmt),
      transaction: vi.fn().mockImplementation((fn) => fn),
    };

    mockClient = {
      getConnection: vi.fn().mockReturnValue(mockDb),
    };

    repository = new SqliteDocumentRepository(
      mockClient as unknown as SqliteClient,
    );
  });

  it('saves a new document and returns domain entity', () => {
    const entity = {} as Document;
    const persistence = { path: 'p', title: 't', checksum: 'c', version: 1 };
    const rawRow = { id: 1, path: 'p', title: 't', checksum: 'c', version: 1 };

    (DocumentMapper.toPersistence as Mock).mockReturnValue(persistence);
    findByIdStmt.get.mockReturnValue(rawRow);
    (DocumentMapper.toDomain as Mock).mockReturnValue({ id: 1 });

    const result = repository.save(entity);

    expect(insertStmt.run).toHaveBeenCalled();
    expect(findByIdStmt.get).toHaveBeenCalledWith(1);
    expect(result).toEqual({ id: 1 });
  });

  it('updates an existing document and returns updated entity', () => {
    const entity = { id: 1 } as Document;
    const persistence = {
      id: 1,
      path: 'p',
      title: 't',
      checksum: 'c',
      version: 2,
    };
    const rawRow = { id: 1, path: 'p', title: 't', checksum: 'c', version: 2 };

    (DocumentMapper.toPersistence as Mock).mockReturnValue(persistence);
    findByIdStmt.get.mockReturnValue(rawRow);
    (DocumentMapper.toDomain as Mock).mockReturnValue({ id: 1, version: 2 });

    const result = repository.save(entity);

    expect(updateStmt.run).toHaveBeenCalledWith(
      expect.objectContaining({ id: 1, path: 'p' }),
    );
    expect(result).toEqual({ id: 1, version: 2 });
  });

  it('throws custom error for duplicate checksum', () => {
    const entity = {} as Document;
    const err = {
      code: 'SQLITE_CONSTRAINT_UNIQUE',
      message: 'checksum constraint failed',
    };

    mockDb.transaction.mockImplementation(() => () => {
      throw err;
    });

    expect(() => repository.save(entity)).toThrow(
      'Document with same checksum already exists',
    );
  });

  it('throws custom error for duplicate path', () => {
    const entity = {} as Document;
    const err = {
      code: 'SQLITE_CONSTRAINT_UNIQUE',
      message: 'path constraint failed',
    };

    mockDb.transaction.mockImplementation(() => () => {
      throw err;
    });

    expect(() => repository.save(entity)).toThrow(
      'Document with same path already exists',
    );
  });

  it('rethrows non-object errors', () => {
    const entity = {} as Document;
    mockDb.transaction.mockImplementation(() => () => {
      throw 'weird error';
    });

    expect(() => repository.save(entity)).toThrow('weird error');
  });

  it('finds document by id', () => {
    const raw = { id: 1 };
    findByIdStmt.get.mockReturnValue(raw);
    (DocumentMapper.toDomain as Mock).mockReturnValue({ id: 1 });

    const result = repository.findById(1);

    expect(findByIdStmt.get).toHaveBeenCalledWith(1);
    expect(result).toEqual({ id: 1 });
  });

  it('returns null when document by id not found', () => {
    findByIdStmt.get.mockReturnValue(undefined);
    const result = repository.findById(99);
    expect(result).toBeNull();
  });

  it('finds document by checksum', () => {
    const raw = { id: 2 };
    findByChecksumStmt.get.mockReturnValue(raw);
    (DocumentMapper.toDomain as Mock).mockReturnValue({ id: 2 });

    const result = repository.findByChecksum('abc');
    expect(findByChecksumStmt.get).toHaveBeenCalledWith('abc');
    expect(result).toEqual({ id: 2 });
  });

  it('returns null when no document matches the checksum', () => {
    const row = undefined;
    const mockStmt: Partial<Database.Statement> = {
      get: vi.fn().mockReturnValue(row),
    };

    vi.spyOn(repository['db'], 'prepare').mockReturnValueOnce(
      mockStmt as Database.Statement,
    );

    const result = repository.findByChecksum('nonexistent');
    expect(result).toBeNull();
  });

  it('finds document by path', () => {
    const raw = { id: 3 };
    findByPathStmt.get.mockReturnValue(raw);
    (DocumentMapper.toDomain as Mock).mockReturnValue({ id: 3 });

    const result = repository.findByPath('/tmp/test.txt');
    expect(findByPathStmt.get).toHaveBeenCalledWith('/tmp/test.txt');
    expect(result).toEqual({ id: 3 });
  });

  it('returns null when no document matches the path', () => {
    const row = undefined;
    const mockStmt: Partial<Database.Statement> = {
      get: vi.fn().mockReturnValue(row),
    };

    vi.spyOn(repository['db'], 'prepare').mockReturnValueOnce(
      mockStmt as Database.Statement,
    );

    const result = repository.findByPath('ghost/path');
    expect(result).toBeNull();
  });

  it('deletes document by id', () => {
    const deletePrepare = vi.fn().mockReturnValue(deleteStmt);
    mockDb.prepare.mockImplementation(deletePrepare);
    repository.deleteById(123);
    expect(deletePrepare).toHaveBeenCalledWith(
      'DELETE FROM documents WHERE id = ?',
    );
    expect(deleteStmt.run).toHaveBeenCalledWith(123);
  });

  it('lists documents with pagination', () => {
    const rows = [
      { id: 1, path: 'a' },
      { id: 2, path: 'b' },
    ];
    listStmt.all.mockReturnValue(rows);
    countStmt.get.mockReturnValue({ count: 2 });
    (DocumentMapper.toDomain as Mock)
      .mockReturnValueOnce({ id: 1 })
      .mockReturnValueOnce({ id: 2 });

    const result = repository.list(1, 2);

    expect(listStmt.all).toHaveBeenCalledWith({ limit: 2, offset: 0 });
    expect(result).toEqual({
      items: [{ id: 1 }, { id: 2 }],
      total: 2,
      page: 1,
      perPage: 2,
    });
  });

  it('defaults page and perPage to 1 when values are less than 1', () => {
    const rows = [
      { id: 1, path: 'a' },
      { id: 2, path: 'b' },
    ];
    listStmt.all.mockReturnValue(rows);
    countStmt.get.mockReturnValue({ count: 2 });
    (DocumentMapper.toDomain as Mock)
      .mockReturnValueOnce({ id: 1 })
      .mockReturnValueOnce({ id: 2 });

    const result = repository.list(-1, -2);

    expect(listStmt.all).toHaveBeenCalledWith({ limit: 1, offset: 0 });
    expect(result).toEqual({
      items: [{ id: 1 }, { id: 2 }],
      total: 2,
      page: 1,
      perPage: 1,
    });
  });
});
