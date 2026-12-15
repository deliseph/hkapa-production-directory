# HKAPA production directory

A bilingual performing arts directory and production contact list editor. This independent demo uses six fictional contacts. The repository excludes the restricted directory, staff photos, uploaded PDFs and saved production lists.

## Run locally

Use Node.js 24 and npm. From the repository folder, run

```sh
npm ci
npm start
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). To choose another port, set the `PORT` environment variable before starting the app. Run `npm test` to build and check the editor using an in-memory database.

## Try the editor

1. Search the directory by school, department, position, major or year.
2. Open **Production lists** and start a blank list, use the Dance 1 template or import an XLSX workbook or text-based PDF. Check the preview before importing. Scanned documents need OCR first.
3. Pick a title to fill both English and Chinese fields. Type directly to override either title. Add custom columns or repeat rows for a team.
4. Use **Save draft** for work in progress. **Save version** records a snapshot and highlights changes from the previous version.
5. Choose text colour or cell highlighting, then export to Excel, CSV or print. CSV contains plain values. The Excel template supports reusable font settings.

## Data and deployment

The local server binds to the loopback address and uses one simulated administrator. Its SQLite file, `demo.sqlite`, persists across restarts and is ignored by Git. Use fictional contacts only. Everyone who can reach the local server shares that account.

The browser reads import files locally. Saving a list sends the selected values to the server. **Add to directory** saves a separate directory record. The public repository has no connection to the live directory.

For a multi-user deployment, replace the local demo adapter with authenticated hosting. The worker expects a trusted identity in `oai-authenticated-user-id` and a D1-compatible `DB` binding. Strip incoming identity headers and set them only after verifying the user. Restrict access before initialization because the first authenticated visitor becomes the administrator. Apply the SQL migrations in `drizzle/` in order. Never expose the demo server to the public internet.

## Source guide

- `index.html`, `browse.js` and `browse.css` implement the directory interface.
- `sheet.js`, `roles.js`, `columns.js`, `ink.js`, `dance.js` and `import.js` handle editing, formatting and file exchange.
- `server.js` handles the directory, drafts, revisions and shared lists. `local.mjs` and `db.mjs` provide the local runtime.
- `npm run build` bundles the worker and browser assets into `dist/`.

Third-party notices are included for Lucide, JSZip and PDF.js in `icons-license.txt`, `jszip-license.md` and `pdf/LICENSE`.
