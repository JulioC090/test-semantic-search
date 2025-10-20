import { pipeline, FeatureExtractionPipeline } from '@xenova/transformers';
import { EmbedderConfig, IEmbedder, EmbeddingResult } from './types';
import { Logger } from 'pino';

export class Embedder implements IEmbedder {
  private instance: FeatureExtractionPipeline | null = null;
  private initializing = false;

  constructor(
    private config: EmbedderConfig,
    private logger: Logger,
  ) {}

  private async init(): Promise<FeatureExtractionPipeline> {
    if (this.instance) return this.instance;

    if (this.initializing) {
      this.logger.debug('Waiting for embedder initialization...');
      await new Promise((resolve) => {
        const interval = setInterval(() => {
          if (this.instance) {
            clearInterval(interval);
            resolve(true);
          }
        }, 100);
      });
      return this.instance!;
    }

    this.initializing = true;
    this.logger.info(`Loading embedding model: ${this.config.model}`);
    try {
      const model = await pipeline('feature-extraction', this.config.model);
      this.instance = model;
      this.logger.info('Embedding model loaded successfully.');
      return model;
    } catch (err) {
      this.logger.error({ err }, 'Failed to load embedding model.');
      throw err;
    } finally {
      this.initializing = false;
    }
  }

  public async embed(text: string): Promise<EmbeddingResult> {
    if (!text.trim()) {
      throw new Error('Cannot embed an empty string.');
    }

    const model = await this.init();
    this.logger.debug(
      { textPreview: text.slice(0, 40) },
      'Generating embedding...',
    );
    const output = await model(text, {
      pooling: this.config.pooling,
      normalize: this.config.normalize,
    });

    const vector = Array.from(output.data);
    this.logger.debug(
      { dims: vector.length },
      'Embedding generated successfully.',
    );
    return { vector, dims: vector.length };
  }
}
