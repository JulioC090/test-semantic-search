import {
  DocumentChunkMetaMapper,
  RawDocumentChunkMetaRow,
} from '@/application/mappers/DocumentChunkMetaMapper';
import { DocumentChunkMeta } from '@/domain/entities/DocumentChunkMeta';
import { DocumentChunkMetaRepository } from '@/domain/repositories/interfaces';
import { SqliteClient } from '@/infra/db/SqliteClient';
import Database from 'better-sqlite3';

export class SqliteDocumentChunkMetaRepository
  implements DocumentChunkMetaRepository
{
  private db: Database.Database;

  private insertStmt: Database.Statement;
  private findByIdStmt: Database.Statement;
  private findByDocumentIdStmt: Database.Statement;
  private deleteByIdStmt: Database.Statement;

  constructor(client: SqliteClient) {
    this.db = client.getConnection();

    this.insertStmt = this.db.prepare(
      `INSERT INTO document_chunks_meta (
        document_id, chunk_index, start_line, start_col, end_line, end_col, token_count, content, content_checksum, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );

    this.findByIdStmt = this.db.prepare(
      `SELECT * FROM document_chunks_meta WHERE id = ?`,
    );

    this.findByDocumentIdStmt = this.db.prepare(
      `SELECT * FROM document_chunks_meta WHERE document_id = ? ORDER BY chunk_index ASC`,
    );

    this.deleteByIdStmt = this.db.prepare(
      `DELETE FROM document_chunks_meta WHERE id = ?`,
    );
  }

  public save(chunk: DocumentChunkMeta): DocumentChunkMeta {
    const tx = this.db.transaction((entity: DocumentChunkMeta) => {
      const persistence = DocumentChunkMetaMapper.toPersistence(entity);

      const info = this.insertStmt.run(
        persistence.document_id,
        persistence.chunk_index,
        persistence.start_line,
        persistence.start_col,
        persistence.end_line,
        persistence.end_col,
        persistence.token_count,
        persistence.content,
        persistence.content_checksum,
        persistence.created_at,
      );

      const id = Number(info.lastInsertRowid);
      const row = this.findByIdStmt.get(id) as RawDocumentChunkMetaRow;
      return DocumentChunkMetaMapper.toDomain(row);
    });

    return tx(chunk);
  }

  public findById(id: number): DocumentChunkMeta | null {
    const row = this.findByIdStmt.get(id) as RawDocumentChunkMetaRow;
    if (!row) return null;
    return DocumentChunkMetaMapper.toDomain(row);
  }

  public findByDocumentId(documentId: number): DocumentChunkMeta[] {
    const rows = this.findByDocumentIdStmt.all(
      documentId,
    ) as RawDocumentChunkMetaRow[];
    return rows.map(DocumentChunkMetaMapper.toDomain);
  }

  public deleteById(id: number): void {
    this.deleteByIdStmt.run(id);
  }

  public bulkInsert(chunks: DocumentChunkMeta[]): DocumentChunkMeta[] {
    const tx = this.db.transaction((list: DocumentChunkMeta[]) => {
      const inserted: DocumentChunkMeta[] = [];

      for (const chunk of list) {
        const persistence = DocumentChunkMetaMapper.toPersistence(chunk);

        const info = this.insertStmt.run(
          persistence.document_id,
          persistence.chunk_index,
          persistence.start_line,
          persistence.start_col,
          persistence.end_line,
          persistence.end_col,
          persistence.token_count,
          persistence.content,
          persistence.content_checksum,
          persistence.created_at,
        );

        const id = Number(info.lastInsertRowid);
        const row = this.findByIdStmt.get(id) as RawDocumentChunkMetaRow;
        inserted.push(DocumentChunkMetaMapper.toDomain(row));
      }

      return inserted;
    });

    return tx(chunks);
  }
}
