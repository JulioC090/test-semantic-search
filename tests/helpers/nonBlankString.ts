import fc from 'fast-check';

export const nonBlankString = fc
  .string({ minLength: 1 })
  .filter((s) => s.trim().length > 0);
