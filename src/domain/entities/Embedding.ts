export type EmbeddingProps = {
  id?: number;
  chunkId: number;
  vector: number[];
  sourceType?: string;
};

export class Embedding {
  private props: Required<Omit<EmbeddingProps, 'id' | 'sourceType'>> & {
    id?: number;
    sourceType?: string;
  };

  private constructor(props: EmbeddingProps) {
    this.props = Object.freeze({
      id: props.id,
      chunkId: props.chunkId,
      vector: [...props.vector],
      sourceType: props.sourceType ?? 'content',
    });

    this.assertInvariants();
    Object.freeze(this);
  }

  get id(): number | undefined {
    return this.props.id;
  }

  get chunkId(): number {
    return this.props.chunkId;
  }

  get vector(): number[] {
    return [...this.props.vector];
  }

  get sourceType(): string | undefined {
    return this.props.sourceType;
  }

  private assertInvariants(): void {
    if (!Number.isInteger(this.props.chunkId) || this.props.chunkId <= 0)
      throw new Error('Embedding.chunkId must be a positive integer');

    if (!Array.isArray(this.props.vector) || this.props.vector.length === 0)
      throw new Error('Embedding.vector must be a non-empty array');

    if (!this.props.vector.every((v) => typeof v === 'number'))
      throw new Error('Embedding.vector must contain only numbers');
  }

  static create(props: EmbeddingProps): Embedding {
    return new Embedding(props);
  }

  static reconstitute(props: EmbeddingProps): Embedding {
    if (props.id == null)
      throw new Error('Reconstitute requires id to be provided');
    return new Embedding(props);
  }

  public normalize(): Embedding {
    const norm = Math.sqrt(
      this.props.vector.reduce((sum, v) => sum + v * v, 0),
    );
    if (norm === 0) return this;
    const normalizedVector = this.props.vector.map((v) => v / norm);
    return new Embedding({
      ...this.props,
      vector: normalizedVector,
    });
  }

  public toPrimitives(): EmbeddingProps {
    return { ...this.props, vector: [...this.props.vector] };
  }
}
