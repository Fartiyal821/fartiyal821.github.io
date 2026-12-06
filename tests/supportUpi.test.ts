import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT_DIR = process.cwd();

test('Support Us UPI privacy verification: mobile shows NA and raw VPA is removed from UI', () => {
  const pdfCardSrc = fs.readFileSync(
    path.join(ROOT_DIR, 'src', 'components', 'PdfNoteCard.tsx'),
    'utf8'
  );
  const supportModalSrc = fs.readFileSync(
    path.join(ROOT_DIR, 'src', 'components', 'SupportUpiModal.tsx'),
    'utf8'
  );

  // 1. PdfNoteCard contains Support Us button and SupportUpiModal
  assert.ok(pdfCardSrc.includes('♥ Support Us'));
  assert.ok(pdfCardSrc.includes('SupportUpiModal'));

  // 2. SupportUpiModal uses correct UPI URI format and shows NA for mobile instead of raw number
  assert.ok(supportModalSrc.includes('upi://pay?pa='));
  assert.ok(supportModalSrc.includes('Short%20Study'));
  assert.ok(supportModalSrc.includes('>NA<'));
  assert.ok(!supportModalSrc.includes('9315671951</span>')); // Ensure raw number isn't displayed in UI
  assert.ok(supportModalSrc.includes('All educational notes remain completely free'));
});
