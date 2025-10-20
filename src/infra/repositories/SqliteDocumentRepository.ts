import { DocumentMapper } from '@/application/mappers/DocumentMapper';
import { Document } from '@/domain/entities/Document';
import {
  DocumentRepository,
  Paginated,
} from '@/domain/repositories/interfaces';
import { SqliteClient } from '@/infra/db/SqliteClient';
import Database from 'better-sqlite3';

type DocumentRow = {
  id: number;
  path: string;
  title: string;
  author?: string;
  checksum: string;
  version: number;
  size_bytes?: number;
  created_at: string;
  updated_at: string;
};

export class SqliteDocumentRepository implements DocumentRepository {
  private db: Database.Database;
  private insertStmt: Database.Statement;
  private updateStmt: Database.Statement;
  private findByIdStmt: Database.Statement;
  private findByChecksumStmt: Database.Statement;
  private findByPathStmt: Database.Statement;
  private countStmt: Database.Statement;
  private listStmt: Database.Statement;

  constructor(client: SqliteClient) {
    this.db = client.getConnection();

    this.insertStmt = this.db.prepare(`
      INSERT INTO documents (path, title, author, checksum, version, size_bytes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    this.updateStmt = this.db.prepare(`
      UPDATE documents
      SET path=@path, title=@title, author=@author,
          checksum=@checksum, version=@version,
          size_bytes=@sizeBytes, updated_at=@updatedAt
      WHERE id=@id
    `);

    this.findByIdStmt = this.db.prepare(`
      SELECT * FROM documents WHERE id = ?
    `);

    this.findByChecksumStmt = this.db.prepare(`
      SELECT * FROM documents WHERE checksum = ?
    `);

    this.findByPathStmt = this.db.prepare(`
      SELECT * FROM documents WHERE path = ?
    `);

    this.countStmt = this.db.prepare(`SELECT COUNT(1) AS count FROM documents`);

    this.listStmt = this.db.prepare(`
      SELECT * FROM documents
      ORDER BY created_at DESC
      LIMIT @limit OFFSET @offset
    `);
  }

  public save(document: Document): Document {
    const tx = this.db.transaction((doc: Document) => {
      const row = DocumentMapper.toPersistence(doc);
      const now = new Date().toISOString();

      if (!doc.id) {
        const info = this.insertStmt.run(
          row.path,
          row.title,
          row.author,
          row.checksum,
          row.version,
          row.size_bytes,
          now,
          now,
        );

        const id = Number(info.lastInsertRowid);
        const inserted = this.findByIdStmt.get(id) as DocumentRow;
        return DocumentMapper.toDomain(inserted)!;
      } else {
        this.updateStmt.run({
          id: row.id,
          path: row.path,
          title: row.title,
          author: row.author,
          checksum: row.checksum,
          version: row.version,
          sizeBytes: row.size_bytes,
          updatedAt: now,
        });

        const updated = this.findByIdStmt.get(row.id) as DocumentRow;
        return DocumentMapper.toDomain(updated)!;
      }
    });

    try {
      return tx(document);
    } catch (err: unknown) {
      if (
        typeof err === 'object' &&
        err !== null &&
        'code' in err &&
        'message' in err
      ) {
        const code = err.code;
        const message = (err.message as string).toLowerCase();

        if (code === 'SQLITE_CONSTRAINT_UNIQUE') {
          if (message.includes('checksum')) {
            throw new Error('Document with same checksum already exists');
          }

          if (message.includes('path')) {
            throw new Error('Document with same path already exists');
          }
        }
      }

      throw err;
    }
  }

  public findById(id: number): Document | null {
    const row = this.findByIdStmt.get(id) as DocumentRow | undefined;
    return row ? DocumentMapper.toDomain(row) : null;
  }

  public findByChecksum(checksum: string): Document | null {
    const row = this.findByChecksumStmt.get(checksum) as
      | DocumentRow
      | undefined;
    return row ? DocumentMapper.toDomain(row) : null;
  }

  public findByPath(pathValue: string): Document | null {
    const row = this.findByPathStmt.get(pathValue) as DocumentRow | undefined;
    return row ? DocumentMapper.toDomain(row) : null;
  }

  public deleteById(id: number): void {
    this.db.prepare(`DELETE FROM documents WHERE id = ?`).run(id);
  }

  public list(page = 1, perPage = 20): Paginated<Document> {
    if (page < 1) page = 1;
    if (perPage < 1) perPage = 1;

    const offset = (page - 1) * perPage;

    const rows = this.listStmt.all({
      limit: perPage,
      offset,
    }) as DocumentRow[];

    const items = rows.map((r) => DocumentMapper.toDomain(r)!);

    const totalRow = this.countStmt.get() as { count: number };
    const total = Number(totalRow?.count);

    return { items, total, page, perPage };
  }
}
