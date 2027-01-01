# andrevv.com

- `web/`: the Next.js site. Reads content from Sanity and streams video from Mux.
- `studio/`: the Sanity Studio (project `vf7g413d`, dataset `production`).

Each folder is its own package with its own lockfile, so install dependencies inside the folder that needs them.

```bash
npm run setup       # install both
npm run dev         # site on :3000, Studio on :3333
npm run dev:web     # site only
npm run dev:studio  # Studio only
```

## Environment

| File | Variable | Purpose |
| --- | --- | --- |
| `web/.env.local` | `SANITY_REVALIDATE_SECRET` | Verifies the Sanity webhook that calls `/api/revalidate` |

## Contentful migration

`studio/migration` holds the one-off import from Contentful and Qencode. It needs `CONTENTFUL_*` in `web/.env.local` and `MUX_TOKEN_ID` / `MUX_TOKEN_SECRET` in `studio/.env.local`. Run from `studio/`:

```bash
node --env-file=../web/.env.local migration/extract.mjs
node --env-file=.env.local migration/mux.mjs
node migration/transform.mjs
npx sanity datasets import migration/data/import.ndjson --dataset production --missing
npx sanity exec migration/verify.mjs --with-user-token
```
