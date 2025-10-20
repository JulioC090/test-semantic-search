import { expect } from 'vitest';

export function expectImmutable(obj: object) {
  expect(Object.isFrozen(obj)).toBe(true);
}
