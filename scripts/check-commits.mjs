// Validates that commit messages follow Conventional Commits.
// Usage: node scripts/check-commits.mjs [base-ref]   (default: origin/qa)
import { execFileSync } from 'node:child_process';

const base = process.argv[2] || 'origin/qa';
const TYPES = ['feat', 'fix', 'docs', 'style', 'refactor', 'perf', 'test', 'build', 'ci', 'chore', 'revert'];
const PATTERN = new RegExp(`^(${TYPES.join('|')})(\\([a-z0-9-]+\\))?!?: .{3,100}$`);

let output;
try {
  output = execFileSync('git', ['log', '--format=%H %s', `${base}..HEAD`], { encoding: 'utf8' });
} catch {
  console.error(`Could not read commits from ${base}..HEAD (does the ref exist? try "git fetch")`);
  process.exit(2);
}

const commits = output.trim().split('\n').filter(Boolean);
const invalid = commits.filter((line) => {
  const subject = line.slice(41);
  return !subject.startsWith('Merge ') && !PATTERN.test(subject);
});

for (const line of commits) {
  const ok = !invalid.includes(line);
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${line.slice(0, 7)} ${line.slice(41)}`);
}

if (invalid.length) {
  console.error(`\n${invalid.length} commit(s) do not follow Conventional Commits: <type>(scope): description`);
  console.error(`Allowed types: ${TYPES.join(', ')}`);
  process.exit(1);
}
console.log(`\n${commits.length} commit(s) checked against ${base}.`);
