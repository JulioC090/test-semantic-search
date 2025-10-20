import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { DocumentChunkMeta } from '@/domain/entities/DocumentChunkMeta';
import { DocumentChunkMetaProps } from '@/domain/entities/DocumentChunkMeta';
import { DocumentChunkMetaMapper } from '@/application/mappers/DocumentChunkMetaMapper';

vi.mock('@/domain/entities/DocumentChunkMeta', () => ({
  DocumentChunkMeta: {
    create: vi.fn(),
    reconstitute: vi.fn(),
  },
}));

describe('DocumentChunkMetaMapper', () => {
  const baseRaw = {
    id: 1n,
    document_id: 2n,
    chunk_index: 3n,
    start_line: 4n,
    start_col: 5n,
    end_line: 6n,
    end_col: 7n,
    token_count: 8n,
    content: 'Sample content',
    content_checksum: 'abc123',
    created_at: '2024-05-10T12:00:00Z',
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('maps to domain and uses reconstitute when id exists', () => {
    const mockEntity = { mock: true };
    (DocumentChunkMeta.reconstitute as unknown as Mock).mockReturnValue(
      mockEntity,
    );

    const result = DocumentChunkMetaMapper.toDomain(baseRaw);

    expect(DocumentChunkMeta.reconstitute).toHaveBeenCalledWith({
      id: 1,
      documentId: 2,
      chunkIndex: 3,
      startLine: 4,
      startCol: 5,
      endLine: 6,
      endCol: 7,
      tokenCount: 8,
      content: 'Sample content',
      contentChecksum: 'abc123',
      createdAt: new Date('2024-05-10T12:00:00Z'),
    });
    expect(result).toBe(mockEntity);
  });

  it('maps to domain and uses create when id is missing', () => {
    const raw = { ...baseRaw, id: undefined };
    const mockEntity = { mock: true };
    (DocumentChunkMeta.create as unknown as Mock).mockReturnValue(mockEntity);

    const result = DocumentChunkMetaMapper.toDomain(raw);

    expect(DocumentChunkMeta.create).toHaveBeenCalledWith(
      expect.objectContaining({
        id: undefined,
        documentId: 2,
        chunkIndex: 3,
      }),
    );
    expect(result).toBe(mockEntity);
  });

  it('handles null and bigint conversions correctly', () => {
    const raw = {
      id: undefined,
      document_id: null,
      chunk_index: 1n,
      start_line: null,
      start_col: null,
      end_line: null,
      end_col: null,
      token_count: undefined,
      content: 'C',
      content_checksum: 'chk',
      created_at: undefined,
    };

    const mockEntity = { mock: true };
    (DocumentChunkMeta.create as unknown as Mock).mockReturnValue(mockEntity);

    const result = DocumentChunkMetaMapper.toDomain(raw);

    expect(DocumentChunkMeta.create).toHaveBeenCalledWith(
      expect.objectContaining({
        id: undefined,
        documentId: null,
        startLine: null,
        tokenCount: undefined,
        createdAt: expect.any(Date),
      }),
    );
    expect(result).toBe(mockEntity);
  });

  it('maps domain entity to persistence correctly', () => {
    const entity = {
      toPrimitives: (): DocumentChunkMetaProps => ({
        id: 10,
        documentId: 20,
        chunkIndex: 30,
        startLine: 40,
        startCol: 50,
        endLine: 60,
        endCol: 70,
        tokenCount: 80,
        content: 'Hello',
        contentChecksum: 'xyz999',
        createdAt: new Date('2024-06-01T10:00:00Z'),
      }),
    } as unknown as DocumentChunkMeta;

    const result = DocumentChunkMetaMapper.toPersistence(entity);

    expect(result).toEqual({
      id: 10,
      document_id: 20,
      chunk_index: 30,
      start_line: 40,
      start_col: 50,
      end_line: 60,
      end_col: 70,
      token_count: 80,
      content: 'Hello',
      content_checksum: 'xyz999',
      created_at: '2024-06-01T10:00:00.000Z',
    });
  });
});
