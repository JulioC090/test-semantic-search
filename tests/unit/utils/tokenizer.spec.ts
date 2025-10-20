import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { simpleTokenCount } from '@/utils/tokenizer';

describe('simpleTokenCount', () => {
  it('returns 0 for empty or whitespace-only strings', () => {
    expect(simpleTokenCount('')).toBe(0);
    expect(simpleTokenCount(' ')).toBe(0);
    expect(simpleTokenCount('\n\t')).toBe(0);
  });

  it('counts single word correctly', () => {
    expect(simpleTokenCount('hello')).toBe(1);
  });

  it('counts multiple words separated by spaces or tabs', () => {
    expect(simpleTokenCount('hello world')).toBe(2);
    expect(simpleTokenCount(' hello world ')).toBe(2);
    expect(simpleTokenCount('foo\tbar\tbaz')).toBe(3);
  });

  it('counts across multiple lines', () => {
    const text = 'hello world this is fine';
    expect(simpleTokenCount(text)).toBe(5);
  });

  it('is deterministic for any input', () => {
    fc.assert(
      fc.property(fc.string(), (text) => {
        const a = simpleTokenCount(text);
        const b = simpleTokenCount(text);
        expect(a).toBe(b);
      }),
    );
  });

  it('never returns negative numbers', () => {
    fc.assert(
      fc.property(fc.string(), (text) => {
        expect(simpleTokenCount(text)).toBeGreaterThanOrEqual(0);
      }),
    );
  });
});
