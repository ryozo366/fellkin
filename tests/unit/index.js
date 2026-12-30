// Lets `node --test tests/unit/` (the package.json script) work on Node 22+, where a folder argument is resolved like a module.
import { readdirSync } from 'node:fs';
for (const f of readdirSync(new URL('.', import.meta.url)).filter((n) => n.endsWith('.test.mjs')).sort()) await import(new URL(f, import.meta.url));
