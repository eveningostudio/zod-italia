import { describe, expect, it } from 'vitest';
import * as z from 'zod';
import {
  codiceDestinatario,
  isCodiceDestinatario,
} from './codice-destinatario.js';

describe('isCodiceDestinatario', () => {
  it.each(['0000000', 'M5UXCR1', 'KRRH6B9'])('accepts %s', (value) => {
    expect(isCodiceDestinatario(value)).toBe(true);
  });

  it.each(['', 'M5UXCR', 'M5UXCR12', 'm5uxcr1', 'M5U-CR1'])(
    'rejects "%s"',
    (value) => {
      expect(isCodiceDestinatario(value)).toBe(false);
    },
  );

  it('accepts 6-character public administration codes when enabled', () => {
    expect(isCodiceDestinatario('UFQ3T1')).toBe(false);
    expect(
      isCodiceDestinatario('UFQ3T1', { allowPublicAdministration: true }),
    ).toBe(true);
  });
});

describe('codiceDestinatario check', () => {
  it('validates with Zod, in Italian', () => {
    const schema = z.string().check(codiceDestinatario({ locale: 'it' }));
    expect(schema.parse('0000000')).toBe('0000000');
    expect(schema.safeParse('123').error?.issues[0]).toMatchObject({
      message: 'Codice destinatario non valido',
      params: { format: 'codice_destinatario' },
    });
  });
});
