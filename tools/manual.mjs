// Prints what the interface shows of the pinned Blood version as JSON: our pages about the standard
// library from `web/manual/library.txt`, with the real signatures, and Blood's own guides. The guides are
// written for AI agents and experienced developers. It stops if a function doesn't exist or an example fails.
import { execFile, execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { readLibrary, readSignature, testsOf } from './library.mjs';

const pinned = readFileSync(new URL('../workspace.blood', import.meta.url), 'utf8').match(/^ *toolchain: "(.+)"$/m)[1];
const program = realpathSync(join(homedir(), `.blood/toolchains/v${pinned}/blood`));
const blood = (...args) => execFileSync(program, args, { cwd: '/', encoding: 'utf8' });

const version = blood('--version').match(/\d+\.\d+\.\d+/)[0];
const topics = blood('guide', 'list').split('\n').flatMap((line) => {
	const found = line.match(/^ {2}(\S+)\s{2,}(.+)$/);
	return found ? [{ id: found[1], about: found[2], text: JSON.parse(blood('guide', found[1], '--json')).text }] : [];
});

if (topics.length < 10) throw Error('The guides are not in the form this script expects.');

const library = readLibrary(readFileSync(new URL('../web/manual/library.txt', import.meta.url), 'utf8'));
const entries = library.flatMap((page) => page.entries);
const project = fileURLToPath(new URL('..', import.meta.url));
const signatures = execFileSync(program, ['show', ...entries.map((entry) => entry.symbol), '--sig'], { cwd: project, encoding: 'utf8' })
	.split('\n').flatMap((line) => line.match(/^(?:\s*\d+ \| )?(?:pub )?(fn .+)$/)?.[1] ?? []);
if (signatures.length !== entries.length) throw Error(`Blood knows ${signatures.length} of the ${entries.length} functions in library.txt.`);
entries.forEach((entry, i) => Object.assign(entry, readSignature(entry, signatures[i])));

// `BLOOD_CC` names the `clang` for WebAssembly, and it may not be able to link programs for this computer.
const { BLOOD_CC, ...env } = process.env;

/** Runs the examples of some pages, in a package of their own. */
async function tryExamples(pages, ...options) {
	const work = mkdtempSync(join(tmpdir(), 'bloodletter-manual-'));
	const dir = join(work, 'package');
	try {
		mkdirSync(dir);
		writeFileSync(join(dir, 'package.blood'), 'Package { name: "library", caps: [], test_caps: [] }\n');
		writeFileSync(join(dir, 'library.blood'), testsOf(pages));
		await promisify(execFile)(program, ['test', ...options], { cwd: dir, env: { ...env, BLOOD_DB: join(work, 'store') } });
	} catch (error) {
		throw Error(`An example in library.txt is wrong:\n${error.stdout ?? ''}${error.stderr ?? error.message}`);
	} finally {
		rmSync(work, { recursive: true });
	}
}
await Promise.all([
	tryExamples(library.filter((page) => !page.native), '--engine', 'vm'),
	tryExamples(library.filter((page) => page.native))
]);

process.stdout.write(JSON.stringify({ version, topics, library }));
