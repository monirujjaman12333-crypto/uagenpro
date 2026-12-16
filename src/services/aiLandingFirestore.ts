import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  limit,
  setDoc,
  deleteDoc,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { AiLandingProject, AiPublishedPage } from '../types/aiLanding';
import {
  buildCanonicalAiPublicUrl,
  buildUniqueAiSlug,
  generateAiProjectId,
} from '../utils/aiLandingId';
import { compileFullLandingHtml } from '../utils/aiHtmlCompiler';
import { publishToEdgeKv, unpublishFromEdgeKv } from './aiLandingService';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(error instanceof Error ? error.message : String(error));
}

const PROJECTS_COLLECTION = 'user_landing_pages';
const PUBLISHED_COLLECTION = 'ai_published_pages';

function assertAuthenticatedUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Authentication required. Please sign in first.');
  }
  return uid;
}

function estimateByteSize(obj: unknown): number {
  return new Blob([JSON.stringify(obj)]).size;
}

export function toMillis(ts: any): number {
  if (!ts) return 0;
  if (typeof ts === 'number') return ts;
  if (typeof ts?.toMillis === 'function') return ts.toMillis();
  if (typeof ts?.seconds === 'number') return ts.seconds * 1000;
  const parsed = Date.parse(String(ts));
  return Number.isNaN(parsed) ? 0 : parsed;
}

/**
 * Fetches ONLY the authenticated user's AI landing page projects.
 * Enforces ownerUid == authenticated Firebase Auth UID.
 */
export async function fetchUserAiProjects(): Promise<AiLandingProject[]> {
  const uid = assertAuthenticatedUid();
  try {
    const q = query(
      collection(db, PROJECTS_COLLECTION),
      where('ownerUid', '==', uid),
      limit(200)
    );
    const snap = await getDocs(q);
    const list: AiLandingProject[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() as AiLandingProject;
      if (data.ownerUid === uid) {
        list.push({
          ...data,
          projectId: docSnap.id,
        });
      }
    });
    list.sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, PROJECTS_COLLECTION);
  }
}

/**
 * Creates a new private AI landing page project for the authenticated user.
 */
export async function createAiProject(
  projectData: Omit<
    AiLandingProject,
    'projectId' | 'ownerUid' | 'createdAt' | 'updatedAt' | 'publishedAt'
  >
): Promise<AiLandingProject> {
  const uid = assertAuthenticatedUid();
  const projectId = generateAiProjectId();
  const docPath = `${PROJECTS_COLLECTION}/${projectId}`;

  const payload = {
    projectId,
    ownerUid: uid,
    offerName: projectData.offerName.slice(0, 160),
    html: projectData.html,
    css: projectData.css,
    js: projectData.js,
    ctaUrl: projectData.ctaUrl || '',
    hasPlaceholderCta: Boolean(projectData.hasPlaceholderCta),
    images: {
      attachedImages: (projectData.images?.attachedImages || []).slice(0, 3),
    },
    aiHistory: (projectData.aiHistory || []).slice(-40),
    status: 'draft' as const,
    publicSlug: null,
    publishedUrl: null,
    thumbnail: projectData.thumbnail ?? null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    publishedAt: null,
  };

  if (estimateByteSize(payload) > 950_000) {
    throw new Error(
      'Project exceeds Firestore 950KB safe size limit. Please remove or use smaller attached images.'
    );
  }

  try {
    await setDoc(doc(db, PROJECTS_COLLECTION, projectId), payload);
    const freshSnap = await getDoc(doc(db, PROJECTS_COLLECTION, projectId));
    if (freshSnap.exists()) {
      return freshSnap.data() as AiLandingProject;
    }
    return {
      ...payload,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, docPath);
  }
}

/**
 * Saves updates to an existing private AI landing page project owned by the authenticated user.
 */
export async function saveAiProject(
  project: AiLandingProject
): Promise<AiLandingProject> {
  const uid = assertAuthenticatedUid();
  const docPath = `${PROJECTS_COLLECTION}/${project.projectId}`;
  const docRef = doc(db, PROJECTS_COLLECTION, project.projectId);

  try {
    const existingSnap = await getDoc(docRef);
    if (!existingSnap.exists()) {
      throw new Error('Project not found.');
    }
    const existingData = existingSnap.data() as AiLandingProject;
    if (existingData.ownerUid !== uid) {
      throw new Error('You do not have permission to edit this project.');
    }

    const updatedPayload = {
      projectId: existingData.projectId,
      ownerUid: uid,
      offerName: project.offerName.slice(0, 160),
      html: project.html,
      css: project.css,
      js: project.js,
      ctaUrl: project.ctaUrl || '',
      hasPlaceholderCta: Boolean(project.hasPlaceholderCta),
      images: {
        attachedImages: (project.images?.attachedImages || []).slice(0, 3),
      },
      aiHistory: (project.aiHistory || []).slice(-40),
      status: existingData.status,
      publicSlug: existingData.publicSlug ?? null,
      publishedUrl: existingData.publishedUrl ?? null,
      thumbnail: project.thumbnail ?? existingData.thumbnail ?? null,
      createdAt: existingData.createdAt,
      updatedAt: serverTimestamp(),
      publishedAt: existingData.publishedAt ?? null,
    };

    if (estimateByteSize(updatedPayload) > 950_000) {
      throw new Error(
        'Project exceeds Firestore 950KB safe size limit. Please reduce image sizes or code length.'
      );
    }

    await setDoc(docRef, updatedPayload);
    const refreshed = await getDoc(docRef);
    return (refreshed.exists() ? refreshed.data() : updatedPayload) as AiLandingProject;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, docPath);
  }
}

/**
 * Publishes or Republishes an AI landing page atomically using a Firestore transaction.
 * - mode: 'republish' updates the existing publicSlug URL if already published.
 * - mode: 'new' creates a new independent publicSlug & URL (/p/<UNIQUE_SLUG>).
 */
export async function publishAiProject(
  project: AiLandingProject,
  mode: 'republish' | 'new' = 'republish'
): Promise<AiLandingProject> {
  const uid = assertAuthenticatedUid();
  if (!project.html?.trim()) {
    throw new Error('Cannot publish an empty landing page.');
  }

  const projectRef = doc(db, PROJECTS_COLLECTION, project.projectId);
  const isRepublishExisting =
    mode === 'republish' && Boolean(project.publicSlug);

  let lastError: unknown = null;
  const maxAttempts = isRepublishExisting ? 1 : 4;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const targetSlug = isRepublishExisting
      ? (project.publicSlug as string)
      : buildUniqueAiSlug(project.offerName);
    const publishedUrl = buildCanonicalAiPublicUrl(targetSlug);
    const publishedRef = doc(db, PUBLISHED_COLLECTION, targetSlug);

    try {
      await runTransaction(db, async (tx) => {
        const projectSnap = await tx.get(projectRef);
        if (!projectSnap.exists()) {
          throw new Error('Project does not exist.');
        }
        const currentProj = projectSnap.data() as AiLandingProject;
        if (currentProj.ownerUid !== uid) {
          throw new Error('Only the project owner can publish this landing page.');
        }

        const existingPubSnap = await tx.get(publishedRef);

        if (isRepublishExisting && existingPubSnap.exists()) {
          const pubData = existingPubSnap.data() as AiPublishedPage;
          if (pubData.ownerUid !== uid) {
            throw new Error('Publication ownership mismatch.');
          }
          tx.update(publishedRef, {
            offerName: project.offerName.slice(0, 160),
            html: project.html,
            css: project.css,
            js: project.js,
            images: {
              attachedImages: (project.images?.attachedImages || []).slice(0, 3),
            },
            status: 'published',
            updatedAt: serverTimestamp(),
          });
        } else {
          if (existingPubSnap.exists()) {
            throw new Error('COLLISION');
          }

          tx.set(publishedRef, {
            publicSlug: targetSlug,
            projectId: project.projectId,
            ownerUid: uid,
            offerName: project.offerName.slice(0, 160),
            html: project.html,
            css: project.css,
            js: project.js,
            images: {
              attachedImages: (project.images?.attachedImages || []).slice(0, 3),
            },
            status: 'published',
            publishedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        tx.set(projectRef, {
          projectId: currentProj.projectId,
          ownerUid: uid,
          offerName: project.offerName.slice(0, 160),
          html: project.html,
          css: project.css,
          js: project.js,
          ctaUrl: project.ctaUrl || '',
          hasPlaceholderCta: Boolean(project.hasPlaceholderCta),
          images: {
            attachedImages: (project.images?.attachedImages || []).slice(0, 3),
          },
          aiHistory: (project.aiHistory || []).slice(-40),
          status: 'published',
          publicSlug: targetSlug,
          publishedUrl,
          thumbnail: project.thumbnail ?? currentProj.thumbnail ?? null,
          createdAt: currentProj.createdAt,
          updatedAt: serverTimestamp(),
          publishedAt: currentProj.publishedAt ?? serverTimestamp(),
        });
      });

      const updatedSnap = await getDoc(projectRef);
      const finalProject = updatedSnap.data() as AiLandingProject;

      // Best-effort sync to Cloudflare KV so edge URLs (/p/<slug> & <slug>.uagenpro.cv) serve instantly
      const compiledHtml = compileFullLandingHtml({
        title: finalProject.offerName,
        html: finalProject.html,
        css: finalProject.css,
        js: finalProject.js,
        images: finalProject.images || { attachedImages: [] },
        forPublicView: true,
      });
      await publishToEdgeKv({
        publicSlug: targetSlug,
        projectId: finalProject.projectId,
        offerName: finalProject.offerName,
        compiledHtml,
      });

      return finalProject;
    } catch (err: any) {
      if (err?.message === 'COLLISION') {
        lastError = err;
        continue;
      }
      handleFirestoreError(err, OperationType.WRITE, `${PROJECTS_COLLECTION}/${project.projectId}`);
    }
  }

  throw lastError ?? new Error('Could not allocate a unique public URL. Please try again.');
}

/**
 * Unpublishes an AI landing page: deletes the public projection and resets project to draft.
 */
export async function unpublishAiProject(
  project: AiLandingProject
): Promise<AiLandingProject> {
  const uid = assertAuthenticatedUid();
  const projectRef = doc(db, PROJECTS_COLLECTION, project.projectId);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(projectRef);
      if (!snap.exists()) {
        throw new Error('Project not found.');
      }
      const data = snap.data() as AiLandingProject;
      if (data.ownerUid !== uid) {
        throw new Error('Only the project owner can unpublish this page.');
      }

      if (data.publicSlug) {
        const pubRef = doc(db, PUBLISHED_COLLECTION, data.publicSlug);
        const pubSnap = await tx.get(pubRef);
        if (pubSnap.exists() && pubSnap.data().ownerUid === uid) {
          tx.delete(pubRef);
        }
      }

      tx.set(projectRef, {
        ...data,
        status: 'draft',
        publicSlug: null,
        publishedUrl: null,
        publishedAt: null,
        updatedAt: serverTimestamp(),
      });
    });

    if (project.publicSlug) {
      await unpublishFromEdgeKv(project.publicSlug);
    }

    const refreshed = await getDoc(projectRef);
    return refreshed.data() as AiLandingProject;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${PROJECTS_COLLECTION}/${project.projectId}`);
  }
}

/**
 * Deletes a user's project and any associated public publication record.
 */
export async function deleteAiProject(project: AiLandingProject): Promise<void> {
  const uid = assertAuthenticatedUid();
  const projectRef = doc(db, PROJECTS_COLLECTION, project.projectId);

  try {
    const snap = await getDoc(projectRef);
    if (!snap.exists()) return;
    const data = snap.data() as AiLandingProject;
    if (data.ownerUid !== uid) {
      throw new Error('You do not have permission to delete this project.');
    }

    if (data.publicSlug) {
      await deleteDoc(doc(db, PUBLISHED_COLLECTION, data.publicSlug)).catch(() => {});
      await unpublishFromEdgeKv(data.publicSlug);
    }

    await deleteDoc(projectRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${PROJECTS_COLLECTION}/${project.projectId}`);
  }
}

/**
 * Public (unauthenticated) reader for /p/:uniqueSlug (and legacy /ai/:slug/:uniqueId).
 * Reads ONLY from ai_published_pages/{publicSlug}, never private drafts.
 */
export async function fetchPublishedAiPage(
  publicSlug: string
): Promise<AiPublishedPage | null> {
  if (!/^[a-z0-9][a-z0-9-]{3,110}$/.test(publicSlug)) {
    return null;
  }
  const pubRef = doc(db, PUBLISHED_COLLECTION, publicSlug);
  try {
    const snap = await getDoc(pubRef);
    if (!snap.exists()) {
      return null;
    }
    const data = snap.data() as AiPublishedPage;
    if (data.status !== 'published') {
      return null;
    }
    return data;
  } catch (err) {
    console.warn('Public AI page fetch notice:', err);
    return null;
  }
}
