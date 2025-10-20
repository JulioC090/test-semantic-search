import fs from 'node:fs';
import path from 'node:path';
import { computeFileChecksum } from '@/utils/checksum';
import { Document } from '@/domain/entities/Document';

export class DocumentFactory {
  static async fromFile(filePath: string): Promise<Document> {
    if (!fs.existsSync(filePath))
      throw new Error(`File not found: ${filePath}`);

    const stats = fs.statSync(filePath);
    const checksum = await computeFileChecksum(filePath);

    return Document.create({
      path: filePath,
      title: path.basename(filePath),
      checksum,
      sizeBytes: stats.size,
    });
  }
}
