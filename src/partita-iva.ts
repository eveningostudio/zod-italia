import type * as core from 'zod/v4/core';
import { createCheck, type CheckOptions } from './core/check.js';

const PATTERN = /^\d{11}$/;

/**
 * Returns `true` if `value` is a valid partita IVA: 11 digits, not all zero,
 * with a correct check digit (Luhn algorithm).
 *
 * Expects digits only, without the `IT` prefix.
 */
export function isPartitaIva(value: string): boolean {
  if (!PATTERN.test(value) || /^0+$/.test(value)) return false;

  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const digit = Number(value.charAt(i));
    if (i % 2 === 0) {
      sum += digit;
    } else {
      const doubled = digit * 2;
      sum += doubled > 9 ? doubled - 9 : doubled;
    }
  }
  return (10 - (sum % 10)) % 10 === Number(value.charAt(10));
}

/** Zod check for a partita IVA. See {@link isPartitaIva}. */
export function partitaIva(options: CheckOptions = {}): core.$ZodCheck<string> {
  return createCheck(
    {
      format: 'partita_iva',
      validate: isPartitaIva,
      messages: { en: 'Invalid partita IVA', it: 'Partita IVA non valida' },
    },
    options,
  );
}
