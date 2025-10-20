import { Document } from '@/domain/entities/Document';

export const baseDocumentProps = {
  path: ' /tmp/doc.txt ',
  title: ' Example Document ',
  checksum: 'abc123',
};

export const createDoc = (overrides = {}) =>
  Document.create({ ...baseDocumentProps, ...overrides });
