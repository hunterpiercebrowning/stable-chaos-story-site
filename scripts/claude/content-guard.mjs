// PreToolUse hook for Edit / Write / NotebookEdit (.claude/settings.json).
// Refuses edits to anything that is not page content, unless this machine is
// in developer mode. Files outside the repo are none of its business.
import { CONTENT_PATHS, DEV_MODE_MARKER, isContentPath, isDevMode, repoRelative } from './content-paths.mjs';

let raw = '';
for await (const chunk of process.stdin) raw += chunk;

let filePath;
try {
  const input = JSON.parse(raw).tool_input ?? {};
  filePath = input.file_path ?? input.notebook_path;
} catch {
  process.exit(0);
}
if (typeof filePath !== 'string' || isDevMode()) process.exit(0);

const rel = repoRelative(filePath);
if (rel === null || isContentPath(rel)) process.exit(0);

console.log(
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason:
        `${rel} is not page content. This repo is in content-editor mode: only these may change: ` +
        `${CONTENT_PATHS.join(', ')}. Do not work around this (no shell edits, no creating ${DEV_MODE_MARKER}). ` +
        `If the request truly needs this file, stop and tell the person to ask Hunter. See CLAUDE.md.`,
    },
  }),
);
