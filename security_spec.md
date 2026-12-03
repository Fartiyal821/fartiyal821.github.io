# Short Study Security Specification (Firestore Rules TDD)

## 1. Data Invariants

1. **Default Deny**: Every unmatched path is denied (`read, write: if false`).
2. **Admin Verification**: Administrative actions require `request.auth != null`, `request.auth.token.email_verified == true`, and either membership in `/admins/{request.auth.uid}` or the bootstrapped owner email (`gauravfartiyal751@gmail.com`) with verified email claim (`isAdmin()`).
3. **Publication Gate (`coding_notes`, `affiliate_products`, & `videos`)**: Public visitors (`get` and `list`) can ONLY read documents where `resource.data.isPublished == true` (or `resource.data.published == true` for `videos`). Unpublished drafts are strictly readable (`get` and `list`) only by verified admins (`isAdmin()`).
4. **Publication Gate (`news`)**: Public visitors (`get` and `list`) can ONLY read documents where `resource.data.status == 'published'`. Both `draft` and `scheduled` articles are completely blocked from public `get` and `list` queries, while verified admins (`isAdmin()`) may list and manage all editorial statuses (`published`, `draft`, `scheduled`). Only the bootstrapped owner may list/manage `/admins`.
5. **News State & Media Validation**:
   - `status == 'published'` requires `publishedAt is timestamp` and `scheduledAt == null`.
   - `status == 'scheduled'` requires `scheduledAt is timestamp` and `publishedAt == null`.
   - `status == 'draft'` requires `scheduledAt == null`.
   - `videos[].embedUrl` (on News) is strictly restricted to HTTPS `youtube-nocookie.com/embed/...` or `player.vimeo.com/video/...` (zero arbitrary iframe URLs).
   - Dedicated `/videos/{videoId}` documents strictly require canonical HTTPS Google Drive playback URLs (`https://drive.google.com/file/d/<FILE_ID>/preview`) and Google Drive thumbnail URLs (`https://drive.google.com/thumbnail?id=<FILE_ID>&sz=w1200`), bounded title (`2..160`), bounded description (`10..2000`), optional bounded `format` (`'auto'`, `'standard'`, or `'short'`) and `aspectRatio` (`'9:16'`, `'4:5'`, `'1:1'`, `'4:3'`, `'16:9'`, `'21:9'`), immutable `authorUid`/`createdAt`, and `request.time` timestamp integrity.
   - `content[].type` must match the explicit safe block allowlist (no `html` or `raw` types).
   - `keywords` (<= 15 items) and `searchTokens` (<= 50 items) are strictly bounded.
6. **Media Library Isolation**: `media_files`, `contact_messages` (read/update/delete), and `admins` are never publicly readable.
7. **Public Website Settings**: `website_settings/global` is publicly readable (`get` only) for site metadata, and writable only by verified admins.
8. **Strict Schema & Size Bounds**: Every create and update passes `isValid[Entity](incoming())` checking required keys, `hasOnly(...)` allowed keys (blocking shadow fields), string lengths, bounded arrays, immutable `createdAt`/`authorUid`, and `request.time` timestamp integrity.
9. **ID Hardening**: Document IDs on single-document operations must satisfy `^[a-zA-Z0-9_-]+$` and length `<= 128`.

## 2. Dirty Dozen Attack Payloads

1. Unauthenticated `create` on `/coding_notes/note1`, `/videos/vid1`, or `/news/n1` -> PERMISSION_DENIED.
2. Signed-in non-admin user attempting `create` on `/news/n1` or `/videos/vid1` -> PERMISSION_DENIED.
3. Unverified email claiming bootstrapped admin email (`email_verified: false`) -> PERMISSION_DENIED.
4. Non-admin `create` on `/admins/{uid}` attempting self-promotion -> PERMISSION_DENIED.
5. Public `get` on draft or scheduled `/news/sched1` (`status: 'scheduled'`) or unpublished `/videos/vid1` (`published: false`) -> PERMISSION_DENIED.
6. Public `list` on `/news` without `where('status', '==', 'published')` or on `/videos` without `where('published', '==', true)` -> PERMISSION_DENIED.
7. Admin `create` on `/news/n1` or `/videos/vid1` with extra ghost field `rawHtml: '<script>'` -> PERMISSION_DENIED.
8. Admin `create` on `/news/n1` with arbitrary `videos[0].embedUrl: 'https://evil.example/embed'`, or `/videos/vid1` with non-Google-Drive `videoUrl` / `thumbnailUrl` -> PERMISSION_DENIED.
9. Admin `create` on `/news/n1` with `status: 'scheduled'` and non-null `publishedAt` -> PERMISSION_DENIED.
10. Admin `update` on `/news/n1` or `/videos/vid1` mutating `createdAt` or `authorUid` -> PERMISSION_DENIED.
11. Admin `create` on `/affiliate_products/prod1` with `javascript:alert(1)` in `affiliateUrl` -> PERMISSION_DENIED.
12. Public `list` or `get` on `/media_files/file1` or `/contact_messages/msg1` -> PERMISSION_DENIED.
13. Public `list` or `get` on `/news_automation_logs/run1` or `/news_automation_settings/config` -> PERMISSION_DENIED.
14. Non-admin `create` or `write` on `/news_automation_history/hash1` -> PERMISSION_DENIED.
15. Automated drafts without valid news schema keys or with forbidden shadow fields -> PERMISSION_DENIED.


