// Compresses the compiler and the library it checks against for the website, and lists them for the page.
// zstd makes them a quarter smaller than gzip. Compressed here, so it makes no difference what the web host can do.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { constants, zstdCompressSync } from 'node:zlib';

const [module, store, version, made] = process.argv.slice(2);
const out = new URL('../web/public/checker/', import.meta.url);
const [key] = readdirSync(`${store}/k2-std`);
// The page's own unpacker takes windows up to 32 MB, which is 2 to the power of 25.
const params = { [constants.ZSTD_c_compressionLevel]: 22, [constants.ZSTD_c_windowLog]: 25 };

function pack(from, name) {
	const packed = zstdCompressSync(readFileSync(from), { params });
	writeFileSync(new URL(name, out), packed);
	return { name, size: packed.length };
}

mkdirSync(out, { recursive: true });
for (const old of readdirSync(out)) if (/\.(gz|zst)$/.test(old)) rmSync(new URL(old, out));
const library = ['sysroot.k2', ...['genesis.k2', 'backing.pack', 'std.names'].map((name) => `k2-std/${key}/${name}`)]
	.map((path) => ({ ...pack(`${store}/${path}`, `${path.split('/').at(-1)}.zst`), path }));
const list = { version, made, module: pack(module, 'checker.wasm.zst'), library };
mkdirSync(new URL('../web/src/generated/', import.meta.url), { recursive: true });
writeFileSync(new URL('../web/src/generated/checker.json', import.meta.url), JSON.stringify(list));
