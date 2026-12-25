import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';

// Yarn Classic passes its own CLI settings to nested npm processes.
const env = { ...process.env };
for (const key of Object.keys(env)) {
  if (/^npm_config_(argv|version_git_tag|version_commit_hooks|version_git_message|version_tag_prefix|cache_dir)$/i.test(key)) {
    delete env[key];
  }
}

function npm(directory, ...args) {
  execFileSync('npm', ['--prefix', directory, ...args], {
    env, stdio: 'inherit', shell: process.platform === 'win32',
  });
}

npm('backend', 'ci', '--omit=dev');
const tools = ['tsc', 'vite'];
// Render restores node_modules even when the frontend lockfile has changed.
if (process.env.RENDER === 'true' ||
    (process.env.CI && !process.env.VERCEL) ||
    !tools.every(tool => existsSync('frontend/node_modules/.bin/' + tool))) {
  npm('frontend', 'ci', '--include=dev');
}
npm('frontend', 'run', 'build');
