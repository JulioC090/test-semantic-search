export type EmbedderConfig = {
  model: string;
  pooling?: 'mean' | 'none' | 'cls';
  normalize?: boolean;
  dimensions: number;
};

export type EmbeddingResult = {
  vector: number[];
  dims: number;
};

export interface IEmbedder {
  embed(text: string): Promise<EmbeddingResult>;
}
