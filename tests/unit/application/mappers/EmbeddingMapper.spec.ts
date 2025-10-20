import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Embedding } from '@/domain/entities/Embedding';
import { EmbeddingMapper } from '@/application/mappers/EmbeddingMapper';

type MockEmbeddingKind = 'created' | 'reconstituted';

interface MockedEmbedding {
  kind: MockEmbeddingKind;
  toPrimitives: () => {
    id?: number;
    chunkId: number;
    vector: number[];
    sourceType?: string;
  };
}

vi.mock('@/domain/entities/Embedding', () => ({
  Embedding: {
    create: vi.fn().mockReturnValue({
      kind: 'created' as MockEmbeddingKind,
      toPrimitives: vi.fn(),
    } as MockedEmbedding),
    reconstitute: vi.fn().mockReturnValue({
      kind: 'reconstituted' as MockEmbeddingKind,
      toPrimitives: vi.fn(),
    } as MockedEmbedding),
  },
}));

describe('EmbeddingMapper', () => {
  const mockVector = [0.1, 0.2, 0.3];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('maps raw row to domain entity using create when id is missing', () => {
    const raw = {
      chunk_id: 10,
      embedding: mockVector,
      source_type: null,
    };

    const result = EmbeddingMapper.toDomain(raw) as unknown as MockedEmbedding;

    expect(Embedding.create).toHaveBeenCalledWith({
      id: undefined,
      chunkId: 10,
      vector: mockVector,
      sourceType: 'content',
    });
    expect(result.kind).toBe('created');
  });

  it('maps raw row to domain entity when embedding is a function-like iterable', () => {
    const funcLike = (() => {}) as unknown as Iterable<number>;
    Object.defineProperty(funcLike, Symbol.iterator, {
      value: function* () {
        yield 1;
        yield 2;
        yield 3;
      },
    });

    const raw = {
      chunk_id: 11,
      embedding: funcLike as unknown as Float32Array,
      source_type: undefined,
    };

    const result = EmbeddingMapper.toDomain(raw) as unknown as MockedEmbedding;

    expect(Embedding.create).toHaveBeenCalledWith({
      id: undefined,
      chunkId: 11,
      vector: [1, 2, 3],
      sourceType: 'content',
    });
    expect(result.kind).toBe('created');
  });

  it('maps raw row to domain entity using reconstitute when id is present', () => {
    const raw = {
      id: 5n,
      chunk_id: 99n,
      embedding: mockVector,
      source_type: 'summary',
    };

    const result = EmbeddingMapper.toDomain(raw) as unknown as MockedEmbedding;

    expect(Embedding.reconstitute).toHaveBeenCalledWith({
      id: 5,
      chunkId: 99,
      vector: mockVector,
      sourceType: 'summary',
    });
    expect(result.kind).toBe('reconstituted');
  });

  it('maps domain entity to persistence format', () => {
    const entity = {
      toPrimitives: vi.fn().mockReturnValue({
        id: 7,
        chunkId: 42,
        vector: mockVector,
        sourceType: 'metadata',
      }),
    } satisfies Pick<MockedEmbedding, 'toPrimitives'>;

    const result = EmbeddingMapper.toPersistence(
      entity as unknown as Embedding,
    );
    const vector = Array.from(result.embedding as Float32Array);

    expect(result).toEqual({
      id: 7,
      chunk_id: 42n,
      embedding: expect.any(Float32Array),
      source_type: 'metadata',
    });

    vector.forEach((v, i) => {
      expect(v).toBeCloseTo(mockVector[i], 5);
    });
  });

  it('defaults source_type to content when undefined on persistence', () => {
    const entity = {
      toPrimitives: vi.fn().mockReturnValue({
        id: undefined,
        chunkId: 1,
        vector: mockVector,
        sourceType: undefined,
      }),
    } satisfies Pick<MockedEmbedding, 'toPrimitives'>;

    const result = EmbeddingMapper.toPersistence(
      entity as unknown as Embedding,
    );
    expect(result.source_type).toBe('content');
  });
});
