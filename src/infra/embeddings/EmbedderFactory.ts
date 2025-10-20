import { EMBEDDING_CONFIG } from '@/config/embeddings.config';
import { Embedder } from './Embedder';
import { IEmbedder } from './types';
import { createLogger } from '@/infra/logger/createLogger';

let singleton: IEmbedder | null = null;

export function getEmbedder(): IEmbedder {
  if (!singleton) {
    const logger = createLogger('embedder');
    singleton = new Embedder(EMBEDDING_CONFIG, logger);
  }
  return singleton;
}
