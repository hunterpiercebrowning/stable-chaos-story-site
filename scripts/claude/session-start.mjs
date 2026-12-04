// SessionStart hook (.claude/settings.json): bring the working copy up to date
// and tell the agent what state it is starting from. Never fails the session.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { REPO_ROOT, isDevMode } from './content-paths.mjs';

const run = (cmd, args, timeout = 60_000) =>
  execFileSync(cmd, args, { cwd: REPO_ROOT, encoding: 'utf8', timeout, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const attempt = (cmd, args, timeout) => {
  try {
    return { ok: true, out: run(cmd, args, timeout) };
  } catch (e) {
    return { ok: false, out: `${e.stderr ?? ''}${e.stdout ?? ''}`.trim() || String(e.message) };
  }
};

const lines = [];
lines.push(
  isDevMode()
    ? 'Mode: DEVELOPER (.claude/dev-mode.local present). The content-only rules in CLAUDE.md do not apply.'
    : 'Mode: CONTENT EDITOR. Only page content may change. Follow CLAUDE.md exactly.',
);

const branch = attempt('git', ['rev-parse', '--abbrev-ref', 'HEAD']).out;
const dirty = attempt('git', ['status', '--porcelain', '--untracked-files=no']).out;

if (branch !== 'main') {
  lines.push(
    `WARNING: on branch "${branch}", not "main". Content edits and publishing happen on main.` +
      (isDevMode() ? '' : ' Tell the person and ask Hunter before doing anything.'),
  );
  attempt('git', ['fetch', 'origin', '--quiet']);
} else if (dirty) {
  attempt('git', ['fetch', 'origin', '--quiet']);
  const behind = attempt('git', ['rev-list', '--count', 'HEAD..origin/main']).out;
  lines.push(
    `There are unpublished local edits, so nothing was pulled (origin/main is ${behind} commit(s) ahead):\n${dirty}\n` +
      'Tell the person about these before making new changes. If they are from an unfinished earlier session, ' +
      'finish and publish them or ask whether to discard them.',
  );
} else {
  const pull = attempt('git', ['pull', '--ff-only', '--quiet', 'origin', 'main']);
  if (pull.ok) {
    const head = attempt('git', ['log', '-1', '--format=%h %s (%cr)']).out;
    const ahead = attempt('git', ['rev-list', '--count', 'origin/main..HEAD']).out;
    lines.push(`Pulled the latest from origin/main. Now at: ${head}`);
    if (ahead !== '0') lines.push(`${ahead} local commit(s) are not published yet. Run \`npm run publish:content\`.`);
  } else {
    lines.push(`WARNING: could not pull the latest copy. Tell the person before editing.\n${pull.out}`);
  }
}

if (!existsSync(resolve(REPO_ROOT, 'node_modules'))) {
  const install = attempt('npm', ['install', '--no-audit', '--no-fund'], 280_000);
  lines.push(install.ok ? 'Installed dependencies (first run).' : `WARNING: npm install failed:\n${install.out}`);
}

console.log(lines.join('\n'));
