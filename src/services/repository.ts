import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  Timestamp,
  updateDoc,
  where,
  type DocumentData,
  type QueryConstraint,
  type QueryDocumentSnapshot,
  type Unsubscribe
} from 'firebase/firestore';
import { AUTHORIZED_ADMIN_EMAIL, auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  buildValidatedVideoPayload,
  normalizeImageInputUrl,
  parseGoogleDriveInput,
  validateGoogleDriveThumbnailLink,
  validateGoogleDriveVideoLink,
  type VideoInput
} from '../lib/googleDrive';
import {
  hasShortKeywords,
  isValidVideoAspectRatio,
  normalizeVideoFormat
} from '../lib/videoAspect';
import {
  buildNewsSearchTokens,
  createBlockId,
  estimateReadingTime,
  normalizeSearchQueryTerms,
  scorePublishedArticleMatch
} from '../lib/newsFormat';
import {
  validateNewsImageUrl,
  validateSafeHref,
  validateTrustedVideoUrl
} from '../lib/newsMedia';
import {
  cleanFeatureText,
  cleanPlainSummary,
  cleanSpecificationsText,
  sanitizeEditorialDescription
} from '../lib/sanitizeDescription';
import { applyNewsEditorialCorrections } from '../data/newsEditorialOverrides.mjs';
import {
  CODING_CATEGORIES,
  DEFAULT_AUTOMATION_SETTINGS,
  DEFAULT_WEBSITE_SETTINGS,
  NEWS_CATEGORIES,
  PRODUCT_CATEGORIES,
  type AffiliateProduct,
  type CodingCategory,
  type CodingNote,
  type ContactMessage,
  type MediaFile,
  type NewsAdditionalImage,
  type NewsArticle,
  type NewsAutomationLog,
  type NewsAutomationSettings,
  type NewsBlockType,
  type NewsCategory,
  type NewsContentBlock,
  type NewsFeaturedImage,
  type NewsSeoMetadata,
  type NewsSourceItem,
  type NewsSourceRole,
  type NewsStatus,
  type NewsVideoItem,
  type NewsVideoProvider,
  type ProductCategory,
  type VideoItem,
  type WebsiteSettings
} from '../types';

function toDate(val: unknown): Date {
  if (val instanceof Timestamp) return val.toDate();
  if (val instanceof Date) return val;
  return new Date();
}

export function slugify(text: string): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 140);
  return base || 'resource';
}

export function sanitizeSlug(val: string): string {
  return slugify(val).slice(0, 160);
}

export function validateSafeExternalUrl(url: string): string {
  const trimmed = url.trim().slice(0, 1000);
  if (!/^https?:\/\//i.test(trimmed)) {
    throw new Error('URL must begin with https:// or http://');
  }
  return trimmed;
}

export function validateSafeFileUrl(url: string): string {
  const drive = parseGoogleDriveInput(url);
  if (drive) {
    return drive.previewUrl;
  }
  const trimmed = url.trim().slice(0, 500);
  const isLocalAsset =
    /^\/assets\/[a-zA-Z0-9_.\-/]+$/.test(trimmed) && !trimmed.includes('..');
  const isLocalPdf =
    /^\/pdfs\/[a-zA-Z0-9_.\-]+\.pdf$/.test(trimmed) && !trimmed.includes('..');
  if (!isLocalAsset && !isLocalPdf && !/^https?:\/\//i.test(trimmed)) {
    throw new Error('File URL must be a Google Drive link, static PDF/asset path, or https:// URL.');
  }
  return trimmed;
}

export function validateSafeImageUrl(url: string): string {
  const normalized = normalizeImageInputUrl(url);
  if (!normalized) return '';
  return validateSafeFileUrl(normalized);
}

export function isAuthorizedAdminEmail(email?: string | null): boolean {
  return Boolean(email && email.toLowerCase() === AUTHORIZED_ADMIN_EMAIL.toLowerCase());
}

export async function checkIsAdminUser(uid: string, email?: string | null): Promise<boolean> {
  if (isAuthorizedAdminEmail(email)) return true;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

// ---------- CODING NOTES ----------

function mapNote(
  id: string,
  data: Record<string, unknown>,
  sanitizePublic: boolean = false
): CodingNote {
  const lang = CODING_CATEGORIES.includes(data.language as CodingCategory)
    ? (data.language as CodingCategory)
    : 'Other Programming Resources';
  const rawDescription = String(data.description || '');
  return {
    id,
    title: String(data.title || ''),
    slug: String(data.slug || ''),
    description: sanitizePublic ? sanitizeEditorialDescription(rawDescription) : rawDescription,
    language: lang,
    fileUrl: String(data.fileUrl || ''),
    fileSize: typeof data.fileSize === 'number' ? data.fileSize : 0,
    filename: String(data.filename || 'note.pdf'),
    isPublished: Boolean(data.isPublished),
    authorUid: String(data.authorUid || ''),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt)
  };
}

export function isLegacyStarterNote(note: Pick<CodingNote, 'id' | 'fileUrl'>): boolean {
  return note.fileUrl.startsWith('/pdfs/') || note.id.startsWith('starter-');
}

export function subscribePublishedNotes(
  onData: (notes: CodingNote[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'coding_notes';
  const q = query(collection(db, path), where('isPublished', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapNote(d.id, d.data() as Record<string, unknown>, true))
        .filter((item) => !isLegacyStarterNote(item))
        .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAllNotesAdmin(
  onData: (notes: CodingNote[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'coding_notes';
  const q = query(collection(db, path));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapNote(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export interface NoteInput {
  title: string;
  slug?: string;
  description: string;
  language: CodingCategory;
  fileUrl: string;
  fileSize: number;
  filename: string;
  isPublished: boolean;
}

export async function createCodingNote(input: NoteInput, customId?: string): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin authentication required.');
  const id = customId || `note-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const docRef = doc(db, 'coding_notes', id);
  const payload = {
    title: input.title.trim().slice(0, 160),
    slug: sanitizeSlug(input.slug || input.title),
    description: input.description.trim().slice(0, 1200),
    language: input.language,
    fileUrl: validateSafeFileUrl(input.fileUrl),
    fileSize: Math.max(0, Math.min(52428800, Number(input.fileSize) || 0)),
    filename: input.filename.trim().slice(0, 255),
    isPublished: Boolean(input.isPublished),
    authorUid: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  try {
    await setDoc(docRef, payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `coding_notes/${id}`);
  }
}

export async function updateCodingNote(id: string, input: Partial<NoteInput>): Promise<void> {
  const docRef = doc(db, 'coding_notes', id);
  const updates: Record<string, unknown> = {
    updatedAt: serverTimestamp()
  };
  if (input.title !== undefined) updates.title = input.title.trim().slice(0, 160);
  if (input.slug !== undefined) updates.slug = sanitizeSlug(input.slug);
  if (input.description !== undefined) updates.description = input.description.trim().slice(0, 1200);
  if (input.language !== undefined) updates.language = input.language;
  if (input.fileUrl !== undefined) updates.fileUrl = validateSafeFileUrl(input.fileUrl);
  if (input.fileSize !== undefined) {
    updates.fileSize = Math.max(0, Math.min(52428800, Number(input.fileSize) || 0));
  }
  if (input.filename !== undefined) updates.filename = input.filename.trim().slice(0, 255);
  if (input.isPublished !== undefined) updates.isPublished = Boolean(input.isPublished);

  try {
    await updateDoc(docRef, updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `coding_notes/${id}`);
  }
}

export async function deleteCodingNote(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'coding_notes', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `coding_notes/${id}`);
  }
}

// ---------- STUDY VIDEOS ----------

function mapVideo(id: string, data: Record<string, unknown>): VideoItem {
  const title = String(data.title || '');
  const description = String(data.description || '');
  const hasExplicitFormatField =
    data.format === 'auto' || data.format === 'short' || data.format === 'standard';
  const format = hasExplicitFormatField
    ? normalizeVideoFormat(data.format)
    : hasShortKeywords(title, description)
    ? 'short'
    : 'auto';
  const storedAspect = isValidVideoAspectRatio(data.aspectRatio) ? data.aspectRatio : undefined;

  return {
    id,
    videoUrl: String(data.videoUrl || ''),
    thumbnailUrl: String(data.thumbnailUrl || ''),
    title,
    description,
    format,
    aspectRatio: storedAspect ?? (format === 'short' ? '9:16' : undefined),
    hasExplicitAspect: Boolean(storedAspect && data.format !== 'auto'),
    published: Boolean(data.published),
    authorUid: String(data.authorUid || ''),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt)
  };
}

export function subscribePublishedVideos(
  onData: (videos: VideoItem[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'videos';
  const q = query(collection(db, path), where('published', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapVideo(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => {
          const createdDiff = b.createdAt.getTime() - a.createdAt.getTime();
          return createdDiff !== 0 ? createdDiff : b.updatedAt.getTime() - a.updatedAt.getTime();
        });
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAllVideosAdmin(
  onData: (videos: VideoItem[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'videos';
  const q = query(collection(db, path));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapVideo(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribePublishedVideoById(
  id: string,
  onData: (video: VideoItem | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const cleanId = id.trim();
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(cleanId)) {
    onData(null);
    return () => {};
  }
  const path = `videos/${cleanId}`;
  return onSnapshot(
    doc(db, 'videos', cleanId),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const mapped = mapVideo(snap.id, snap.data() as Record<string, unknown>);
      onData(mapped.published ? mapped : null);
    },
    (error) => {
      const code = (error as { code?: string } | null)?.code;
      // Non-existent or unpublished videos return permission-denied under public rules (`existing().published == true`)
      if (code === 'permission-denied') {
        onData(null);
        return;
      }
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export { buildValidatedVideoPayload, type VideoInput };

export async function createVideo(input: VideoInput): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin authentication required.');
  const validated = buildValidatedVideoPayload(input);
  const id = `vid-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const docRef = doc(db, 'videos', id);

  try {
    await setDoc(docRef, {
      ...validated,
      authorUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `videos/${id}`);
  }
}

export async function updateVideo(id: string, input: Partial<VideoInput>): Promise<void> {
  const docRef = doc(db, 'videos', id);
  const updates: Record<string, unknown> = {
    updatedAt: serverTimestamp()
  };

  if (input.videoUrl !== undefined) {
    const check = validateGoogleDriveVideoLink(input.videoUrl);
    if (!check.ok) throw new Error(`Video Link: ${check.error}`);
    updates.videoUrl = check.embedUrl;
  }
  if (input.thumbnailUrl !== undefined) {
    const check = validateGoogleDriveThumbnailLink(input.thumbnailUrl);
    if (!check.ok) throw new Error(`Thumbnail Link: ${check.error}`);
    updates.thumbnailUrl = check.thumbnailUrl;
  }
  if (input.title !== undefined) {
    const cleanTitle = input.title.trim().slice(0, 160);
    if (cleanTitle.length < 2) {
      throw new Error('Video Title must be at least 2 characters.');
    }
    updates.title = cleanTitle;
  }
  if (input.description !== undefined) {
    const cleanDesc = input.description.trim().slice(0, 2000);
    if (cleanDesc.length < 10) {
      throw new Error('Video Description must be at least 10 characters.');
    }
    updates.description = cleanDesc;
  }
  if (input.format !== undefined) {
    updates.format = normalizeVideoFormat(input.format);
  }
  if (input.aspectRatio !== undefined && isValidVideoAspectRatio(input.aspectRatio)) {
    updates.aspectRatio = input.aspectRatio;
  }
  if (input.published !== undefined) {
    updates.published = Boolean(input.published);
  }

  try {
    await updateDoc(docRef, updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `videos/${id}`);
  }
}

export async function deleteVideo(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'videos', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `videos/${id}`);
  }
}

// ---------- AFFILIATE PRODUCTS ----------

function mapProduct(
  id: string,
  data: Record<string, unknown>,
  sanitizePublic: boolean = false
): AffiliateProduct {
  const cat = PRODUCT_CATEGORIES.includes(data.category as ProductCategory)
    ? (data.category as ProductCategory)
    : 'Other Technology Products';
  const rawFeatures = Array.isArray(data.features) ? data.features : [];
  const rawDescription = String(data.description || '');
  const rawSpecs = String(data.specifications || '');
  return {
    id,
    name: String(data.name || ''),
    description: sanitizePublic ? cleanPlainSummary(rawDescription) : rawDescription,
    imageUrl: String(data.imageUrl || ''),
    category: cat,
    features: rawFeatures
      .map((f) => (sanitizePublic ? cleanFeatureText(String(f)) : String(f)))
      .filter(Boolean)
      .slice(0, 12),
    specifications: sanitizePublic ? cleanSpecificationsText(rawSpecs) : rawSpecs,
    suitableAudience: String(data.suitableAudience || ''),
    advantages: String(data.advantages || ''),
    limitations: String(data.limitations || ''),
    affiliateUrl: String(data.affiliateUrl || ''),
    disclosureStatus: data.disclosureStatus !== false,
    isPublished: Boolean(data.isPublished),
    authorUid: String(data.authorUid || ''),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt)
  };
}

export function subscribePublishedProducts(
  onData: (products: AffiliateProduct[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'affiliate_products';
  const q = query(collection(db, path), where('isPublished', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapProduct(d.id, d.data() as Record<string, unknown>, true))
        .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAllProductsAdmin(
  onData: (products: AffiliateProduct[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'affiliate_products';
  const q = query(collection(db, path));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapProduct(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export interface ProductInput {
  name: string;
  description: string;
  imageUrl: string;
  category: ProductCategory;
  features: string[];
  specifications: string;
  suitableAudience: string;
  advantages: string;
  limitations: string;
  affiliateUrl: string;
  disclosureStatus: boolean;
  isPublished: boolean;
}

export async function createAffiliateProduct(input: ProductInput): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin authentication required.');
  const id = `prod-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const docRef = doc(db, 'affiliate_products', id);
  const features = input.features
    .map((f) => f.trim().slice(0, 200))
    .filter(Boolean)
    .slice(0, 12);

  const payload = {
    name: input.name.trim().slice(0, 160),
    description: input.description.trim().slice(0, 2000),
    imageUrl: input.imageUrl.trim() ? validateSafeImageUrl(input.imageUrl) : '',
    category: input.category,
    features,
    specifications: input.specifications.trim().slice(0, 1000),
    suitableAudience: input.suitableAudience.trim().slice(0, 300),
    advantages: input.advantages.trim().slice(0, 600),
    limitations: input.limitations.trim().slice(0, 600),
    affiliateUrl: validateSafeExternalUrl(input.affiliateUrl),
    disclosureStatus: Boolean(input.disclosureStatus),
    isPublished: Boolean(input.isPublished),
    authorUid: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  try {
    await setDoc(docRef, payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `affiliate_products/${id}`);
  }
}

export async function updateAffiliateProduct(
  id: string,
  input: Partial<ProductInput>
): Promise<void> {
  const docRef = doc(db, 'affiliate_products', id);
  const updates: Record<string, unknown> = {
    updatedAt: serverTimestamp()
  };
  if (input.name !== undefined) updates.name = input.name.trim().slice(0, 160);
  if (input.description !== undefined) updates.description = input.description.trim().slice(0, 2000);
  if (input.imageUrl !== undefined) {
    updates.imageUrl = input.imageUrl.trim() ? validateSafeImageUrl(input.imageUrl) : '';
  }
  if (input.category !== undefined) updates.category = input.category;
  if (input.features !== undefined) {
    updates.features = input.features
      .map((f) => f.trim().slice(0, 200))
      .filter(Boolean)
      .slice(0, 12);
  }
  if (input.specifications !== undefined) {
    updates.specifications = input.specifications.trim().slice(0, 1000);
  }
  if (input.suitableAudience !== undefined) {
    updates.suitableAudience = input.suitableAudience.trim().slice(0, 300);
  }
  if (input.advantages !== undefined) updates.advantages = input.advantages.trim().slice(0, 600);
  if (input.limitations !== undefined) updates.limitations = input.limitations.trim().slice(0, 600);
  if (input.affiliateUrl !== undefined) {
    updates.affiliateUrl = validateSafeExternalUrl(input.affiliateUrl);
  }
  if (input.disclosureStatus !== undefined) {
    updates.disclosureStatus = Boolean(input.disclosureStatus);
  }
  if (input.isPublished !== undefined) updates.isPublished = Boolean(input.isPublished);

  try {
    await updateDoc(docRef, updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `affiliate_products/${id}`);
  }
}

export async function deleteAffiliateProduct(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'affiliate_products', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `affiliate_products/${id}`);
  }
}

// ---------- MEDIA FILES ----------

export function subscribeMediaFilesAdmin(
  onData: (files: MediaFile[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'media_files';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            filename: String(data.filename || ''),
            originalName: String(data.originalName || ''),
            storageUrl: String(data.storageUrl || ''),
            fileType: data.fileType === 'image' ? 'image' : 'pdf',
            mimeType: String(data.mimeType || 'application/octet-stream'),
            fileSize: typeof data.fileSize === 'number' ? data.fileSize : 0,
            uploadedByUid: String(data.uploadedByUid || ''),
            createdAt: toDate(data.createdAt)
          };
        })
      );
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function recordMediaFile(input: {
  filename: string;
  originalName: string;
  storageUrl: string;
  fileType: 'pdf' | 'image';
  mimeType: string;
  fileSize: number;
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin authentication required.');
  const id = `media-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  try {
    await setDoc(doc(db, 'media_files', id), {
      filename: input.filename.slice(0, 255),
      originalName: input.originalName.slice(0, 255),
      storageUrl: validateSafeFileUrl(input.storageUrl),
      fileType: input.fileType,
      mimeType: input.mimeType.slice(0, 100),
      fileSize: Math.max(0, Number(input.fileSize) || 0),
      uploadedByUid: uid,
      createdAt: serverTimestamp()
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `media_files/${id}`);
  }
}

export async function deleteMediaFileRecord(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'media_files', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `media_files/${id}`);
  }
}

// ---------- WEBSITE SETTINGS ----------

export function subscribeWebsiteSettings(onData: (settings: WebsiteSettings) => void): Unsubscribe {
  const docRef = doc(db, 'website_settings', 'global');
  return onSnapshot(
    docRef,
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_WEBSITE_SETTINGS);
        return;
      }
      const data = snap.data() as Record<string, unknown>;
      onData({
        siteName: String(data.siteName || DEFAULT_WEBSITE_SETTINGS.siteName),
        siteDescription: String(data.siteDescription || DEFAULT_WEBSITE_SETTINGS.siteDescription),
        logoText: String(data.logoText || DEFAULT_WEBSITE_SETTINGS.logoText),
        logoUrl: String(data.logoUrl || DEFAULT_WEBSITE_SETTINGS.logoUrl),
        contactEmail: String(data.contactEmail || DEFAULT_WEBSITE_SETTINGS.contactEmail),
        instagramHandle: String(data.instagramHandle || DEFAULT_WEBSITE_SETTINGS.instagramHandle),
        instagramUrl: String(data.instagramUrl || DEFAULT_WEBSITE_SETTINGS.instagramUrl),
        footerDescription: String(
          data.footerDescription || DEFAULT_WEBSITE_SETTINGS.footerDescription
        ),
        seoTitle: String(data.seoTitle || DEFAULT_WEBSITE_SETTINGS.seoTitle),
        seoDescription: String(data.seoDescription || DEFAULT_WEBSITE_SETTINGS.seoDescription),
        upiId: String(data.upiId || DEFAULT_WEBSITE_SETTINGS.upiId),
        updatedByUid: String(data.updatedByUid || ''),
        updatedAt: toDate(data.updatedAt)
      });
    },
    () => {
      onData(DEFAULT_WEBSITE_SETTINGS);
    }
  );
}

export async function saveWebsiteSettings(settings: WebsiteSettings): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin authentication required.');
  const docRef = doc(db, 'website_settings', 'global');
  const payload = {
    siteName: settings.siteName.trim().slice(0, 100),
    siteDescription: settings.siteDescription.trim().slice(0, 500),
    logoText: settings.logoText.trim().slice(0, 60),
    logoUrl: settings.logoUrl.trim() ? validateSafeImageUrl(settings.logoUrl) : '',
    contactEmail: settings.contactEmail.trim().slice(0, 160),
    instagramHandle: settings.instagramHandle.trim().slice(0, 80),
    instagramUrl: validateSafeExternalUrl(settings.instagramUrl),
    footerDescription: settings.footerDescription.trim().slice(0, 400),
    seoTitle: settings.seoTitle.trim().slice(0, 120),
    seoDescription: settings.seoDescription.trim().slice(0, 300),
    upiId: (settings.upiId || '9315671951@paytm').trim().slice(0, 100),
    updatedByUid: uid,
    updatedAt: serverTimestamp()
  };

  try {
    await setDoc(docRef, payload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'website_settings/global');
  }
}

// ---------- CONTACT MESSAGES (FIRESTORE) ----------

export async function submitContactMessage(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<string> {
  const id = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const docRef = doc(db, 'contact_messages', id);
  try {
    await setDoc(docRef, {
      name: input.name.trim().slice(0, 100),
      email: input.email.trim().slice(0, 160),
      subject: input.subject.trim().slice(0, 160),
      message: input.message.trim().slice(0, 3000),
      status: 'new',
      createdAt: serverTimestamp()
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `contact_messages/${id}`);
  }
}

export function subscribeContactMessagesAdmin(
  onData: (messages: ContactMessage[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'contact_messages';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            name: String(data.name || ''),
            email: String(data.email || ''),
            subject: String(data.subject || ''),
            message: String(data.message || ''),
            status: data.status === 'reviewed' ? 'reviewed' : 'new',
            createdAt: toDate(data.createdAt)
          };
        })
      );
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function updateContactMessageStatus(
  id: string,
  status: 'new' | 'reviewed'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'contact_messages', id), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `contact_messages/${id}`);
  }
}

export async function deleteContactMessage(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'contact_messages', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `contact_messages/${id}`);
  }
}

// ---------- SHORT STUDY NEWS ----------

const VALID_BLOCK_TYPES: readonly NewsBlockType[] = [
  'paragraph',
  'heading',
  'subheading',
  'bullet_list',
  'numbered_list',
  'quote',
  'code',
  'callout',
  'table',
  'image',
  'video'
];

const VALID_SOURCE_ROLES: readonly NewsSourceRole[] = [
  'original_source',
  'additional_reference',
  'image_credit',
  'video_source'
];

function toOptionalDate(val: unknown): Date | null {
  if (!val) return null;
  if (val instanceof Timestamp) return val.toDate();
  if (val instanceof Date) return val;
  return null;
}

function mapNewsContentBlock(raw: unknown, idx: number): NewsContentBlock {
  const b = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const type = VALID_BLOCK_TYPES.includes(b.type as NewsBlockType)
    ? (b.type as NewsBlockType)
    : 'paragraph';

  return {
    id: typeof b.id === 'string' && b.id ? b.id : `blk-${idx}`,
    type,
    text: typeof b.text === 'string' ? b.text : undefined,
    items: Array.isArray(b.items) ? b.items.map((x) => String(x)) : undefined,
    language: typeof b.language === 'string' ? b.language : undefined,
    title: typeof b.title === 'string' ? b.title : undefined,
    caption: typeof b.caption === 'string' ? b.caption : undefined,
    credit: typeof b.credit === 'string' ? b.credit : undefined,
    alt: typeof b.alt === 'string' ? b.alt : undefined,
    url: typeof b.url === 'string' ? b.url : undefined,
    sourceUrl: typeof b.sourceUrl === 'string' ? b.sourceUrl : undefined,
    headers: Array.isArray(b.headers) ? b.headers.map((h) => String(h)) : undefined,
    rows: Array.isArray(b.rows)
      ? b.rows.map((r) => (Array.isArray(r) ? r.map((c) => String(c)) : []))
      : undefined
  };
}

function mapNewsArticle(
  id: string,
  data: Record<string, unknown>,
  applyPublicCorrections = true
): NewsArticle {
  const category = NEWS_CATEGORIES.includes(data.category as NewsCategory)
    ? (data.category as NewsCategory)
    : 'Technology';
  const status: NewsStatus =
    data.status === 'published' || data.status === 'scheduled' ? data.status : 'draft';

  const rawFeatured = (
    data.featuredImage && typeof data.featuredImage === 'object' ? data.featuredImage : {}
  ) as Record<string, unknown>;
  const featuredImage: NewsFeaturedImage = {
    url: String(rawFeatured.url || ''),
    alt: String(rawFeatured.alt || ''),
    caption: String(rawFeatured.caption || ''),
    credit: String(rawFeatured.credit || ''),
    sourceUrl: String(rawFeatured.sourceUrl || '')
  };

  const rawImages = Array.isArray(data.images) ? data.images : [];
  const images: NewsAdditionalImage[] = rawImages
    .map((item, idx) => {
      const m = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      return {
        url: String(m.url || ''),
        alt: String(m.alt || ''),
        caption: String(m.caption || ''),
        credit: String(m.credit || ''),
        sourceUrl: String(m.sourceUrl || ''),
        order: typeof m.order === 'number' ? m.order : idx
      };
    })
    .filter((img) => Boolean(img.url))
    .sort((a, b) => a.order - b.order);

  const rawVideos = Array.isArray(data.videos) ? data.videos : [];
  const videos: NewsVideoItem[] = rawVideos
    .map((item) => {
      const v = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const provider: NewsVideoProvider =
        v.provider === 'youtube_shorts' || v.provider === 'vimeo' ? v.provider : 'youtube';
      return {
        url: String(v.url || ''),
        embedUrl: String(v.embedUrl || ''),
        provider,
        title: String(v.title || ''),
        description: String(v.description || ''),
        thumbnailUrl: String(v.thumbnailUrl || ''),
        sourceUrl: String(v.sourceUrl || '')
      };
    })
    .filter((vid) => Boolean(vid.embedUrl));

  const rawSources = Array.isArray(data.sources) ? data.sources : [];
  const sources: NewsSourceItem[] = rawSources
    .map((item) => {
      const s = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const role = VALID_SOURCE_ROLES.includes(s.role as NewsSourceRole)
        ? (s.role as NewsSourceRole)
        : 'original_source';
      return {
        name: String(s.name || ''),
        title: String(s.title || ''),
        url: String(s.url || ''),
        publishedDate: String(s.publishedDate || ''),
        role
      };
    })
    .filter((src) => Boolean(src.name || src.url));

  const rawSeo = (data.seo && typeof data.seo === 'object' ? data.seo : {}) as Record<
    string,
    unknown
  >;
  const seo: NewsSeoMetadata = {
    title: String(rawSeo.title || ''),
    description: String(rawSeo.description || ''),
    canonicalUrl: String(rawSeo.canonicalUrl || ''),
    socialImage: String(rawSeo.socialImage || '')
  };

  const content = Array.isArray(data.content)
    ? data.content.map((b, idx) => mapNewsContentBlock(b, idx))
    : [];

  const rawKeywords = Array.isArray(data.keywords)
    ? data.keywords.map((k) => String(k).trim()).filter(Boolean).slice(0, 15)
    : [];
  const rawSearchTokens = Array.isArray(data.searchTokens)
    ? data.searchTokens.map((t) => String(t).trim()).filter(Boolean).slice(0, 50)
    : [];

  const mapped: NewsArticle = {
    id,
    title: String(data.title || ''),
    slug: String(data.slug || ''),
    subtitle: String(data.subtitle || ''),
    category,
    excerpt: String(data.excerpt || ''),
    content,
    featuredImage,
    images,
    videos,
    sources,
    author: String(data.author || 'Short Study Editorial'),
    status,
    isFeatured: Boolean(data.isFeatured),
    readingTimeMinutes:
      typeof data.readingTimeMinutes === 'number' && data.readingTimeMinutes >= 1
        ? data.readingTimeMinutes
        : estimateReadingTime(String(data.excerpt || ''), content),
    publishedAt: toOptionalDate(data.publishedAt),
    scheduledAt: toOptionalDate(data.scheduledAt),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
    authorUid: String(data.authorUid || ''),
    seo,
    keywords: rawKeywords,
    searchTokens: rawSearchTokens,
    contentHash: typeof data.contentHash === 'string' ? data.contentHash : undefined,
    publisher: typeof data.publisher === 'string' ? data.publisher : undefined,
    sourceUrl: typeof data.sourceUrl === 'string' ? data.sourceUrl : undefined,
    isAutomated: typeof data.isAutomated === 'boolean' ? data.isAutomated : undefined
  };

  return applyPublicCorrections ? applyNewsEditorialCorrections(mapped) : mapped;
}

export interface NewsArticleInput {
  title: string;
  slug: string;
  subtitle: string;
  category: NewsCategory;
  excerpt: string;
  content: NewsContentBlock[];
  featuredImage: NewsFeaturedImage;
  images: NewsAdditionalImage[];
  videos: NewsVideoItem[];
  sources: NewsSourceItem[];
  author: string;
  status: NewsStatus;
  isFeatured: boolean;
  publishedAt: Date | null;
  scheduledAt: Date | null;
  seo: NewsSeoMetadata;
  keywords?: string[];
  contentHash?: string;
  publisher?: string;
  sourceUrl?: string;
  isAutomated?: boolean;
}

function sanitizeNewsContentBlocks(blocks: NewsContentBlock[]): NewsContentBlock[] {
  return blocks
    .slice(0, 80)
    .map((block) => {
      const clean: Record<string, unknown> = {
        id: (block.id || createBlockId()).slice(0, 64),
        type: VALID_BLOCK_TYPES.includes(block.type) ? block.type : 'paragraph'
      };
      if (block.text !== undefined && block.text.trim()) {
        clean.text = block.text.trim().slice(0, 8000);
      }
      if (Array.isArray(block.items)) {
        const items = block.items
          .map((item) => item.trim().slice(0, 600))
          .filter(Boolean)
          .slice(0, 40);
        if (items.length > 0) clean.items = items;
      }
      if (block.language && block.language.trim()) {
        clean.language = block.language.trim().slice(0, 40);
      }
      if (block.title && block.title.trim()) {
        clean.title = block.title.trim().slice(0, 180);
      }
      if (block.caption && block.caption.trim()) {
        clean.caption = block.caption.trim().slice(0, 400);
      }
      if (block.credit && block.credit.trim()) {
        clean.credit = block.credit.trim().slice(0, 200);
      }
      if (block.alt && block.alt.trim()) {
        clean.alt = block.alt.trim().slice(0, 300);
      }
      if (block.type === 'image' && block.url && block.url.trim()) {
        clean.url = validateNewsImageUrl(block.url);
      } else if (block.type === 'video' && block.url && block.url.trim()) {
        const vid = validateTrustedVideoUrl(block.url);
        clean.url = vid.embedUrl;
        clean.sourceUrl = vid.url;
      }
      if (block.type !== 'video' && block.sourceUrl && block.sourceUrl.trim()) {
        clean.sourceUrl = validateSafeHref(block.sourceUrl);
      }
      if (Array.isArray(block.headers)) {
        const headers = block.headers
          .map((h) => h.trim().slice(0, 120))
          .filter(Boolean)
          .slice(0, 10);
        if (headers.length > 0) clean.headers = headers;
      }
      if (Array.isArray(block.rows)) {
        const rows = block.rows
          .slice(0, 40)
          .map((row) => row.slice(0, 10).map((cell) => cell.trim().slice(0, 300)));
        if (rows.length > 0) clean.rows = rows;
      }
      return clean as unknown as NewsContentBlock;
    })
    .filter((block) => {
      if (block.type === 'image') return Boolean(block.url);
      if (block.type === 'video') return Boolean(block.url);
      if (block.type === 'bullet_list' || block.type === 'numbered_list') {
        return Boolean(block.items && block.items.length > 0);
      }
      if (block.type === 'table') {
        return Boolean((block.headers && block.headers.length > 0) || (block.rows && block.rows.length > 0));
      }
      return Boolean(block.text || block.title);
    });
}

function buildValidatedNewsFields(input: NewsArticleInput) {
  const title = input.title.trim().slice(0, 180);
  if (title.length < 3) {
    throw new Error('Article title must be at least 3 characters.');
  }

  const slug = sanitizeSlug(input.slug || title).slice(0, 180);
  if (slug.length < 2) {
    throw new Error('Article slug must be at least 2 characters.');
  }

  if (!NEWS_CATEGORIES.includes(input.category)) {
    throw new Error('Please choose a valid news category.');
  }

  const excerpt = input.excerpt.trim().slice(0, 500);
  if (excerpt.length < 10) {
    throw new Error('Excerpt / summary must be at least 10 characters.');
  }

  const author = input.author.trim().slice(0, 120);
  if (!author) {
    throw new Error('Author name is required.');
  }

  const content = sanitizeNewsContentBlocks(input.content || []);

  const featuredImage: NewsFeaturedImage = {
    url: input.featuredImage.url.trim() ? validateNewsImageUrl(input.featuredImage.url) : '',
    alt: input.featuredImage.alt.trim().slice(0, 300),
    caption: input.featuredImage.caption.trim().slice(0, 400),
    credit: input.featuredImage.credit.trim().slice(0, 200),
    sourceUrl: input.featuredImage.sourceUrl.trim()
      ? validateSafeHref(input.featuredImage.sourceUrl).slice(0, 1000)
      : ''
  };

  const images: NewsAdditionalImage[] = (input.images || [])
    .filter((img) => img.url && img.url.trim())
    .slice(0, 20)
    .map((img, idx) => ({
      url: validateNewsImageUrl(img.url),
      alt: (img.alt || '').trim().slice(0, 300),
      caption: (img.caption || '').trim().slice(0, 400),
      credit: (img.credit || '').trim().slice(0, 200),
      sourceUrl:
        img.sourceUrl && img.sourceUrl.trim()
          ? validateSafeHref(img.sourceUrl).slice(0, 1000)
          : '',
      order: idx
    }));

  const videos: NewsVideoItem[] = (input.videos || [])
    .filter((vid) => vid.url && vid.url.trim())
    .slice(0, 10)
    .map((vid) => {
      const checked = validateTrustedVideoUrl(vid.url);
      return {
        url: checked.url.slice(0, 1000),
        embedUrl: checked.embedUrl.slice(0, 1000),
        provider: checked.provider,
        title: (vid.title || '').trim().slice(0, 180),
        description: (vid.description || '').trim().slice(0, 500),
        thumbnailUrl: vid.thumbnailUrl?.trim()
          ? validateNewsImageUrl(vid.thumbnailUrl)
          : checked.thumbnailUrl,
        sourceUrl:
          vid.sourceUrl && vid.sourceUrl.trim()
            ? validateSafeHref(vid.sourceUrl).slice(0, 1000)
            : checked.url.slice(0, 1000)
      };
    });

  const sources: NewsSourceItem[] = (input.sources || [])
    .filter((src) => src.name.trim() || src.url.trim())
    .slice(0, 20)
    .map((src) => {
      const validatedUrl = src.url.trim() ? validateSafeHref(src.url).slice(0, 1000) : '';
      if (!src.name.trim()) {
        throw new Error('Every source entry must include a source name.');
      }
      if (!validatedUrl) {
        throw new Error(`Source "${src.name}" requires a valid https:// URL.`);
      }
      return {
        name: src.name.trim().slice(0, 140),
        title: (src.title || '').trim().slice(0, 200),
        url: validatedUrl,
        publishedDate: (src.publishedDate || '').trim().slice(0, 64),
        role: VALID_SOURCE_ROLES.includes(src.role) ? src.role : 'original_source'
      };
    });

  const seo: NewsSeoMetadata = {
    title: (input.seo?.title || '').trim().slice(0, 160),
    description: (input.seo?.description || '').trim().slice(0, 320),
    canonicalUrl:
      input.seo?.canonicalUrl && input.seo.canonicalUrl.trim()
        ? validateSafeHref(input.seo.canonicalUrl).slice(0, 500)
        : '',
    socialImage:
      input.seo?.socialImage && input.seo.socialImage.trim()
        ? validateNewsImageUrl(input.seo.socialImage)
        : ''
  };

  const readingTimeMinutes = Math.round(estimateReadingTime(excerpt, content));

  const keywords = (input.keywords || [])
    .map((k) => k.trim().slice(0, 60))
    .filter(Boolean)
    .slice(0, 15);

  const searchTokens = buildNewsSearchTokens({
    title,
    subtitle: input.subtitle.trim().slice(0, 240),
    excerpt,
    category: input.category,
    author,
    slug,
    keywords
  });

  let publishedAtValue: ReturnType<typeof Timestamp.fromDate> | ReturnType<typeof serverTimestamp> | null =
    input.publishedAt ? Timestamp.fromDate(input.publishedAt) : null;
  let scheduledAtValue: ReturnType<typeof Timestamp.fromDate> | null =
    input.scheduledAt ? Timestamp.fromDate(input.scheduledAt) : null;

  if (input.status === 'published') {
    if (!publishedAtValue) {
      publishedAtValue = serverTimestamp();
    }
    scheduledAtValue = null;
  } else if (input.status === 'scheduled') {
    if (!input.scheduledAt || Number.isNaN(input.scheduledAt.getTime())) {
      throw new Error('Please choose a valid Scheduled Date & Time (IST) for scheduled articles.');
    }
    publishedAtValue = null;
  } else {
    scheduledAtValue = null;
  }

  return {
    title,
    slug,
    subtitle: input.subtitle.trim().slice(0, 240),
    category: input.category,
    excerpt,
    content,
    featuredImage,
    images,
    videos,
    sources,
    author,
    status: input.status,
    isFeatured: Boolean(input.isFeatured),
    readingTimeMinutes,
    publishedAt: publishedAtValue,
    scheduledAt: scheduledAtValue,
    seo,
    keywords,
    searchTokens,
    ...(input.contentHash ? { contentHash: input.contentHash.slice(0, 128) } : {}),
    ...(input.publisher ? { publisher: input.publisher.slice(0, 120) } : {}),
    ...(input.sourceUrl ? { sourceUrl: input.sourceUrl.slice(0, 1000) } : {}),
    ...(typeof input.isAutomated === 'boolean' ? { isAutomated: input.isAutomated } : {})
  };
}

export async function isNewsSlugTaken(slug: string, excludeId?: string): Promise<boolean> {
  const cleanSlug = sanitizeSlug(slug);
  if (!cleanSlug) return false;
  const q = query(collection(db, 'news'), where('slug', '==', cleanSlug), limit(5));
  const snap = await getDocs(q);
  return snap.docs.some((d) => d.id !== excludeId);
}

export interface NewsPageResult {
  items: NewsArticle[];
  hasMore: boolean;
  nextCursor: QueryDocumentSnapshot<DocumentData> | null;
}

function isTransientFirestoreError(err: unknown): boolean {
  const code = (err as { code?: string } | null)?.code;
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    code === 'unavailable' ||
    code === 'deadline-exceeded' ||
    msg.includes('client is offline') ||
    msg.includes('could not reach cloud firestore') ||
    msg.includes('unavailable')
  );
}

async function runWithTransientRetry<T>(task: () => Promise<T>): Promise<T> {
  try {
    return await task();
  } catch (err) {
    if (isTransientFirestoreError(err)) {
      await new Promise((resolve) => setTimeout(resolve, 900));
      try {
        return await task();
      } catch (retryErr) {
        if (isTransientFirestoreError(retryErr)) {
          throw new Error(
            'Unable to reach the Short Study database right now. Please check your internet connection and tap Retry.'
          );
        }
        throw retryErr;
      }
    }
    throw err;
  }
}

export async function fetchPublishedNewsPage(options: {
  category?: NewsCategory | 'All';
  pageSize?: number;
  cursor?: QueryDocumentSnapshot<DocumentData> | null;
} = {}): Promise<NewsPageResult> {
  const { category = 'All', pageSize = 9, cursor = null } = options;
  const path = 'news';

  const constraints: QueryConstraint[] = [where('status', '==', 'published')];
  if (category !== 'All') {
    constraints.push(where('category', '==', category));
  }
  constraints.push(orderBy('publishedAt', 'desc'));
  if (cursor) {
    constraints.push(startAfter(cursor));
  }
  constraints.push(limit(pageSize + 1));

  return runWithTransientRetry(async () => {
    try {
      const snap = await getDocs(query(collection(db, path), ...constraints));
      const hasMore = snap.docs.length > pageSize;
      const pageDocs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
      const items = pageDocs.map((d) => mapNewsArticle(d.id, d.data() as Record<string, unknown>));
      const nextCursor = pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null;
      return { items, hasMore, nextCursor };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      // Fallback if composite index is still building or missing in Firestore
      if (message.includes('failed-precondition') || message.includes('requires an index')) {
        const snap = await getDocs(query(collection(db, path), where('status', '==', 'published')));
        const sorted = snap.docs
          .map((d) => mapNewsArticle(d.id, d.data() as Record<string, unknown>))
          .filter((item) => category === 'All' || item.category === category)
          .sort((a, b) => {
            const aTime = (a.publishedAt || a.updatedAt).getTime();
            const bTime = (b.publishedAt || b.updatedAt).getTime();
            return bTime - aTime;
          });
        return {
          items: sorted.slice(0, pageSize),
          hasMore: sorted.length > pageSize,
          nextCursor: null
        };
      }
      throw err;
    }
  });
}

export async function fetchPublishedNewsCategories(): Promise<NewsCategory[]> {
  return runWithTransientRetry(async () => {
    const snap = await getDocs(query(collection(db, 'news'), where('status', '==', 'published')));
    const found = new Set<NewsCategory>();
    for (const docSnap of snap.docs) {
      const cat = (docSnap.data() as Record<string, unknown>).category;
      if (NEWS_CATEGORIES.includes(cat as NewsCategory)) {
        found.add(cat as NewsCategory);
      }
    }
    return NEWS_CATEGORIES.filter((cat) => found.has(cat));
  });
}

export async function fetchFeaturedNews(maxItems = 3): Promise<NewsArticle[]> {
  const path = 'news';
  return runWithTransientRetry(async () => {
    try {
      const snap = await getDocs(
        query(
          collection(db, path),
          where('status', '==', 'published'),
          where('isFeatured', '==', true),
          orderBy('publishedAt', 'desc'),
          limit(maxItems)
        )
      );
      return snap.docs.map((d) => mapNewsArticle(d.id, d.data() as Record<string, unknown>));
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes('failed-precondition') || message.includes('requires an index')) {
        const snap = await getDocs(query(collection(db, path), where('status', '==', 'published')));
        return snap.docs
          .map((d) => mapNewsArticle(d.id, d.data() as Record<string, unknown>))
          .filter((a) => a.isFeatured)
          .sort((a, b) => {
            const aTime = (a.publishedAt || a.updatedAt).getTime();
            const bTime = (b.publishedAt || b.updatedAt).getTime();
            return bTime - aTime;
          })
          .slice(0, maxItems);
      }
      throw err;
    }
  });
}

export async function fetchPublishedNewsBySlug(slug: string): Promise<NewsArticle | null> {
  const cleanSlug = sanitizeSlug(slug);
  if (!cleanSlug) return null;
  return runWithTransientRetry(async () => {
    const q = query(
      collection(db, 'news'),
      where('status', '==', 'published'),
      where('slug', '==', cleanSlug),
      limit(1)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return mapNewsArticle(d.id, d.data() as Record<string, unknown>);
  });
}

export async function fetchRelatedNews(
  category: NewsCategory,
  excludeId: string,
  maxItems = 3
): Promise<NewsArticle[]> {
  const { items } = await fetchPublishedNewsPage({ category, pageSize: maxItems + 2 });
  const sameCategory = items.filter((a) => a.id !== excludeId);
  if (sameCategory.length >= maxItems) {
    return sameCategory.slice(0, maxItems);
  }
  const { items: latest } = await fetchPublishedNewsPage({ category: 'All', pageSize: maxItems + 4 });
  const seen = new Set(sameCategory.map((a) => a.id));
  seen.add(excludeId);
  const combined = [...sameCategory];
  for (const item of latest) {
    if (!seen.has(item.id)) {
      combined.push(item);
      seen.add(item.id);
    }
    if (combined.length >= maxItems) break;
  }
  return combined.slice(0, maxItems);
}

interface StaticNewsIndexRecord {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  excerpt: string;
  category: NewsCategory;
  author: string;
  isFeatured?: boolean;
  readingTimeMinutes?: number;
  publishedAt?: string;
  updatedAt?: string;
  featuredImageUrl?: string;
  featuredImageAlt?: string;
  keywords?: string[];
}

let cachedStaticNewsIndex: NewsArticle[] | null = null;

async function loadStaticNewsSearchIndex(): Promise<NewsArticle[]> {
  if (cachedStaticNewsIndex && cachedStaticNewsIndex.length > 0) return cachedStaticNewsIndex;
  if (typeof fetch !== 'function') return [];
  try {
    const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
    const res = await fetch(`${base}/news-search-index.json`, { cache: 'default' });
    if (!res.ok) return [];
    const data = (await res.json()) as { articles?: StaticNewsIndexRecord[] };
    if (!Array.isArray(data?.articles)) return [];
    const parsed: NewsArticle[] = data.articles.map((rec): NewsArticle => {
      const pubDate = rec.publishedAt ? new Date(rec.publishedAt) : new Date();
      const updDate = rec.updatedAt ? new Date(rec.updatedAt) : pubDate;
      const category = NEWS_CATEGORIES.includes(rec.category) ? rec.category : 'Technology';
      return {
        id: rec.id,
        slug: rec.slug,
        title: rec.title,
        subtitle: rec.subtitle || '',
        category,
        excerpt: rec.excerpt,
        content: [],
        featuredImage: {
          url: rec.featuredImageUrl || '',
          alt: rec.featuredImageAlt || rec.title,
          caption: '',
          credit: '',
          sourceUrl: ''
        },
        images: [],
        videos: [],
        sources: [],
        author: rec.author || 'Short Study Editorial',
        status: 'published',
        isFeatured: Boolean(rec.isFeatured),
        readingTimeMinutes: rec.readingTimeMinutes || 1,
        publishedAt: pubDate,
        scheduledAt: null,
        createdAt: pubDate,
        updatedAt: updDate,
        authorUid: '',
        seo: { title: '', description: '', canonicalUrl: '', socialImage: '' },
        keywords: Array.isArray(rec.keywords) ? rec.keywords : []
      };
    });
    if (parsed.length > 0) {
      cachedStaticNewsIndex = parsed;
    }
    return parsed;
  } catch {
    return [];
  }
}

export { scorePublishedArticleMatch };

/**
 * Full-collection search over published articles only.
 * Combines pre-built /news-search-index.json (uncapped across all published docs at build time)
 * with targeted Firestore queries (searchTokens array-contains + recent published catch-up)
 * so search covers archived and newly published stories while never exposing drafts or scheduled posts.
 */
export async function searchPublishedNews(options: {
  queryText: string;
  category?: NewsCategory | 'All';
}): Promise<NewsArticle[]> {
  const { queryText, category = 'All' } = options;
  const trimmed = queryText.trim();
  if (!trimmed) return [];

  const terms = normalizeSearchQueryTerms(trimmed);

  const [staticItems, firestoreItems] = await Promise.all([
    loadStaticNewsSearchIndex(),
    runWithTransientRetry(async () => {
      const merged = new Map<string, NewsArticle>();
      const primaryToken = terms[0];

      if (primaryToken) {
        try {
          const tokenSnap = await getDocs(
            query(
              collection(db, 'news'),
              where('status', '==', 'published'),
              where('searchTokens', 'array-contains', primaryToken),
              limit(60)
            )
          );
          for (const docSnap of tokenSnap.docs) {
            const art = mapNewsArticle(docSnap.id, docSnap.data() as Record<string, unknown>);
            if (art.status === 'published') merged.set(art.id, art);
          }
        } catch {
          // Proceed cleanly to general published fallback query
        }
      }

      // Also scan recent published collection batch to match legacy articles without searchTokens
      // or substring matches across headlines/authors/topics.
      try {
        const recentConstraints: QueryConstraint[] = [where('status', '==', 'published')];
        if (category !== 'All') {
          recentConstraints.push(where('category', '==', category));
        }
        recentConstraints.push(orderBy('publishedAt', 'desc'));
        recentConstraints.push(limit(50));
        const recentSnap = await getDocs(query(collection(db, 'news'), ...recentConstraints));
        for (const docSnap of recentSnap.docs) {
          if (!merged.has(docSnap.id)) {
            const art = mapNewsArticle(docSnap.id, docSnap.data() as Record<string, unknown>);
            if (art.status === 'published') merged.set(art.id, art);
          }
        }
      } catch {
        const basicSnap = await getDocs(
          query(collection(db, 'news'), where('status', '==', 'published'), limit(50))
        );
        for (const docSnap of basicSnap.docs) {
          if (!merged.has(docSnap.id)) {
            const art = mapNewsArticle(docSnap.id, docSnap.data() as Record<string, unknown>);
            if (art.status === 'published') merged.set(art.id, art);
          }
        }
      }

      return Array.from(merged.values());
    })
  ]);

  const byKey = new Map<string, NewsArticle>();
  for (const item of staticItems) {
    if (item.status === 'published') {
      byKey.set(item.slug || item.id, item);
    }
  }
  for (const item of firestoreItems) {
    if (item.status === 'published') {
      byKey.set(item.slug || item.id, item);
    }
  }

  return Array.from(byKey.values())
    .filter((item) => item.status === 'published' && (category === 'All' || item.category === category))
    .map((item) => ({ item, score: scorePublishedArticleMatch(item, trimmed, terms) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const aTime = (a.item.publishedAt || a.item.updatedAt).getTime();
      const bTime = (b.item.publishedAt || b.item.updatedAt).getTime();
      return bTime - aTime;
    })
    .map((entry) => entry.item);
}

export function subscribeAllNewsAdmin(
  onData: (articles: NewsArticle[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'news';
  const q = query(collection(db, path));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapNewsArticle(d.id, d.data() as Record<string, unknown>, false))
        .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createNewsArticle(input: NewsArticleInput): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin authentication required.');

  const fields = buildValidatedNewsFields(input);
  if (await isNewsSlugTaken(fields.slug)) {
    throw new Error(`Slug "${fields.slug}" is already used by another article. Please choose a unique slug.`);
  }

  const id = `news-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const docRef = doc(db, 'news', id);
  const payload = {
    ...fields,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    authorUid: uid
  };

  try {
    await setDoc(docRef, payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `news/${id}`);
  }
}

export async function updateNewsArticle(id: string, input: NewsArticleInput): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin authentication required.');

  const fields = buildValidatedNewsFields(input);
  if (await isNewsSlugTaken(fields.slug, id)) {
    throw new Error(`Slug "${fields.slug}" is already used by another article. Please choose a unique slug.`);
  }

  try {
    await updateDoc(doc(db, 'news', id), {
      ...fields,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `news/${id}`);
  }
}

export async function publishNewsArticle(id: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'news', id), {
      status: 'published',
      publishedAt: serverTimestamp(),
      scheduledAt: null,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `news/${id}`);
  }
}

export async function unpublishNewsArticle(id: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'news', id), {
      status: 'draft',
      scheduledAt: null,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `news/${id}`);
  }
}

export async function toggleNewsFeatured(id: string, isFeatured: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'news', id), {
      isFeatured,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `news/${id}`);
  }
}

export async function duplicateNewsArticleAsDraft(article: NewsArticle): Promise<string> {
  const suffix = Date.now().toString(36).slice(-5);
  const baseSlug = article.slug.slice(0, 160);
  const copySlug = sanitizeSlug(`${baseSlug}-copy-${suffix}`);

  return createNewsArticle({
    title: `${article.title.slice(0, 170)} (Copy)`,
    slug: copySlug,
    subtitle: article.subtitle,
    category: article.category,
    excerpt: article.excerpt,
    content: article.content,
    featuredImage: article.featuredImage,
    images: article.images,
    videos: article.videos,
    sources: article.sources,
    author: article.author,
    status: 'draft',
    isFeatured: false,
    publishedAt: null,
    scheduledAt: null,
    keywords: article.keywords || [],
    seo: {
      ...article.seo,
      canonicalUrl: ''
    }
  });
}

export async function deleteNewsArticle(id: string, contentHash?: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'news', id));
    if (contentHash && /^[a-zA-Z0-9_-]+$/.test(contentHash)) {
      try {
        await setDoc(
          doc(db, 'news_automation_history', contentHash),
          {
            status: 'deleted',
            lastSeenAt: serverTimestamp()
          },
          { merge: true }
        );
      } catch {
        // non-blocking history flag
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `news/${id}`);
  }
}

export async function rejectNewsArticle(id: string, contentHash?: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'news', id));
    if (contentHash && /^[a-zA-Z0-9_-]+$/.test(contentHash)) {
      await setDoc(
        doc(db, 'news_automation_history', contentHash),
        {
          status: 'rejected',
          lastSeenAt: serverTimestamp()
        },
        { merge: true }
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `news/${id}`);
  }
}

export async function fetchNewsAutomationSettings(): Promise<NewsAutomationSettings> {
  try {
    const snap = await getDoc(doc(db, 'news_automation_settings', 'config'));
    if (!snap.exists()) {
      return DEFAULT_AUTOMATION_SETTINGS;
    }
    const data = snap.data() as Record<string, unknown>;
    return {
      autoFetchEnabled: typeof data.autoFetchEnabled === 'boolean' ? data.autoFetchEnabled : true,
      dailyFetchTimeIst: String(data.dailyFetchTimeIst || '04:00 AM'),
      timezone: String(data.timezone || 'Asia/Kolkata'),
      maxStoriesPerRun: typeof data.maxStoriesPerRun === 'number' ? data.maxStoriesPerRun : 10,
      draftApprovalMode: typeof data.draftApprovalMode === 'boolean' ? data.draftApprovalMode : true,
      sources: Array.isArray(data.sources)
        ? (data.sources as NewsAutomationSettings['sources'])
        : DEFAULT_AUTOMATION_SETTINGS.sources,
      lastAttemptedSyncAt: toOptionalDate(data.lastAttemptedSyncAt),
      lastSuccessfulSyncAt: toOptionalDate(data.lastSuccessfulSyncAt),
      lastSyncStatus:
        data.lastSyncStatus === 'success' ||
        data.lastSyncStatus === 'partial' ||
        data.lastSyncStatus === 'failed'
          ? data.lastSyncStatus
          : 'idle',
      totalCollected: typeof data.totalCollected === 'number' ? data.totalCollected : 0,
      totalDuplicatesSkipped:
        typeof data.totalDuplicatesSkipped === 'number' ? data.totalDuplicatesSkipped : 0,
      failedSourcesCount: typeof data.failedSourcesCount === 'number' ? data.failedSourcesCount : 0,
      updatedAt: toOptionalDate(data.updatedAt) || undefined
    };
  } catch {
    return DEFAULT_AUTOMATION_SETTINGS;
  }
}

export async function updateNewsAutomationSettings(
  patch: Partial<NewsAutomationSettings>
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin authentication required.');

  try {
    const payload: Record<string, unknown> = {
      ...patch,
      updatedAt: serverTimestamp()
    };
    await setDoc(doc(db, 'news_automation_settings', 'config'), payload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'news_automation_settings/config');
  }
}

export async function fetchRecentNewsAutomationLogs(maxItems = 10): Promise<NewsAutomationLog[]> {
  try {
    const q = query(
      collection(db, 'news_automation_logs'),
      orderBy('startedAt', 'desc'),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        runId: String(data.runId || d.id),
        startedAt: toDate(data.startedAt),
        completedAt: toDate(data.completedAt),
        timezone: String(data.timezone || 'Asia/Kolkata'),
        sourcesAttempted: Number(data.sourcesAttempted || 0),
        sourcesSuccessful: Number(data.sourcesSuccessful || 0),
        sourcesFailed: Number(data.sourcesFailed || 0),
        storiesFetched: Number(data.storiesFetched || 0),
        storiesAccepted: Number(data.storiesAccepted || 0),
        duplicatesSkipped: Number(data.duplicatesSkipped || 0),
        draftsCreated: Number(data.draftsCreated || 0),
        failedSources: Array.isArray(data.failedSources) ? data.failedSources.map(String) : [],
        errors: Array.isArray(data.errors) ? data.errors.map(String) : [],
        status:
          data.status === 'success' || data.status === 'partial' || data.status === 'failed'
            ? data.status
            : 'success',
        triggeredBy: data.triggeredBy === 'manual_dispatch' ? 'manual_dispatch' : 'cron_schedule'
      };
    });
  } catch {
    return [];
  }
}

