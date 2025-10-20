import {
  DocumentChunkMeta,
  DocumentChunkMetaProps,
} from '@/domain/entities/DocumentChunkMeta';

export type RawDocumentChunkMetaRow = {
  id?: number | bigint;
  document_id: number | bigint | null;
  chunk_index: number | bigint;
  start_line?: number | bigint | null;
  start_col?: number | bigint | null;
  end_line?: number | bigint | null;
  end_col?: number | bigint | null;
  token_count?: number | bigint;
  content: string;
  content_checksum: string;
  created_at?: string | Date;
};

export class DocumentChunkMetaMapper {
  static toDomain(raw: RawDocumentChunkMetaRow): DocumentChunkMeta {
    const props: DocumentChunkMetaProps = {
      id: raw.id != null ? Number(raw.id) : undefined,
      documentId: raw.document_id != null ? Number(raw.document_id) : null,
      chunkIndex: Number(raw.chunk_index),
      startLine: raw.start_line != null ? Number(raw.start_line) : null,
      startCol: raw.start_col != null ? Number(raw.start_col) : null,
      endLine: raw.end_line != null ? Number(raw.end_line) : null,
      endCol: raw.end_col != null ? Number(raw.end_col) : null,
      tokenCount: raw.token_count != null ? Number(raw.token_count) : undefined,
      content: raw.content,
      contentChecksum: raw.content_checksum,
      createdAt:
        typeof raw.created_at === 'string'
          ? new Date(raw.created_at)
          : (raw.created_at ?? new Date()),
    };

    return props.id
      ? DocumentChunkMeta.reconstitute(props)
      : DocumentChunkMeta.create(props);
  }

  static toPersistence(entity: DocumentChunkMeta): Record<string, unknown> {
    const props = entity.toPrimitives();
    return {
      id: props.id,
      document_id: props.documentId,
      chunk_index: props.chunkIndex,
      start_line: props.startLine,
      start_col: props.startCol,
      end_line: props.endLine,
      end_col: props.endCol,
      token_count: props.tokenCount,
      content: props.content,
      content_checksum: props.contentChecksum,
      created_at: props.createdAt!.toISOString(),
    };
  }
}
