import { describe, expect, it } from 'vitest';
import * as z from 'zod';
import * as zm from 'zod/mini';
import { createCheck, type CheckDefinition } from './check.js';

const evenLength: CheckDefinition = {
  format: 'even_length',
  validate: (value) => value.length % 2 === 0,
  messages: { en: 'Length must be even', it: 'La lunghezza deve essere pari' },
};

describe('createCheck', () => {
  it('works with Zod', () => {
    const schema = z.string().check(createCheck(evenLength));

    expect(schema.parse('ab')).toBe('ab');

    const result = schema.safeParse('abc');
    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([
      expect.objectContaining({
        code: 'custom',
        message: 'Length must be even',
        params: { format: 'even_length' },
        path: [],
      }),
    ]);
  });

  it('works with Zod Mini', () => {
    const schema = zm.string().check(createCheck(evenLength));

    expect(schema.parse('ab')).toBe('ab');
    expect(schema.safeParse('abc').error?.issues[0]?.message).toBe(
      'Length must be even',
    );
  });

  it('uses the Italian message when locale is "it"', () => {
    const schema = z.string().check(createCheck(evenLength, { locale: 'it' }));

    expect(schema.safeParse('abc').error?.issues[0]?.message).toBe(
      'La lunghezza deve essere pari',
    );
  });

  it('prefers a custom message over the locale', () => {
    const schema = z
      .string()
      .check(createCheck(evenLength, { locale: 'it', message: 'Nope' }));

    expect(schema.safeParse('abc').error?.issues[0]?.message).toBe('Nope');
  });

  it('reports the path of the field inside an object', () => {
    const schema = z.object({
      code: z.string().check(createCheck(evenLength)),
    });

    expect(schema.safeParse({ code: 'abc' }).error?.issues[0]?.path).toEqual([
      'code',
    ]);
  });

  it('runs after the base string validation', () => {
    const schema = z.string().check(createCheck(evenLength));

    expect(schema.safeParse(42).error?.issues[0]?.code).toBe('invalid_type');
  });
});
