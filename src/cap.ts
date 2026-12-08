import type * as core from 'zod/v4/core';
import { createCheck, type CheckOptions } from './core/check.js';

const PATTERN = /^\d{5}$/;

/**
 * Returns `true` if `value` has the format of an Italian CAP (codice di
 * avviamento postale): exactly 5 digits. It does not check that the CAP is
 * assigned to a municipality.
 */
export function isCap(value: string): boolean {
  return PATTERN.test(value);
}

/** Zod check for an Italian CAP. See {@link isCap}. */
export function cap(options: CheckOptions = {}): core.$ZodCheck<string> {
  return createCheck(
    {
      format: 'cap',
      validate: isCap,
      messages: { en: 'Invalid CAP (postal code)', it: 'CAP non valido' },
    },
    options,
  );
}
