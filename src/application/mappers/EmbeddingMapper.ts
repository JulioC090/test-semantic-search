import { Embedding } from '@/domain/entities/Embedding';
import { EmbeddingProps } from '@/domain/entities/Embedding';

export type RawEmbeddingRow = {
  id?: number | bigint;
  chunk_id: number | bigint;
  embedding: Float32Array | Array<number>;
  source_type?: string | null;
};

export class EmbeddingMapper {
  static toDomain(raw: RawEmbeddingRow): Embedding {
    const vector = (
      typeof raw.embedding === 'function'
        ? Array.from(raw.embedding)
        : raw.embedding
    ) as Array<number>;

    const props: EmbeddingProps = {
      id: raw.id != null ? Number(raw.id) : undefined,
      chunkId: Number(raw.chunk_id),
      vector,
      sourceType: raw.source_type ?? 'content',
    };

    return props.id ? Embedding.reconstitute(props) : Embedding.create(props);
  }

  static toPersistence(entity: Embedding) {
    const props = entity.toPrimitives();

    const floatArray = new Float32Array(props.vector);

    return {
      id: props.id,
      chunk_id: BigInt(props.chunkId),
      embedding: floatArray,
      source_type: props.sourceType ?? 'content',
    };
  }
}
