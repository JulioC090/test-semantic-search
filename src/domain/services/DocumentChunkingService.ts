import fs from 'node:fs';
import { Document } from '@/domain/entities/Document';
import { DocumentChunkMeta } from '@/domain/entities/DocumentChunkMeta';
import { DocumentChunker } from '@/domain/services/DocumentChunker';

export interface ChunkStrategy {
  split(
    content: string,
    chunkSize: number,
    documentId?: number,
  ): DocumentChunkMeta[];
}

export class DefaultChunkStrategy implements ChunkStrategy {
  split(
    content: string,
    chunkSize: number,
    documentId?: number,
  ): DocumentChunkMeta[] {
    return DocumentChunker.split(content, chunkSize, documentId);
  }
}

export class DocumentChunkingService {
  constructor(
    private readonly strategy: ChunkStrategy = new DefaultChunkStrategy(),
  ) {}

  public splitDocument(doc: Document, chunkSize: number): DocumentChunkMeta[] {
    const content = fs.readFileSync(doc.path, 'utf8');
    return this.strategy.split(content, chunkSize, doc.id);
  }
}
