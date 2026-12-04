// The files a content editor may change. One list, read by the edit guard
// (content-guard.mjs) and the publish check (publish.mjs). See CLAUDE.md.
import { existsSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** Exact files, and folders (trailing slash) whose whole contents are content. */
export const CONTENT_PATHS = [
  'src/vision/VisionPage.tsx',
  'src/vision/vision.css',
  'src/vision/sections.ts',
  'prompts/',
  'public/assets/',
];

/**
 * Developer mode: an untracked marker file on the developer's machine. With it,
 * nothing here restricts anything. Create it with `touch .claude/dev-mode.local`.
 */
export const DEV_MODE_MARKER = '.claude/dev-mode.local';

export function isDevMode() {
  return existsSync(resolve(REPO_ROOT, DEV_MODE_MARKER));
}

/** Repo-relative path with forward slashes, or null when the file is outside the repo. */
export function repoRelative(filePath) {
  const rel = relative(REPO_ROOT, resolve(REPO_ROOT, filePath));
  if (rel === '' || rel.startsWith('..')) return null;
  return rel.split(sep).join('/');
}

export function isContentPath(rel) {
  return CONTENT_PATHS.some((p) => (p.endsWith('/') ? rel.startsWith(p) : rel === p));
}
