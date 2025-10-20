import { SqliteClient } from '@/infra/db/SqliteClient';
import Database from 'better-sqlite3';
import { Embedding } from '@/domain/entities/Embedding';
import {
  EmbeddingMapper,
  RawEmbeddingRow,
} from '@/application/mappers/EmbeddingMapper';

export class SqliteEmbeddingRepository {
  private db: Database.Database;

  private insertStmt: Database.Statement;
  private findByChunkStmt: Database.Statement;
  private findByIdStmt: Database.Statement;
  private searchStmt: Database.Statement;

  constructor(client: SqliteClient) {
    this.db = client.getConnection();

    this.insertStmt = this.db.prepare(`
      INSERT INTO document_embeddings (chunk_id, embedding, source_type)
      VALUES (?, ?, ?)
    `);

    this.findByChunkStmt = this.db.prepare(`
      SELECT * FROM document_embeddings WHERE chunk_id = ?
    `);

    this.searchStmt = this.db.prepare(`
      SELECT id, chunk_id, vec_distance_cosine(embedding, ?) AS distance
      FROM document_embeddings
      ORDER BY distance ASC
      LIMIT ?
    `);

    this.findByIdStmt = this.db.prepare(`
      SELECT id, chunk_id, embedding, source_type
      FROM document_embeddings
      WHERE id = ?
    `);
  }

  public save(entity: Embedding): Embedding {
    const persistence = EmbeddingMapper.toPersistence(entity);

    const info = this.insertStmt.run(persistence);
    const id = Number(info.lastInsertRowid);

    const row = this.findByChunkStmt.get({
      chunk_id: persistence.chunk_id,
    }) as RawEmbeddingRow;

    return EmbeddingMapper.toDomain({ ...row, id });
  }

  public findByChunkId(chunkId: number): Embedding | null {
    const row = this.findByChunkStmt.get({
      chunk_id: chunkId,
    }) as RawEmbeddingRow;
    if (!row) return null;
    return EmbeddingMapper.toDomain(row);
  }

  public searchByEmbedding(queryEmbedding: number[], limit = 5) {
    const rows = this.searchStmt.all(
      new Float32Array(queryEmbedding),
      limit,
    ) as Array<{ id: number; chunk_id: number; distance: number }>;

    return rows.map((r) => ({
      id: r.id,
      chunkId: r.chunk_id,
      distance: r.distance,
    }));
  }

  public bulkInsert(embeddings: Embedding[]): Embedding[] {
    const tx = this.db.transaction((list: Embedding[]) => {
      const inserted: Embedding[] = [];

      for (const embedding of list) {
        const persistence = EmbeddingMapper.toPersistence(embedding);

        const info = this.insertStmt.run(
          persistence.chunk_id,
          persistence.embedding,
          persistence.source_type,
        );

        const id = Number(info.lastInsertRowid);
        const row = this.findByIdStmt.get(id) as RawEmbeddingRow;
        inserted.push(EmbeddingMapper.toDomain(row));
      }

      return inserted;
    });

    return tx(embeddings);
  }
}
