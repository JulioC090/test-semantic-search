import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Document } from '@/domain/entities/Document';
import {
  DocumentMapper,
  RawDocumentRow,
} from '@/application/mappers/DocumentMapper';

describe('DocumentMapper', () => {
  const now = new Date('2025-10-19T12:00:00.000Z');

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(now);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('maps a complete raw record to a reconstituted domain entity', () => {
    const raw: RawDocumentRow = {
      id: 42n,
      path: '/docs/manual.pdf',
      title: 'User Manual',
      author: 'Alice',
      checksum: 'abc123',
      version: 5n,
      sizeBytes: 2048n,
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-06-01T00:00:00.000Z',
    };

    const reconstituteSpy = vi.spyOn(Document, 'reconstitute');
    const result = DocumentMapper.toDomain(raw);

    expect(reconstituteSpy).toHaveBeenCalledWith({
      id: 42,
      path: '/docs/manual.pdf',
      title: 'User Manual',
      author: 'Alice',
      checksum: 'abc123',
      version: 5,
      sizeBytes: 2048,
      createdAt: new Date('2024-01-01T00:00:00.000Z'),
      updatedAt: new Date('2024-06-01T00:00:00.000Z'),
    });
    expect(result).toBeInstanceOf(Document);
  });

  it('maps a raw record without id to a new created domain entity', () => {
    const raw: RawDocumentRow = {
      path: '/docs/guide.pdf',
      title: 'Guide',
      checksum: 'def456',
    };

    const createSpy = vi.spyOn(Document, 'create');
    const result = DocumentMapper.toDomain(raw);

    expect(createSpy).toHaveBeenCalledWith({
      id: undefined,
      path: '/docs/guide.pdf',
      title: 'Guide',
      author: undefined,
      checksum: 'def456',
      version: 1,
      sizeBytes: 0,
      createdAt: now,
      updatedAt: now,
    });
    expect(result).toBeInstanceOf(Document);
  });

  it('handles bigint, number and date coercions properly', () => {
    const raw: RawDocumentRow = {
      id: 10n,
      path: '/a',
      title: 'T',
      checksum: 'c',
      version: 2,
      sizeBytes: null,
      createdAt: new Date('2020-01-01T00:00:00.000Z'),
      updatedAt: '2020-02-02T00:00:00.000Z',
    };

    const result = DocumentMapper.toDomain(raw);
    const props = result.toPrimitives();

    expect(props.id).toBe(10);
    expect(props.version).toBe(2);
    expect(props.sizeBytes).toBe(0);
    expect(props.createdAt).toEqual(new Date('2020-01-01T00:00:00.000Z'));
    expect(props.updatedAt).toEqual(new Date('2020-02-02T00:00:00.000Z'));
  });

  it('maps a domain entity to persistence format', () => {
    const entity = Document.reconstitute({
      id: 5,
      path: '/p',
      title: 'Doc',
      author: 'Bob',
      checksum: 'zzz',
      version: 3,
      sizeBytes: 1024,
      createdAt: new Date('2022-05-01T00:00:00.000Z'),
      updatedAt: new Date('2023-01-01T00:00:00.000Z'),
    });

    const result = DocumentMapper.toPersistence(entity);

    expect(result).toEqual({
      id: 5,
      path: '/p',
      title: 'Doc',
      author: 'Bob',
      checksum: 'zzz',
      version: 3,
      size_bytes: 1024,
      created_at: '2022-05-01T00:00:00.000Z',
      updated_at: '2023-01-01T00:00:00.000Z',
    });
  });
});
