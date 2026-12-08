# zod-italia

[![CI](https://github.com/eveningostudio/zod-italia/actions/workflows/ci.yml/badge.svg)](https://github.com/eveningostudio/zod-italia/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/zod-italia)](https://www.npmjs.com/package/zod-italia)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[Zod 4](https://zod.dev) checks for Italian identifiers: **codice fiscale**,
**partita IVA**, **IBAN**, **CAP**, **license plates** and **codice destinatario SDI**.

- Works with **Zod** and **Zod Mini**
- Error messages in **English** and **Italian**, without touching Zod's global config
- Typed decoding of the codice fiscale (sex, birth date, place of birth)
- Zero runtime dependencies (`zod` is a peer dependency), ESM, tree-shakable
- Tested against independent implementations with property-based tests

## Install

```bash
npm install zod-italia zod
```

Requires `zod` 4.1 or later and Node.js 22.12 or later (or any modern bundler).

## Quick start

Every validator is a Zod **check**: attach it to a string schema with `.check()`.

```ts
import * as z from 'zod';
import { codiceFiscale, iban, partitaIva } from 'zod-italia';

const Customer = z.object({
  codiceFiscale: z.string().check(codiceFiscale()),
  partitaIva: z.string().check(partitaIva()),
  iban: z.string().check(iban()),
});

Customer.parse({
  codiceFiscale: 'RSSMRA85T10A562S',
  partitaIva: '01114601006',
  iban: 'IT60X0542811101000000123456',
});
```

### Zod Mini

The same checks work with [Zod Mini](https://zod.dev/packages/mini), because
they are built only on `zod/v4/core`:

```ts
import * as z from 'zod/mini';
import { codiceFiscale } from 'zod-italia';

const schema = z.string().check(codiceFiscale());
```

### Plain functions

Each check has a predicate you can use without Zod:

```ts
import { isCodiceFiscale, isPartitaIva } from 'zod-italia';

isPartitaIva('01114601006'); // true
```

## Validators

| Check                  | Predicate              | Validates                                                                                      |
| ---------------------- | ---------------------- | ---------------------------------------------------------------------------------------------- |
| `codiceFiscale()`      | `isCodiceFiscale`      | Format, surname/name encoding, birth date, place code, check character, omocodia               |
| `partitaIva()`         | `isPartitaIva`         | 11 digits, check digit (Luhn), not all zeros                                                   |
| `iban()`               | `isIban`               | Italian IBAN: 27 characters, structure, check digits (mod 97), CIN check character             |
| `cap()`                | `isCap`                | 5 digits (format only: it does not check that the CAP is assigned)                             |
| `targa()`              | `isTarga`              | Current plates: cars `AB123CD` (since 1994), motorcycles `AB12345` (since 1999); no I, O, Q, U |
| `codiceDestinatario()` | `isCodiceDestinatario` | SDI e-invoicing recipient code: 7 characters (`0000000` included)                              |

### Options

```ts
// Also accept the 11-digit numeric codice fiscale of companies
codiceFiscale({ allowNumeric: true });

// Accept motorcycle plates too (default: cars only)
targa({ vehicles: ['car', 'motorcycle'] });

// Also accept the 6-character code of public administration offices
codiceDestinatario({ allowPublicAdministration: true });
```

## Input format and normalization

The validators accept the **canonical form**: uppercase, no spaces. They do not
change the value. Normalize user input in the schema, before the check:

```ts
// Zod
const cf = z.string().trim().toUpperCase().check(codiceFiscale());
cf.parse('  rssmra85t10a562s '); // 'RSSMRA85T10A562S'

// IBANs are often written in groups of four
const ibanInput = z
  .string()
  .transform((value) => value.replaceAll(' ', '').toUpperCase())
  .pipe(z.string().check(iban()));
ibanInput.parse('it60 x054 2811 1010 0000 0123 456');
```

With Zod Mini, use `z.string().check(z.trim(), z.toUpperCase(), codiceFiscale())`.

## Error messages

Messages are in English by default. Choose Italian, or pass your own message:

```ts
codiceFiscale(); // 'Invalid codice fiscale'
codiceFiscale({ locale: 'it' }); // 'Codice fiscale non valido'
codiceFiscale({ message: 'Check your tax code' });
```

Every issue is a `custom` issue with `params.format` set to a stable identifier
(`codice_fiscale`, `partita_iva`, `iban_it`, `cap`, `targa`,
`codice_destinatario`), so you can map errors to your own i18n keys:

```ts
const result = schema.safeParse(input);
result.error?.issues[0]?.params; // { format: 'codice_fiscale' }
```

The library never calls `z.config()`, so your app's global error map and
locale are left alone.

## Decoding a codice fiscale

```ts
import { decodeCodiceFiscale } from 'zod-italia';

decodeCodiceFiscale('BNCLRA92E62H501W');
// {
//   sex: 'F',
//   birthYear: 1992,
//   birthMonth: 5,
//   birthDay: 22,
//   birthDate: '1992-05-22',
//   placeCode: 'H501',   // codice catastale (Rome)
//   bornAbroad: false,   // true when placeCode starts with Z
//   isOmocode: false,
// }
```

Returns `null` if the code is not valid. The codice fiscale stores only two
digits of the year, so the century is inferred: the most recent year not after
`referenceDate` (default: today). Pass `{ referenceDate }` to control it.

The place code is returned as is: mapping it to a municipality name needs the
official ISTAT/Agenzia delle Entrate tables, which are out of scope to keep
the package small.

## Custom checks

`createCheck` is exported, so you can build checks that behave like the
built-in ones (Zod and Zod Mini support, locales, `params.format`):

```ts
import { createCheck } from 'zod-italia';

const provinceCode = createCheck({
  format: 'sigla_provincia',
  validate: (value) => /^[A-Z]{2}$/.test(value),
  messages: { en: 'Invalid province code', it: 'Sigla provincia non valida' },
});
```

## How it is tested

- Valid and invalid fixtures for every validator, including edge cases
  (29 February, female birth days, omocode codes, padding in names).
- **Property-based tests** with [fast-check](https://fast-check.dev), comparing
  the results with independent implementations on thousands of generated inputs:
  - codice fiscale check characters against
    [codice-fiscale-js](https://www.npmjs.com/package/codice-fiscale-js);
  - codici fiscali without omocodia against
    [validator.js](https://github.com/validatorjs/validator.js) `isTaxID('it-IT')`;
  - partita IVA against validator.js `isLuhnNumber`;
  - IBANs against validator.js `isIBAN`.
- Every single-digit error in a partita IVA or IBAN is detected.
- CI runs the tests on Node.js 22, 24 and 26, with the lowest supported Zod
  version (4.1.0) and the latest, and checks the built package with
  [publint](https://publint.dev) and
  [Are The Types Wrong](https://arethetypeswrong.github.io).

While writing these tests, a difference with validator.js came up: it computes
the codice fiscale check character after converting omocode letters back to
digits, so it rejects valid omocode codes. zod-italia, like codice-fiscale-js,
computes it on the code as written, which is how an omocode code gets its own
check character.

## Design decisions

- **`zod/v4/core` only.** Following the
  [Zod guidance for library authors](https://zod.dev/library-authors), the
  package imports only the core, so checks work with both Zod and Zod Mini,
  and `zod` is a peer dependency: your app keeps a single copy of Zod.
- **Checks, not schemas.** A check composes with whatever the app already does
  (`.trim()`, `.optional()`, transforms) instead of imposing a schema shape.
- **No global configuration.** Messages are set per check.
- **Canonical input only.** Validation does not silently rewrite values;
  normalization is explicit in the schema.
- **Releases from CI only.** Versions and the changelog are managed with
  [Changesets]; npm releases are published from GitHub Actions with
  [trusted publishing](https://docs.npmjs.com/trusted-publishers), so no npm
  token is stored anywhere and every release carries provenance.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)

[Changesets]: https://github.com/changesets/changesets
