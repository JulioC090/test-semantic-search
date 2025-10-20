import { DocumentChunkMeta } from '@/domain/entities/DocumentChunkMeta';
import { DocumentChunkMetaFactory } from '@/domain/factories/DocumentChunkMetaFactory';

export class DocumentChunker {
  static split(
    content: string,
    chunkSize: number,
    docId?: number,
  ): DocumentChunkMeta[] {
    const lines = content
      .split(/\r?\n/)
      .filter((line) => line.trim().length > 0);
    if (lines.length === 0) return [];

    const chunks: DocumentChunkMeta[] = [];
    for (let i = 0; i < lines.length; i += chunkSize) {
      const part = lines.slice(i, i + chunkSize).join('\n');
      chunks.push(
        DocumentChunkMetaFactory.fromContent(part, {
          documentId: docId ?? null,
          chunkIndex: chunks.length,
          startLine: i + 1,
          endLine: i + chunkSize,
        }),
      );
    }
    return chunks;
  }
}
