import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Document } from '@/domain/entities/Document';
import fc from 'fast-check';
import { expectImmutable } from '@/tests/helpers/expectImmutable';
import { nonBlankString } from '@/tests/helpers/nonBlankString';
import { baseDocumentProps, createDoc } from '@/tests/fixtures/documentFixture';

const ERRORS = {
  PATH_REQUIRED: /Document.path is required/,
  TITLE_REQUIRED: /Document.title is required/,
  CHECKSUM_REQUIRED: /Document.checksum is required/,
  VERSION_INVALID: /Document.version must be an integer >= 1/,
  SIZE_INVALID: /Document.sizeBytes must be integer >= 0/,
};

describe('Document Entity', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-01-01T00:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('Creation', () => {
    it('creates a normalized document with defaults', () => {
      const doc = createDoc();
      expect(doc).toBeInstanceOf(Document);
      expect(doc.path).toBe('/tmp/doc.txt');
      expect(doc.title).toBe('Example Document');
      expect(doc.version).toBe(1);
      expect(doc.sizeBytes).toBe(0);
      expect(doc.createdAt).toBeInstanceOf(Date);
      expect(doc.updatedAt).toBeInstanceOf(Date);
      expectImmutable(doc);
    });

    it.each([
      ['path', { path: '' }, ERRORS.PATH_REQUIRED],
      ['title', { title: '' }, ERRORS.TITLE_REQUIRED],
      ['checksum', { checksum: '' }, ERRORS.CHECKSUM_REQUIRED],
    ])('throws if %s is missing', (_, patch, regex) => {
      expect(() => createDoc(patch)).toThrow(regex);
    });

    it.each([
      [{ version: 0 }, ERRORS.VERSION_INVALID],
      [{ version: 1.5 }, ERRORS.VERSION_INVALID],
      [{ sizeBytes: -10 }, ERRORS.SIZE_INVALID],
      [{ sizeBytes: 1.2 }, ERRORS.SIZE_INVALID],
    ])('validates numeric invariants', (patch, regex) => {
      expect(() => createDoc(patch)).toThrow(regex);
    });
  });

  describe('Updates', () => {
    describe('title updates', () => {
      it('updates title and trims whitespace', () => {
        const doc = createDoc();
        vi.advanceTimersByTime(1000);
        const newDoc = doc.updateTitle(' New Title ');
        expect(newDoc.title).toBe('New Title');
        expect(newDoc.updatedAt.getTime()).toBeGreaterThan(
          doc.updatedAt.getTime(),
        );
      });

      it('throws when updating with empty title', () => {
        const doc = createDoc();
        expect(() => doc.updateTitle(' ')).toThrow(/title cannot be empty/);
      });
    });

    describe('checksum updates', () => {
      it('updates checksum correctly', () => {
        const doc = createDoc();
        vi.advanceTimersByTime(500);
        const newDoc = doc.updateChecksum(' newchecksum ');
        expect(newDoc.checksum).toBe('newchecksum');
        expect(newDoc.version).toBe(doc.version);
        expect(newDoc.updatedAt.getTime()).toBeGreaterThan(
          doc.updatedAt.getTime(),
        );
      });
      it('throws when updating with empty checksum', () => {
        const doc = createDoc();
        expect(() => doc.updateChecksum(' ')).toThrow(
          /checksum cannot be empty/,
        );
      });
    });

    it('increments version immutably', () => {
      const original = createDoc();
      vi.advanceTimersByTime(1000);
      const bumped = original.bumpVersion();

      expect(bumped.version).toBe(original.version + 1);
      expect(bumped.updatedAt.getTime()).toBeGreaterThan(
        original.updatedAt.getTime(),
      );
      expectImmutable(bumped);
    });
  });

  describe('Reconstitution', () => {
    it('restores persisted entity by id', () => {
      const doc = Document.reconstitute({ ...baseDocumentProps, id: 42 });
      expect(doc.id).toBe(42);
      expect(doc).toBeInstanceOf(Document);
    });

    it('requires id for reconstitution', () => {
      expect(() => Document.reconstitute(baseDocumentProps)).toThrow(/id/);
    });

    it('keeps author undefined if absent', () => {
      const doc = Document.reconstitute({
        ...baseDocumentProps,
        id: 11,
        author: undefined,
      });
      expect(doc.author).toBeUndefined();
    });
  });

  describe('Serialization', () => {
    it('converts to plain object snapshot', () => {
      const doc = createDoc({ sizeBytes: 10 });
      const obj = doc.toPrimitives();
      expect(obj).toMatchObject({
        path: '/tmp/doc.txt',
        title: 'Example Document',
        checksum: 'abc123',
        version: 1,
        sizeBytes: 10,
      });
    });

    it('ensures round-trip consistency', () => {
      const original = createDoc({ id: 7, sizeBytes: 256 });
      const restored = Document.reconstitute(original.toPrimitives());
      expect(restored.toPrimitives()).toMatchObject(original.toPrimitives());
    });

    it('produces deep copies', () => {
      const doc = createDoc();
      const primitives = doc.toPrimitives();
      primitives.title = 'Changed';
      expect(doc.title).not.toBe('Changed');
    });
  });

  describe('Author', () => {
    it('exposes author when defined', () => {
      const doc = createDoc({ author: 'Alice' });
      expect(doc.author).toBe('Alice');
    });

    it('returns undefined when not provided', () => {
      const doc = createDoc();
      expect(doc.author).toBeUndefined();
    });
  });

  describe('Property-based validation', () => {
    it('always creates valid documents for non-empty inputs', () => {
      fc.assert(
        fc.property(
          fc.record({
            path: nonBlankString,
            title: nonBlankString,
            checksum: nonBlankString,
            sizeBytes: fc.nat(),
          }),
          (props) => {
            const doc = Document.create(props);
            expect(doc.version).toBeGreaterThanOrEqual(1);
            expect(doc.sizeBytes).toBeGreaterThanOrEqual(0);
          },
        ),
      );
    });
  });
});
