import { IEmbedder } from '@/infra/embeddings/types';
import { Logger } from 'pino';
import {
  DocumentChunkMetaRepository,
  EmbeddingRepository,
} from '@/domain/repositories/interfaces';

export class SearchSemanticUseCase {
  private readonly embeddingRepo: EmbeddingRepository;
  private readonly chunkRepo: DocumentChunkMetaRepository;
  private readonly embedder: IEmbedder;
  private readonly logger: Logger;

  constructor(deps: {
    embeddingRepo: EmbeddingRepository;
    chunkRepo: DocumentChunkMetaRepository;
    embedder: IEmbedder;
    logger: Logger;
  }) {
    this.embeddingRepo = deps.embeddingRepo;
    this.chunkRepo = deps.chunkRepo;
    this.embedder = deps.embedder;
    this.logger = deps.logger;
  }

  public async execute(query: string, limit = 5) {
    if (!query.trim()) {
      throw new Error('Search query cannot be empty.');
    }

    this.logger.info({ query }, 'Performing semantic search...');

    const { vector: queryEmbedding, dims } = await this.embedder.embed(query);
    this.logger.debug({ dims }, 'Query embedding generated.');

    const results = this.embeddingRepo.searchByEmbedding(queryEmbedding, limit);
    this.logger.debug(
      { count: results.length },
      'Raw search results retrieved.',
    );

    const enrichedResults = [];
    for (const r of results) {
      const chunk = this.chunkRepo.findById(r.chunkId);
      if (!chunk) {
        this.logger.warn({ chunkId: r.chunkId }, 'Chunk not found, skipping.');
        continue;
      }

      const { content, documentId, chunkIndex } = chunk.toPrimitives();
      enrichedResults.push({
        distance: r.distance,
        content,
        documentId,
        chunkIndex,
      });
    }

    this.logger.info(
      { count: enrichedResults.length },
      'Semantic search completed successfully.',
    );

    return enrichedResults;
  }
}
