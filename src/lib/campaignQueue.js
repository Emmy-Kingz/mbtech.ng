import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase.js';
import { APP_ID } from './config.js';
import { publicationDraft } from './campaigns.js';

export const queueEnabled = import.meta.env.VITE_EMAIL_QUEUE_ENABLED === 'true';
export async function queueCampaign({id, type, sourceId = '', title}) {
  if (!queueEnabled) return false;
  const ref = doc(db, 'artifacts', APP_ID, 'public', 'data', 'mbtech_email_jobs', id);
  return runTransaction(db, async tx => {
    if ((await tx.get(ref)).exists()) return false;
    tx.set(ref, {type, sourceId, title, status: 'queued', createdAt: serverTimestamp()});
    return true;
  });
}
export async function queuePublication(type, id, before, after) {
  if (!queueEnabled) return false;
  const job = publicationDraft(type, id, before, after);
  return job ? queueCampaign(job) : false;
}
