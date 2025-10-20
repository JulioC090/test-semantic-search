import { computeStringChecksum } from '@/utils/checksum';
import {
  DocumentChunkMeta,
  DocumentChunkMetaProps,
} from '@/domain/entities/DocumentChunkMeta';

export class DocumentChunkMetaFactory {
  static fromContent(
    content: string,
    props: Omit<DocumentChunkMetaProps, 'content' | 'contentChecksum'>,
  ): DocumentChunkMeta {
    const checksum = computeStringChecksum(content);
    return DocumentChunkMeta.create({
      ...props,
      content,
      contentChecksum: checksum,
    });
  }
}
