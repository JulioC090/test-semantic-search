import { computeStringChecksum } from '@/utils/checksum';

export type DocumentChunkMetaProps = {
  id?: number;
  documentId: number | null;
  chunkIndex: number;
  startLine?: number | null;
  startCol?: number | null;
  endLine?: number | null;
  endCol?: number | null;
  tokenCount?: number;
  content: string;
  contentChecksum?: string;
  createdAt?: Date;
};

export class DocumentChunkMeta {
  private props: Required<
    Omit<DocumentChunkMetaProps, 'id' | 'contentChecksum'>
  > & {
    id?: number;
    contentChecksum: string;
  };

  private constructor(props: DocumentChunkMetaProps) {
    const now = new Date();
    const checksum =
      props.contentChecksum ?? computeStringChecksum(props.content);

    this.props = Object.freeze({
      id: props.id,
      documentId: props.documentId,
      chunkIndex: props.chunkIndex,
      startLine: props.startLine ?? null,
      startCol: props.startCol ?? null,
      endLine: props.endLine ?? null,
      endCol: props.endCol ?? null,
      tokenCount:
        props.tokenCount ?? DocumentChunkMeta.estimateTokens(props.content),
      content: props.content.trim(),
      contentChecksum: checksum,
      createdAt: props.createdAt ?? now,
    });

    this.assertInvariants();
    Object.freeze(this);
  }

  get id(): number | undefined {
    return this.props.id;
  }

  get documentId(): number | null {
    return this.props.documentId;
  }

  get chunkIndex(): number {
    return this.props.chunkIndex;
  }

  get startLine(): number | null {
    return this.props.startLine;
  }

  get startCol(): number | null {
    return this.props.startCol;
  }

  get endLine(): number | null {
    return this.props.endLine;
  }

  get endCol(): number | null {
    return this.props.endCol;
  }

  get tokenCount(): number {
    return this.props.tokenCount;
  }

  get content(): string {
    return this.props.content;
  }

  get contentChecksum(): string {
    return this.props.contentChecksum;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  private assertInvariants(): void {
    if (
      this.props.documentId !== null &&
      (!Number.isInteger(this.props.documentId) || this.props.documentId < 1)
    )
      throw new Error('DocumentChunkMeta.documentId must be integer > 0');

    if (!Number.isInteger(this.props.chunkIndex) || this.props.chunkIndex < 0)
      throw new Error('DocumentChunkMeta.chunkIndex must be integer >= 0');

    if (!this.props.content || !this.props.content.trim())
      throw new Error('DocumentChunkMeta.content is required');

    if (!Number.isInteger(this.props.tokenCount) || this.props.tokenCount < 0)
      throw new Error('DocumentChunkMeta.tokenCount must be integer >= 0');
  }

  public static create(props: DocumentChunkMetaProps): DocumentChunkMeta {
    return new DocumentChunkMeta(props);
  }

  public static reconstitute(props: DocumentChunkMetaProps): DocumentChunkMeta {
    if (props.id == null)
      throw new Error('Reconstitute requires id to be provided');
    return new DocumentChunkMeta(props);
  }

  private static estimateTokens(content: string): number {
    if (!content) return 0;
    return content.trim().split(/\s+/).length;
  }

  public withUpdatedContent(newContent: string): DocumentChunkMeta {
    return new DocumentChunkMeta({
      ...this.props,
      content: newContent,
      tokenCount: DocumentChunkMeta.estimateTokens(newContent),
      contentChecksum: computeStringChecksum(newContent),
      createdAt: new Date(),
    });
  }

  public toPrimitives(): DocumentChunkMetaProps {
    return { ...this.props };
  }
}
