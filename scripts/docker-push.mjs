// Builds the production image and pushes it to Docker Hub.
// Usage: npm run docker:push:qa   (docker:push:prod only after the release is approved)
// Each push creates two tags:
//   <DOCKER_IMAGE>:<environment>  moves with every release; the server pulls this one
//   <DOCKER_IMAGE>:<commit>       never changes; it says exactly which code is inside
//                                 and lets us roll back to that version
import { execFileSync } from 'node:child_process';

const ENVIRONMENTS = ['qa', 'prod'];
const IMAGE_NAME = /^[a-z0-9]+(?:[._-][a-z0-9]+)*\/[a-z0-9]+(?:[._-][a-z0-9]+)*$/;

function fail(message) {
  console.error(message);
  process.exit(1);
}

// Runs a command and shows its output in the terminal.
function run(command, args) {
  console.log(`> ${command} ${args.join(' ')}`);
  execFileSync(command, args, { stdio: 'inherit' });
}

// Runs a command and returns what it printed.
function read(command, args) {
  return execFileSync(command, args, { encoding: 'utf8' }).trim();
}

const environment = process.argv[2];
const image = process.env.DOCKER_IMAGE;

if (!ENVIRONMENTS.includes(environment)) {
  fail(`Usage: node scripts/docker-push.mjs <${ENVIRONMENTS.join('|')}>`);
}
if (!image || !IMAGE_NAME.test(image)) {
  fail('Set DOCKER_IMAGE in .env as <docker-hub-user>/taskflow (see .env.example)');
}
if (read('git', ['status', '--porcelain'])) {
  fail('Commit your changes first: the image must match a commit');
}

const commit = read('git', ['rev-parse', '--short', 'HEAD']);
const tags = [`${image}:${environment}`, `${image}:${commit}`];

run('docker', ['build', '--platform', 'linux/amd64', ...tags.flatMap((tag) => ['-t', tag]), '.']);
for (const tag of tags) {
  run('docker', ['push', tag]);
}
console.log(`Pushed ${tags.join(' and ')}`);