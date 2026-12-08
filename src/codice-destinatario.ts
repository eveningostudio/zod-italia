import type * as core from 'zod/v4/core';
import { createCheck, type CheckOptions } from './core/check.js';

const PRIVATE_PATTERN = /^[A-Z0-9]{7}$/;
const PUBLIC_ADMINISTRATION_PATTERN = /^[A-Z0-9]{6}$/;

export interface CodiceDestinatarioOptions {
  /**
   * Also accept the 6-character "codice univoco ufficio" used to invoice the
   * public administration. Defaults to `false`.
   */
  allowPublicAdministration?: boolean;
}

/**
 * Returns `true` if `value` has the format of a codice destinatario for the
 * Sistema di Interscambio (SDI) of Italian e-invoicing: 7 uppercase letters or
 * digits (`0000000` is valid: the invoice is delivered via PEC or to the
 * recipient's tax drawer).
 */
export function isCodiceDestinatario(
  value: string,
  options: CodiceDestinatarioOptions = {},
): boolean {
  return (
    PRIVATE_PATTERN.test(value) ||
    (options.allowPublicAdministration === true &&
      PUBLIC_ADMINISTRATION_PATTERN.test(value))
  );
}

/** Zod check for a codice destinatario SDI. See {@link isCodiceDestinatario}. */
export function codiceDestinatario(
  options: CodiceDestinatarioOptions & CheckOptions = {},
): core.$ZodCheck<string> {
  return createCheck(
    {
      format: 'codice_destinatario',
      validate: (value) => isCodiceDestinatario(value, options),
      messages: {
        en: 'Invalid codice destinatario (SDI recipient code)',
        it: 'Codice destinatario non valido',
      },
    },
    options,
  );
}
