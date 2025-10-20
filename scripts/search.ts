import { SearchSemanticUseCase } from '@/application/usecases/SearchSemanticUseCase';
import { createSqliteClient } from '@/infra/db/createSqliteClient';
import { getEmbedder } from '@/infra/embeddings/EmbedderFactory';
import { createLogger } from '@/infra/logger/createLogger';
import { SqliteDocumentChunkMetaRepository } from '@/infra/repositories/SqliteDocumentChunkMetaRepository';
import { SqliteEmbeddingRepository } from '@/infra/repositories/SqliteEmbeddingRepository';
import chalk from 'chalk';

async function main() {
  const query = process.argv.slice(2).join(' ');
  if (!query) {
    console.error(chalk.red('❌ Missing query. Use:'));
    console.error(
      chalk.yellow("   pnpm tsx scripts/search.ts 'your search term'"),
    );
    process.exit(1);
  }

  const logger = createLogger('search');
  logger.info(`Starting semantic search for: "${query}"`);

  const client = createSqliteClient({ file: './data/dev.sqlite' });
  const embedder = getEmbedder();

  const embeddingRepo = new SqliteEmbeddingRepository(client);
  const chunkRepo = new SqliteDocumentChunkMetaRepository(client);

  const search = new SearchSemanticUseCase({
    embeddingRepo,
    chunkRepo,
    embedder,
    logger,
  });

  logger.info('Computing semantic similarity...');
  const results = await search.execute(query, 5);

  if (results.length === 0) {
    console.log(chalk.gray('No semantic matches found.'));
    process.exit(0);
  }

  console.log(chalk.greenBright('\n🧩 Results:\n'));

  results.forEach((r, i) => {
    const normalizedQuery = query.toLowerCase();
    const regex = new RegExp(`(${query})`, 'gi');

    let highlightedContent: string;
    const contentTrimmed = r.content.trim();

    if (contentTrimmed.toLowerCase() === normalizedQuery) {
      highlightedContent = chalk.yellow(contentTrimmed);
    } else {
      highlightedContent = contentTrimmed.replace(regex, chalk.yellow('$1'));
    }

    console.log(
      chalk.blue(
        `#${i + 1} [dist=${r.distance.toFixed(4)}] Doc:${r.documentId} Chunk:${r.chunkIndex}`,
      ) + `\n${highlightedContent}...\n`,
    );
  });

  logger.info('Search completed successfully.');
}

main().catch((err) => {
  console.error(chalk.red('❌ An unexpected error occurred:'));
  console.error(err);
  process.exit(1);
});
