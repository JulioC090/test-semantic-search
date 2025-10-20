export type DocumentProps = {
  id?: number;
  path: string;
  title: string;
  author?: string;
  checksum: string;
  version?: number;
  sizeBytes?: number;
  createdAt?: Date;
  updatedAt?: Date;
};

export class Document {
  private props: Required<Omit<DocumentProps, 'id' | 'author'>> & {
    id?: number;
    author?: string;
  };

  private constructor(props: DocumentProps) {
    const now = new Date();
    this.props = Object.freeze({
      id: props.id,
      path: props.path.trim(),
      title: props.title.trim(),
      author: props.author,
      checksum: props.checksum,
      version: props.version ?? 1,
      sizeBytes: props.sizeBytes ?? 0,
      createdAt: props.createdAt ?? now,
      updatedAt: props.updatedAt ?? now,
    });

    this.assertInvariants();
    Object.freeze(this);
  }

  get id(): number | undefined {
    return this.props.id;
  }

  get path(): string {
    return this.props.path;
  }

  get title(): string {
    return this.props.title;
  }

  get author(): string | undefined {
    return this.props.author;
  }

  get checksum(): string {
    return this.props.checksum;
  }

  get version(): number {
    return this.props.version;
  }

  get sizeBytes(): number {
    return this.props.sizeBytes;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  private assertInvariants(): void {
    if (!this.props.path) throw new Error('Document.path is required');
    if (!this.props.title) throw new Error('Document.title is required');
    if (!this.props.checksum) throw new Error('Document.checksum is required');

    if (this.props.version < 1 || !Number.isInteger(this.props.version))
      throw new Error('Document.version must be an integer >= 1');

    if (
      (this.props.sizeBytes && this.props.sizeBytes < 0) ||
      !Number.isInteger(this.props.sizeBytes)
    )
      throw new Error('Document.sizeBytes must be integer >= 0');
  }

  static create(props: DocumentProps): Document {
    return new Document(props);
  }

  static reconstitute(props: DocumentProps): Document {
    if (props.id == null)
      throw new Error('Reconstitute requires id to be provided');
    return new Document(props);
  }

  public bumpVersion(): Document {
    return new Document({
      ...this.props,
      version: this.version + 1,
      updatedAt: new Date(),
    });
  }

  public updateTitle(newTitle: string): Document {
    if (!newTitle.trim()) throw new Error('title cannot be empty');
    return new Document({
      ...this.props,
      title: newTitle.trim(),
      updatedAt: new Date(),
    });
  }

  public updateChecksum(newChecksum: string): Document {
    if (!newChecksum.trim()) throw new Error('checksum cannot be empty');
    return new Document({
      ...this.props,
      checksum: newChecksum.trim(),
      updatedAt: new Date(),
    });
  }

  public toPrimitives(): DocumentProps {
    return { ...this.props };
  }
}
