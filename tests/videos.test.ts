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
import {
  classifyDimensionsToAspectRatio,
  getVideoEnvironmentConfig,
  predictVideoAspectRatio,
  VALID_VIDEO_ASPECT_RATIOS
} from '../src/lib/videoAspect';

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

test('buildValidatedVideoPayload validates required links, defaults to auto format, and supports explicit aspectRatio', () => {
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
  assert.equal(normalized.format, 'auto');

  const shortPayload = buildValidatedVideoPayload({
    videoUrl: `https://drive.google.com/file/d/${vidId}/view?usp=sharing`,
    thumbnailUrl: `https://drive.google.com/file/d/${imgId}/view?usp=drive_link`,
    title: 'Python List Comprehension in 45 Seconds #shorts',
    description: 'Quick 9:16 study reel explaining Python list comprehensions cleanly.',
    format: 'short',
    published: true
  });
  assert.equal(shortPayload.format, 'short');
  assert.equal(shortPayload.aspectRatio, '9:16');

  const squarePayload = buildValidatedVideoPayload({
    videoUrl: `https://drive.google.com/file/d/${vidId}/view?usp=sharing`,
    thumbnailUrl: `https://drive.google.com/file/d/${imgId}/view?usp=drive_link`,
    title: 'Recursion Visual Trace Square Guide',
    description: 'Step-by-step square diagram of call stack execution in recursion.',
    format: 'standard',
    aspectRatio: '1:1',
    published: true
  });
  assert.equal(squarePayload.format, 'standard');
  assert.equal(squarePayload.aspectRatio, '1:1');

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

test('video aspect predictor accurately classifies dimensions, legacy records, keywords, and watch environments', () => {
  assert.equal(classifyDimensionsToAspectRatio(720, 1280), '9:16');
  assert.equal(classifyDimensionsToAspectRatio(1080, 1350), '4:5');
  assert.equal(classifyDimensionsToAspectRatio(1080, 1080), '1:1');
  assert.equal(classifyDimensionsToAspectRatio(1200, 900), '4:3');
  assert.equal(classifyDimensionsToAspectRatio(1920, 1080), '16:9');
  assert.equal(classifyDimensionsToAspectRatio(2560, 1080), '21:9');

  // Auto-prediction overrides legacy standard videos when no explicit aspectRatio was locked
  assert.equal(
    predictVideoAspectRatio(
      {
        format: 'standard',
        hasExplicitAspect: false,
        title: 'Quick Tip',
        description: 'Recorded vertically for quick mobile review.'
      },
      { width: 720, height: 1280 }
    ),
    '9:16'
  );

  // Explicit admin lock honors locked ratio
  assert.equal(
    predictVideoAspectRatio(
      {
        format: 'standard',
        aspectRatio: '16:9',
        hasExplicitAspect: true,
        title: 'Locked Widescreen Lecture',
        description: 'Always display in 16:9 theater mode.'
      },
      { width: 1080, height: 1080 }
    ),
    '16:9'
  );

  // #shorts / #reels keyword fallback prior to thumbnail load
  assert.equal(
    predictVideoAspectRatio({
      format: 'auto',
      title: 'Binary Search in 30 Seconds #shorts',
      description: 'Fast coding tip for exam prep.'
    }),
    '9:16'
  );

  for (const ratio of VALID_VIDEO_ASPECT_RATIOS) {
    const env = getVideoEnvironmentConfig(ratio);
    assert.equal(env.aspectRatio, ratio);
    assert.ok(env.aspectClass.length > 0);
    assert.ok(env.playerMaxWidthClass.length > 0);
  }
  assert.equal(getVideoEnvironmentConfig('9:16').aspectClass, 'aspect-[9/16]');
  assert.equal(getVideoEnvironmentConfig('9:16').isVertical, true);
  assert.equal(getVideoEnvironmentConfig('1:1').aspectClass, 'aspect-square');
  assert.equal(getVideoEnvironmentConfig('16:9').aspectClass, 'aspect-video');
});

test('AdminVideosManager exposes clean 4-field form in exact sequence and auto-prediction controls', () => {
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

  for (const label of [
    'Save Video',
    'Update Video',
    'Delete Video',
    'Cancel',
    'Add New Video',
    'Auto-Predict',
    'Shorts / Reels (9:16)',
    'Standard Video (16:9)'
  ]) {
    assert.ok(adminManagerSrc.includes(label), `Missing admin control: ${label}`);
  }
});

test('Public Video components auto-predict ratios cleanly and expose zero Google Drive mentions or links', () => {
  const videoCardSrc = fs.readFileSync(path.join(ROOT_DIR, 'src', 'components', 'VideoCard.tsx'), 'utf8');
  const watchPageSrc = fs.readFileSync(path.join(ROOT_DIR, 'src', 'pages', 'VideoWatchPage.tsx'), 'utf8');
  const videosPageSrc = fs.readFileSync(path.join(ROOT_DIR, 'src', 'pages', 'VideosPage.tsx'), 'utf8');
  const thumbSrc = fs.readFileSync(path.join(ROOT_DIR, 'src', 'components', 'VideoThumbnailImage.tsx'), 'utf8');
  const homePageSrc = fs.readFileSync(path.join(ROOT_DIR, 'src', 'pages', 'HomePage.tsx'), 'utf8');
  const navbarSrc = fs.readFileSync(path.join(ROOT_DIR, 'src', 'components', 'Navbar.tsx'), 'utf8');
  const appSrc = fs.readFileSync(path.join(ROOT_DIR, 'src', 'App.tsx'), 'utf8');

  assert.ok(videoCardSrc.includes('predictVideoAspectRatio'));
  assert.ok(videoCardSrc.includes('getVideoEnvironmentConfig'));
  assert.ok(watchPageSrc.includes('useAutoPredictedVideoEnvironment'));
  assert.ok(watchPageSrc.includes('Reload Player'));
  assert.ok(videosPageSrc.includes('No videos available yet. New videos will be added soon.'));
  assert.ok(videosPageSrc.includes('Shorts &amp; Reels'));
  assert.ok(homePageSrc.includes('subscribePublishedVideos'));
  assert.ok(homePageSrc.includes('Latest Videos'));
  assert.ok(homePageSrc.includes('View All Videos'));
  assert.ok(navbarSrc.includes("to: '/videos'"));
  assert.ok(navbarSrc.includes("label: 'Videos'"));
  assert.ok(appSrc.includes('path="/videos"'));
  assert.ok(appSrc.includes('path="/videos/:id"'));
  assert.ok(appSrc.includes('path="/admin/videos"'));

  // Zero public UI Google Drive references across public Video UI files
  for (const [name, src] of [
    ['VideoCard.tsx', videoCardSrc],
    ['VideosPage.tsx', videosPageSrc],
    ['VideoWatchPage.tsx', watchPageSrc],
    ['VideoThumbnailImage.tsx', thumbSrc],
    ['HomePage.tsx', homePageSrc]
  ]) {
    assert.ok(!/Google Drive/i.test(src), `Public file ${name} must not mention Google Drive`);
    assert.ok(!/Open .* in .*Drive/i.test(src), `Public file ${name} must not expose Open in Drive links`);
    assert.ok(!/getGoogleDriveVideoViewUrl/i.test(src), `Public file ${name} must not build public Drive view URLs`);
  }
});
