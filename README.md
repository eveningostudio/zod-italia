# zod-italia

[Zod 4](https://zod.dev) checks for Italian identifiers: codice fiscale,
partita IVA, IBAN, CAP, car plates and more.

> Work in progress: the validators are being added. Not yet published to npm.

- Works with **Zod** and **Zod Mini**
- Error messages in **English** and **Italian**, without changing Zod's global config
- Zero runtime dependencies (`zod` is a peer dependency), tree-shakable, ESM-only

## Requirements

- `zod` 4.1 or later
- Node.js 22.12 or later, or any modern bundler

## Development

```bash
npm install
npm test             # unit tests
npm run lint         # oxlint (type-aware)
npm run typecheck    # TypeScript
npm run build        # tsdown -> dist/
npm run check:package  # publint + Are The Types Wrong on the built package
```

## License

[MIT](LICENSE)
