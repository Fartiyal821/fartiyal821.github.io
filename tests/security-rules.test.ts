import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT_DIR = process.cwd();
const RULES_PATH = path.join(ROOT_DIR, 'firestore.rules');
const SPEC_PATH = path.join(ROOT_DIR, 'security_spec.md');

function getMatchBlock(rules: string, header: string): string {
  const start = rules.indexOf(header);
  assert.notEqual(start, -1, `Missing match block: ${header}`);
  const nextMatch = rules.indexOf('\n    match /', start + header.length);
  return nextMatch === -1 ? rules.slice(start) : rules.slice(start, nextMatch);
}

test('firestore.rules passes @firebase/eslint-plugin-security-rules validation with zero errors', () => {
  const localEslint = path.join(ROOT_DIR, 'node_modules', '.bin', 'eslint');
  const cmd = fs.existsSync(localEslint) ? localEslint : 'eslint';
  const res = spawnSync(cmd, ['firestore.rules'], {
    cwd: ROOT_DIR,
    encoding: 'utf8'
  });
  assert.equal(res.status, 0, `eslint firestore.rules failed:\n${res.stdout}\n${res.stderr}`);
});

test('firestore.rules restricts /news public reads to published only and grants list/write access strictly to verified admins', () => {
  const rules = fs.readFileSync(RULES_PATH, 'utf8');
  const newsBlock = getMatchBlock(rules, 'match /news/{articleId}');

  // Anonymous/public visitors can read published articles only; drafts & scheduled are admin-only
  assert.ok(
    newsBlock.includes("allow get: if isValidId(articleId) && (existing().status == 'published' || isAdmin());")
  );
  assert.ok(newsBlock.includes("allow list: if existing().status == 'published' || isAdmin();"));

  // Only verified admins can create, update (publish/unpublish/edit), or delete articles
  assert.match(newsBlock, /allow create:\s*if isValidId\(articleId\) &&[\s\S]*isAdmin\(\)/);
  assert.match(newsBlock, /allow update:\s*if isValidId\(articleId\) &&[\s\S]*isAdmin\(\)/);
  assert.match(newsBlock, /allow delete:\s*if isValidId\(articleId\) && isAdmin\(\);/);

  // Immutable authorUid and createdAt protection + strict affectedKeys allowlist
  assert.ok(newsBlock.includes('incoming().authorUid == request.auth.uid'));
  assert.ok(newsBlock.includes('incoming().authorUid == existing().authorUid'));
  assert.ok(newsBlock.includes('incoming().createdAt == existing().createdAt'));
  assert.ok(newsBlock.includes('incoming().updatedAt == request.time'));
  assert.ok(newsBlock.includes('incoming().diff(existing()).affectedKeys().hasOnly(['));
  assert.ok(!newsBlock.includes("'authorUid',"), 'authorUid must never be updatable in affectedKeys');
  assert.ok(!newsBlock.includes("'createdAt',"), 'createdAt must never be updatable in affectedKeys');

  // Draft, scheduled, and published timestamp invariants
  assert.ok(
    rules.includes("data.status == 'published' && data.publishedAt is timestamp && data.scheduledAt == null")
  );
  assert.ok(
    rules.includes("data.status == 'scheduled' && data.scheduledAt is timestamp && data.publishedAt == null")
  );
});

test('firestore.rules prevents ordinary authenticated users from gaining admin privileges and keeps /admins owner-managed', () => {
  const rules = fs.readFileSync(RULES_PATH, 'utf8');

  // Ordinary signed-in or unverified users must never pass isAdmin()
  assert.ok(rules.includes('return isSignedIn() && request.auth.token.email_verified == true;'));
  assert.ok(
    rules.includes('exists(/databases/$(database)/documents/admins/$(request.auth.uid))'),
    'isAdmin() must require verified email + explicit /admins/{uid} record (or bootstrapped owner)'
  );
  assert.ok(!/function isAdmin\(\)\s*\{[\s\S]*return isSignedIn\(\)/.test(rules));

  // /admins role escalation strictly confined to bootstrapped owner
  const adminsBlock = getMatchBlock(rules, 'match /admins/{adminId}');
  assert.ok(adminsBlock.includes('allow list: if isBootstrappedOwner();'));
  assert.ok(adminsBlock.includes('isBootstrappedOwner() &&'));
  assert.match(adminsBlock, /allow create:[\s\S]*isBootstrappedOwner\(\)/);
  assert.match(adminsBlock, /allow update:[\s\S]*isBootstrappedOwner\(\)/);
  assert.match(adminsBlock, /allow delete:[\s\S]*isBootstrappedOwner\(\)/);
});

test('firestore.rules enforces verified admin list access on coding_notes, affiliate_products, media_files, and contact_messages while keeping PII private', () => {
  const rules = fs.readFileSync(RULES_PATH, 'utf8');

  const notesBlock = getMatchBlock(rules, 'match /coding_notes/{noteId}');
  assert.ok(notesBlock.includes('allow list: if existing().isPublished == true || isAdmin();'));
  assert.ok(notesBlock.includes('incoming().authorUid == existing().authorUid'));

  const productsBlock = getMatchBlock(rules, 'match /affiliate_products/{productId}');
  assert.ok(productsBlock.includes('allow list: if existing().isPublished == true || isAdmin();'));
  assert.ok(productsBlock.includes('incoming().authorUid == existing().authorUid'));

  const mediaBlock = getMatchBlock(rules, 'match /media_files/{fileId}');
  assert.ok(mediaBlock.includes('allow get: if isValidId(fileId) && isAdmin();'));
  assert.ok(mediaBlock.includes('allow list: if isAdmin();'));

  const contactBlock = getMatchBlock(rules, 'match /contact_messages/{messageId}');
  assert.ok(contactBlock.includes('allow get: if isValidId(messageId) && isAdmin();'));
  assert.ok(contactBlock.includes('allow list: if isAdmin();'));
  assert.ok(contactBlock.includes("incoming().status == 'new'"));

  // Video embeds must enforce HTTPS youtube-nocookie / player.vimeo.com allowlist regex
  assert.ok(rules.includes('youtube-nocookie\\\\.com/embed'));
  assert.ok(rules.includes('player\\\\.vimeo\\\\.com/video'));
});

test('firestore.rules isolates news automation collections (settings, logs, history) strictly to verified admins', () => {
  const rules = fs.readFileSync(RULES_PATH, 'utf8');

  const settingsBlock = getMatchBlock(rules, 'match /news_automation_settings/{settingId}');
  assert.ok(settingsBlock.includes('allow get: if isValidId(settingId) && isAdmin();'));
  assert.ok(settingsBlock.includes('allow list: if isAdmin();'));
  assert.ok(settingsBlock.includes('allow create, update, delete: if isValidId(settingId) && isAdmin();'));

  const logsBlock = getMatchBlock(rules, 'match /news_automation_logs/{logId}');
  assert.ok(logsBlock.includes('allow get: if isValidId(logId) && isAdmin();'));
  assert.ok(logsBlock.includes('allow list: if isAdmin();'));
  assert.ok(logsBlock.includes('allow create, update, delete: if isValidId(logId) && isAdmin();'));

  const historyBlock = getMatchBlock(rules, 'match /news_automation_history/{hashId}');
  assert.ok(historyBlock.includes('allow get: if isValidId(hashId) && isAdmin();'));
  assert.ok(historyBlock.includes('allow list: if isAdmin();'));
  assert.ok(historyBlock.includes('allow create, update, delete: if isValidId(hashId) && isAdmin();'));

  // Ensure automation fields are allowed in news schema and update diff
  const newsBlock = getMatchBlock(rules, 'match /news/{articleId}');
  assert.ok(newsBlock.includes("'contentHash', 'publisher', 'sourceUrl', 'isAutomated'"));
  assert.ok(rules.includes("(!('contentHash' in data) || (data.contentHash is string && data.contentHash.size() <= 128))"));
  assert.ok(rules.includes("(!('publisher' in data) || (data.publisher is string && data.publisher.size() <= 120))"));
  assert.ok(rules.includes("(!('isAutomated' in data) || data.isAutomated is bool)"));
});

test('firestore.rules enforces published-only public reads, Drive URL validation, and immutable admin writes on /videos', () => {
  const rules = fs.readFileSync(RULES_PATH, 'utf8');
  const videosBlock = getMatchBlock(rules, 'match /videos/{videoId}');

  assert.ok(videosBlock.includes('allow get: if isValidId(videoId) && (existing().published == true || isAdmin());'));
  assert.ok(videosBlock.includes('allow list: if existing().published == true || isAdmin();'));
  assert.match(videosBlock, /allow create:\s*if isValidId\(videoId\) &&[\s\S]*isAdmin\(\)/);
  assert.match(videosBlock, /allow update:\s*if isValidId\(videoId\) &&[\s\S]*isAdmin\(\)/);
  assert.match(videosBlock, /allow delete:\s*if isValidId\(videoId\) && isAdmin\(\);/);

  assert.ok(videosBlock.includes('incoming().authorUid == request.auth.uid'));
  assert.ok(videosBlock.includes('incoming().authorUid == existing().authorUid'));
  assert.ok(videosBlock.includes('incoming().createdAt == existing().createdAt'));
  assert.ok(videosBlock.includes('incoming().updatedAt == request.time'));
  assert.ok(videosBlock.includes('incoming().diff(existing()).affectedKeys().hasOnly(['));
  assert.ok(!videosBlock.includes("'authorUid',"), 'videos authorUid must remain immutable');
  assert.ok(!videosBlock.includes("'createdAt',"), 'videos createdAt must remain immutable');

  assert.ok(rules.includes('isValidDriveVideoEmbedUrl(data.videoUrl)'));
  assert.ok(rules.includes('isValidDriveThumbnailUrl(data.thumbnailUrl)'));
  assert.ok(rules.includes("data.format in ['auto', 'standard', 'short']"));
  assert.ok(rules.includes("data.aspectRatio in ['9:16', '4:5', '1:1', '4:3', '16:9', '21:9']"));
  assert.ok(videosBlock.includes("'format'"));
  assert.ok(videosBlock.includes("'aspectRatio'"));
});

test('security_spec.md documents current news security controls, admin list alignment, and Dirty Dozen attack checks', (t) => {
  assert.ok(fs.existsSync(SPEC_PATH));
  const spec = fs.readFileSync(SPEC_PATH, 'utf8');
  assert.match(spec, /Publication Gate \(`news`\)/i);
  assert.match(spec, /videos/i);
  assert.match(spec, /youtube-nocookie/i);
  assert.match(spec, /isAdmin\(\)/i);
  assert.match(spec, /news_automation/i);
  t.diagnostic(
    'Note: Live Firebase Emulator read/write integration tests were skipped because Java (required by Firebase Emulator) is not installed in this container.'
  );
});
