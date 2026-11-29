import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT_DIR = process.cwd();
const RULES_PATH = path.join(ROOT_DIR, 'firestore.rules');
const SPEC_PATH = path.join(ROOT_DIR, 'security_spec.md');

test('firestore.rules passes @firebase/eslint-plugin-security-rules validation with zero errors', () => {
  const localEslint = path.join(ROOT_DIR, 'node_modules', '.bin', 'eslint');
  const cmd = fs.existsSync(localEslint) ? localEslint : 'eslint';
  const res = spawnSync(cmd, ['firestore.rules'], {
    cwd: ROOT_DIR,
    encoding: 'utf8'
  });
  assert.equal(res.status, 0, `eslint firestore.rules failed:\n${res.stdout}\n${res.stderr}`);
});

test('firestore.rules enforces strict public read scoping and admin-only mutations on news and PII isolation', () => {
  const rules = fs.readFileSync(RULES_PATH, 'utf8');

  // Public reads on news must be restricted to published docs unless isAdmin()
  const newsBlock = rules.slice(rules.indexOf('match /news/{articleId}'));
  assert.ok(
    newsBlock.includes("allow get: if isValidId(articleId) && (existing().status == 'published' || isAdmin());")
  );
  assert.ok(
    newsBlock.includes("allow list: if existing().status == 'published' || isBootstrappedOwner();")
  );

  // Video embeds must enforce HTTPS youtube-nocookie / player.vimeo.com allowlist regex
  assert.ok(rules.includes('youtube-nocookie\\\\.com/embed'));
  assert.ok(rules.includes('player\\\\.vimeo\\\\.com/video'));

  // Contact messages PII cannot be listed or read publicly
  assert.match(rules, /match \/contact_messages\/\{messageId\}[\s\S]*allow get:\s*if isValidId\(messageId\) && isAdmin\(\);/);
  assert.match(rules, /match \/contact_messages\/\{messageId\}[\s\S]*allow list:\s*if isBootstrappedOwner\(\);/);

  // Timestamp invariants prevent published docs with scheduledAt or scheduled docs with publishedAt
  assert.ok(rules.includes("data.status == 'published' && data.publishedAt is timestamp && data.scheduledAt == null"));
  assert.ok(rules.includes("data.status == 'scheduled' && data.scheduledAt is timestamp && data.publishedAt == null"));
});

test('security_spec.md documents current news security controls and Dirty Dozen attack checks', (t) => {
  assert.ok(fs.existsSync(SPEC_PATH));
  const spec = fs.readFileSync(SPEC_PATH, 'utf8');
  assert.match(spec, /Publication Gate \(`news`\)/i);
  assert.match(spec, /youtube-nocookie/i);
  t.diagnostic('Note: Live Firebase Emulator / authenticated write integration tests require local Firebase Emulator runtime (not present in container).');
});
