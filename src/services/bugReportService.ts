import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';

export type BugCategory = 'playback' | 'download' | 'link' | 'ui' | 'other';

export interface BugReportInput {
  category: BugCategory;
  title: string;
  description: string;
  movieTitle?: string;
}

export interface SubmittedBugSummary {
  id: string;
  category: BugCategory;
  title: string;
  description: string;
  movieTitle: string;
  createdAt: number;
}

const BUG_REPORTS_PATH = 'bugReports';
const ALLOWED_CATEGORIES: BugCategory[] = ['playback', 'download', 'link', 'ui', 'other'];

function getCompactDeviceInfo(): string {
  try {
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown';
    const vw = typeof window !== 'undefined' ? window.innerWidth : 0;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 0;
    return `${vw}x${vh} | ${ua}`.slice(0, 200);
  } catch {
    return 'unknown';
  }
}

export async function submitBugReport(input: BugReportInput): Promise<SubmittedBugSummary> {
  const category: BugCategory = ALLOWED_CATEGORIES.includes(input.category) ? input.category : 'other';
  const title = input.title.trim().slice(0, 120);
  const description = input.description.trim().slice(0, 1500);
  const movieTitle = (input.movieTitle || '').trim().slice(0, 150);

  if (title.length < 3) {
    throw new Error('Please enter a short issue title (at least 3 characters).');
  }
  if (description.length < 5) {
    throw new Error('Please describe the issue (at least 5 characters).');
  }

  const reportId = `bug-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const deviceInfo = getCompactDeviceInfo();
  const docRef = doc(db, BUG_REPORTS_PATH, reportId);

  try {
    await setDoc(docRef, {
      category,
      title,
      description,
      movieTitle,
      deviceInfo,
      status: 'open',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${BUG_REPORTS_PATH}/${reportId}`);
    throw error;
  }

  return {
    id: reportId,
    category,
    title,
    description,
    movieTitle,
    createdAt: Date.now(),
  };
}
