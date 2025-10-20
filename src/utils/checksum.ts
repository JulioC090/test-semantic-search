import crypto from 'node:crypto';
import fs from 'node:fs';

export async function computeFileChecksum(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('error', (err) => reject(err));
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
  });
}

export function computeStringChecksum(content: string): string {
  return crypto.createHash('sha256').update(content).digest('hex');
}
