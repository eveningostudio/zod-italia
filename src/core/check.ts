import * as core from 'zod/v4/core';

/** Languages the built-in error messages are available in. */
export type Locale = 'en' | 'it';

export type Messages = Readonly<Record<Locale, string>>;

export interface CheckOptions {
  /** Language of the built-in error message. Defaults to `'en'`. */
  locale?: Locale;
  /** Custom error message. Takes precedence over `locale`. */
  message?: string;
}

export interface CheckDefinition {
  /** Machine-readable identifier, exposed as `issue.params.format`. */
  format: string;
  /** Pure predicate: returns `true` when the value is valid. */
  validate: (value: string) => boolean;
  messages: Messages;
}

export function resolveMessage(
  messages: Messages,
  options: CheckOptions = {},
): string {
  return options.message ?? messages[options.locale ?? 'en'];
}

/**
 * Builds a Zod check from a predicate.
 *
 * The check is created with `zod/v4/core` only, so it can be attached with
 * `.check()` to a string schema from both `zod` and `zod/mini`.
 */
export function createCheck(
  definition: CheckDefinition,
  options: CheckOptions = {},
): core.$ZodCheck<string> {
  const message = resolveMessage(definition.messages, options);

  const check: core.$ZodCheck<string> = core._check<string>(
    (payload) => {
      if (definition.validate(payload.value)) return;
      payload.issues.push({
        code: 'custom',
        input: payload.value,
        inst: check,
        message,
        params: { format: definition.format },
        continue: true,
      });
    },
    { error: message },
  );

  return check;
}
