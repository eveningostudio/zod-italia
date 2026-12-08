import { describe, expect, it } from 'vitest';
import * as z from 'zod';
import { isTarga, targa } from './targa.js';

describe('isTarga', () => {
  it.each(['AB123CD', 'GZ999ZZ', 'EX000AA'])(
    'accepts car plate %s',
    (value) => {
      expect(isTarga(value)).toBe(true);
    },
  );

  it.each([
    ['forbidden letter I', 'AI123CD'],
    ['forbidden letter O', 'AB123CO'],
    ['forbidden letter Q', 'QB123CD'],
    ['forbidden letter U', 'AB123UD'],
    ['lowercase', 'ab123cd'],
    ['spaces', 'AB 123 CD'],
    ['too many digits', 'AB1234CD'],
    ['old provincial plate', 'MI123456'],
    ['motorcycle plate (not enabled)', 'AB12345'],
  ])('rejects %s', (_case, value) => {
    expect(isTarga(value)).toBe(false);
  });

  it('accepts motorcycle plates when enabled', () => {
    expect(isTarga('AB12345', { vehicles: ['motorcycle'] })).toBe(true);
    expect(isTarga('AB123CD', { vehicles: ['motorcycle'] })).toBe(false);
    expect(isTarga('AB123CD', { vehicles: ['car', 'motorcycle'] })).toBe(true);
  });
});

describe('targa check', () => {
  it('validates with Zod', () => {
    const schema = z.string().check(targa({ vehicles: ['car', 'motorcycle'] }));
    expect(schema.parse('AB12345')).toBe('AB12345');
    expect(schema.safeParse('AB1234').error?.issues[0]).toMatchObject({
      message: 'Invalid license plate',
      params: { format: 'targa' },
    });
  });
});
