import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  buildValidatedVideoPayload,
  getGoogleDriveThumbnailFallbackUrl,
  getGoogleDriveVideoViewUrl,
  validateGoogleDriveThumbnailLink,
  validateGoogleDriveVideoLink
} from '../src/lib/googleDrive';

const ROOT_DIR = process.cwd();

test('validateGoogleDriveVideoLink converts supported Drive share, open, preview, and iframe URLs into canonical embed URLs', () => {
  const fileId = '1A2B3C4D5E6F7G8H9I0J_validId';

  const shareRes = validateGoogleDriveVideoLink(
    `https://drive.google.com/file/d/${fileId}/view?usp=sharing`
  );
  assert.equal(shareRes.ok, true);
  if (shareRes.ok) {
    assert.equal(shareRes.fileId, fileId);
    assert.equal(shareRes.embedUrl, `https://drive.google.com/file/d/${fileId}/preview`);
    assert.equal(shareRes.viewUrl, `https://drive.google.com/file/d/${fileId}/view?usp=sharing`);
  }

  const driveLinkRes = validateGoogleDriveVideoLink(
    `https://drive.google.com/file/d/${fileId}/view?usp=drive_link`
  );
  assert.equal(driveLinkRes.ok, true);
  if (driveLinkRes.ok) {
    assert.equal(driveLinkRes.embedUrl, `https://drive.google.com/file/d/${fileId}/preview`);
  }

  const openRes = validateGoogleDriveVideoLink(`https://drive.google.com/open?id=${fileId}`);
  assert.equal(openRes.ok, true);
  if (openRes.ok) {
    assert.equal(openRes.embedUrl, `https://drive.google.com/file/d/${fileId}/preview`);
  }

  const previewRes = validateGoogleDriveVideoLink(
    `https://drive.google.com/file/d/${fileId}/preview`
  );
  assert.equal(previewRes.ok, true);

  const iframeRes = validateGoogleDriveVideoLink(
    `<iframe src="https://drive.google.com/file/d/${fileId}/preview" width="640" height="480"></iframe>`
  );
  assert.equal(iframeRes.ok, true);
  if (iframeRes.ok) {
    assert.equal(iframeRes.fileId, fileId);
    assert.equal(iframeRes.embedUrl, `https://drive.google.com/file/d/${fileId}/preview`);
  }
});

test('validateGoogleDriveVideoLink rejects empty inputs, non-Drive hosts, unsafe protocols, malformed URLs, and folder URLs', () => {
  const empty = validateGoogleDriveVideoLink('   ');
  assert.equal(empty.ok, false);

  const nonDrive = validateGoogleDriveVideoLink('https://youtube.com/watch?v=dQw4w9WgXcQ');
  assert.equal(nonDrive.ok, false);
  if (!nonDrive.ok) assert.match(nonDrive.error, /drive\.google\.com/i);

  const jsProto = validateGoogleDriveVideoLink('javascript:alert(1)');
  assert.equal(jsProto.ok, false);

  const malformed = validateGoogleDriveVideoLink('not a valid drive url');
  assert.equal(malformed.ok, false);

  const folder = validateGoogleDriveVideoLink(
    'https://drive.google.com/drive/folders/1A2B3C4D5E6F7G8H9I0J_folder?usp=sharing'
  );
  assert.equal(folder.ok, false);
  if (!folder.ok) assert.match(folder.error, /folder/i);
});

test('validateGoogleDriveThumbnailLink generates canonical Drive thumbnail URL and uc fallback URL', () => {
  const thumbId = '1Z2Y3X4W5V6U7T8S9R0Q_thumbId';
  const res = validateGoogleDriveThumbnailLink(
    `https://drive.google.com/file/d/${thumbId}/view?usp=sharing`
  );
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.fileId, thumbId);
    assert.equal(res.thumbnailUrl, `https://drive.google.com/thumbnail?id=${thumbId}&sz=w1200`);
    assert.equal(
      res.fallbackThumbnailUrl,
      `https://drive.google.com/uc?export=view&id=${thumbId}`
    );
  }

  assert.equal(
    getGoogleDriveThumbnailFallbackUrl(`https://drive.google.com/thumbnail?id=${thumbId}&sz=w1200`),
    `https://drive.google.com/uc?export=view&id=${thumbId}`
  );
  assert.equal(
    getGoogleDriveVideoViewUrl(`https://drive.google.com/file/d/${thumbId}/preview`),
    `https://drive.google.com/file/d/${thumbId}/view?usp=sharing`
  );
});

test('buildValidatedVideoPayload validates required video/thumbnail Drive links, title length, and description length', () => {
  const vidId = '1VideoFileId1234567890';
  const imgId = '1ThumbFileId1234567890';

  const normalized = buildValidatedVideoPayload({
    videoUrl: `https://drive.google.com/file/d/${vidId}/view?usp=sharing`,
    thumbnailUrl: `https://drive.google.com/file/d/${imgId}/view?usp=drive_link`,
    title: '  Python Loops & Control Flow Explained  ',
    description: '  Clear walkthrough of for loops, while loops, and break statements in Python.  ',
    published: true
  });

  assert.equal(normalized.videoUrl, `https://drive.google.com/file/d/${vidId}/preview`);
  assert.equal(normalized.thumbnailUrl, `https://drive.google.com/thumbnail?id=${imgId}&sz=w1200`);
  assert.equal(normalized.title, 'Python Loops & Control Flow Explained');
  assert.equal(
    normalized.description,
    'Clear walkthrough of for loops, while loops, and break statements in Python.'
  );
  assert.equal(normalized.published, true);

  assert.throws(() =>
    buildValidatedVideoPayload({
      videoUrl: 'https://evil.example.com/file/123',
      thumbnailUrl: `https://drive.google.com/file/d/${imgId}/view`,
      title: 'Valid Title',
      description: 'Valid long description text for the study video.',
      published: true
    })
  );

  assert.throws(() =>
    buildValidatedVideoPayload({
      videoUrl: `https://drive.google.com/file/d/${vidId}/view`,
      thumbnailUrl: 'https://drive.google.com/drive/folders/1234567890123',
      title: 'Valid Title',
      description: 'Valid long description text for the study video.',
      published: true
    })
  );

  assert.throws(() =>
    buildValidatedVideoPayload({
      videoUrl: `https://drive.google.com/file/d/${vidId}/view`,
      thumbnailUrl: `https://drive.google.com/file/d/${imgId}/view`,
      title: 'A',
      description: 'Valid long description text for the study video.',
      published: true
    })
  );

  assert.throws(() =>
    buildValidatedVideoPayload({
      videoUrl: `https://drive.google.com/file/d/${vidId}/view`,
      thumbnailUrl: `https://drive.google.com/file/d/${imgId}/view`,
      title: 'Valid Title',
      description: 'Too short',
      published: false
    })
  );
});

test('AdminVideosManager exposes clean 4-field form in exact sequence and required action controls', () => {
  const adminManagerSrc = fs.readFileSync(
    path.join(ROOT_DIR, 'src', 'components', 'admin', 'AdminVideosManager.tsx'),
    'utf8'
  );

  const placeholders = [
    'Paste Google Drive Video Link',
    'Paste Google Drive Thumbnail Image Link',
    'Enter Video Title',
    'Write Video Description'
  ];

  let lastIndex = -1;
  for (const ph of placeholders) {
    const idx = adminManagerSrc.indexOf(ph);
    assert.ok(idx > lastIndex, `Missing or out-of-order form field placeholder: ${ph}`);
    lastIndex = idx;
  }

  for (const label of ['Save Video', 'Update Video', 'Delete Video', 'Cancel', 'Add New Video']) {
    assert.ok(adminManagerSrc.includes(label), `Missing admin control button text: ${label}`);
  }
});

test('Public Videos page, Homepage Latest Videos section, Navbar, and App routes are wired cleanly', () => {
  const videosPageSrc = fs.readFileSync(path.join(ROOT_DIR, 'src', 'pages', 'VideosPage.tsx'), 'utf8');
  assert.ok(videosPageSrc.includes('No videos available yet. New videos will be added soon.'));

  const homePageSrc = fs.readFileSync(path.join(ROOT_DIR, 'src', 'pages', 'HomePage.tsx'), 'utf8');
  assert.ok(homePageSrc.includes('subscribePublishedVideos'));
  assert.ok(homePageSrc.includes('Latest Videos'));
  assert.ok(homePageSrc.includes('View All Videos'));

  const navbarSrc = fs.readFileSync(path.join(ROOT_DIR, 'src', 'components', 'Navbar.tsx'), 'utf8');
  assert.ok(navbarSrc.includes("to: '/videos'"));
  assert.ok(navbarSrc.includes("label: 'Videos'"));

  const appSrc = fs.readFileSync(path.join(ROOT_DIR, 'src', 'App.tsx'), 'utf8');
  assert.ok(appSrc.includes('path="/videos"'));
  assert.ok(appSrc.includes('path="/videos/:id"'));
  assert.ok(appSrc.includes('path="/admin/videos"'));
});
