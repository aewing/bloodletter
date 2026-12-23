// Prints the manual of the pinned Blood version as JSON: its topics and its compiler errors.
import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

const pinned = readFileSync(new URL('../workspace.blood', import.meta.url), 'utf8').match(/^ *toolchain: "(.+)"$/m)[1];
const program = realpathSync(join(homedir(), `.blood/toolchains/v${pinned}/blood`));
const blood = (...args) => execFileSync(program, args, { cwd: '/', encoding: 'utf8' });

const version = blood('--version').match(/\d+\.\d+\.\d+/)[0];
const topics = blood('guide', 'list').split('\n').flatMap((line) => {
	const found = line.match(/^ {2}(\S+)\s{2,}(.+)$/);
	return found ? [{ id: found[1], about: found[2], text: JSON.parse(blood('guide', found[1], '--json')).text }] : [];
});

const table = readFileSync(join(dirname(program), 'share/skill/references/errors.md'), 'utf8');
const errors = {};
for (const line of table.split('\n')) {
	const found = line.match(/^\| `([a-z0-9_]+)` \| (.+?) \| (.+?) \|$/);
	if (found) errors[found[1]] = { when: found[2], fix: found[3] };
}
if (topics.length < 10 || Object.keys(errors).length < 50) throw Error('The manual is not in the form this script expects.');

process.stdout.write(JSON.stringify({ version, topics, errors }));
