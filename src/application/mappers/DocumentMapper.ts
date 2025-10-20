import { Document } from '@/domain/entities/Document';
import { DocumentProps } from '@/domain/entities/Document';

export type RawDocumentRow = {
  id?: number | bigint;
  path: string;
  title: string;
  author?: string | null;
  checksum: string;
  version?: number | bigint;
  sizeBytes?: number | bigint | null;
  createdAt?: string | Date;
  updatedAt?: string | Date;
};

export class DocumentMapper {
  static toDomain(raw: RawDocumentRow): Document {
    const props: DocumentProps = {
      id: raw.id != null ? Number(raw.id) : undefined,
      path: raw.path,
      title: raw.title,
      author: raw.author ?? undefined,
      checksum: raw.checksum,
      version: raw.version != null ? Number(raw.version) : 1,
      sizeBytes: raw.sizeBytes != null ? Number(raw.sizeBytes) : 0,
      createdAt:
        typeof raw.createdAt === 'string'
          ? new Date(raw.createdAt)
          : (raw.createdAt ?? new Date()),
      updatedAt:
        typeof raw.updatedAt === 'string'
          ? new Date(raw.updatedAt)
          : (raw.updatedAt ?? new Date()),
    };

    return props.id ? Document.reconstitute(props) : Document.create(props);
  }

  static toPersistence(entity: Document): Record<string, unknown> {
    const props = entity.toPrimitives();
    return {
      id: props.id,
      path: props.path,
      title: props.title,
      author: props.author,
      checksum: props.checksum,
      version: props.version,
      size_bytes: props.sizeBytes,
      created_at: props.createdAt!.toISOString(),
      updated_at: props.updatedAt!.toISOString(),
    };
  }
}
