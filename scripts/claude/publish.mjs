// `npm run publish:content`: check, then push main, which deploys the live site.
// Refuses to push anything that is not page content (unless in developer mode),
// anything uncommitted, or anything that fails the checks.
import { execFileSync, spawnSync } from 'node:child_process';
import { CONTENT_PATHS, REPO_ROOT, isContentPath, isDevMode } from './content-paths.mjs';

const git = (...args) => execFileSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8' }).trim();
const fail = (msg) => {
  console.error(`\nNOT PUBLISHED. ${msg}\n`);
  process.exit(1);
};
const step = (label, cmd, args) => {
  console.log(`\n> ${label}`);
  const r = spawnSync(cmd, args, { cwd: REPO_ROOT, stdio: 'inherit', shell: process.platform === 'win32' });
  if (r.status !== 0) fail(`"${label}" failed. Fix it and run this again. Nothing was pushed.`);
};

if (git('rev-parse', '--abbrev-ref', 'HEAD') !== 'main') fail('Not on the main branch.');
if (git('status', '--porcelain', '--untracked-files=no')) {
  fail('There are uncommitted changes. Commit them first (git add the content files, then git commit).');
}

git('fetch', 'origin', '--quiet');
if (git('rev-list', '--count', 'HEAD..origin/main') !== '0') {
  fail('origin/main has newer commits. Run `git pull --rebase origin main`, then run this again.');
}
const files = git('diff', '--name-only', 'origin/main..HEAD').split('\n').filter(Boolean);
if (files.length === 0) {
  console.log('Nothing to publish: main already matches what is live.');
  process.exit(0);
}

const outside = files.filter((f) => !isContentPath(f));
if (outside.length > 0 && !isDevMode()) {
  fail(
    `These files are not page content:\n  ${outside.join('\n  ')}\n` +
      `Only these may change: ${CONTENT_PATHS.join(', ')}.\nAsk Hunter to make or approve this change.`,
  );
}

step('typecheck', 'npm', ['run', 'typecheck']);
step('lint', 'npm', ['run', 'lint']);
step('test', 'npm', ['run', 'test']);
step('build', 'npm', ['run', 'build']);
step('push', 'git', ['push', 'origin', 'main']);

console.log(
  `\nPUBLISHED ${git('log', '-1', '--format=%h %s')}\n` +
    'Cloudflare is deploying it now. It is live at https://context.stablechaos.com in about two minutes.',
);
