import { makeDraft, sourceCollections, brevoClient, contactSnapshot } from './brevo-core.mjs';
import { createHash } from 'node:crypto';

const env = process.env;
const mode = env.BREVO_MODE || 'dry-run';
if (!['dry-run','drafts'].includes(mode)) throw new Error('Invalid mode');
if (mode === 'dry-run') { console.log('Dry run: no credentials, network calls, or writes.'); process.exit(0); }
for (const name of ['BREVO_API_KEY','BREVO_SENDER_EMAIL','BREVO_OPTIN_LIST_ID','FIREBASE_WORKER_EMAIL','FIREBASE_WORKER_PASSWORD','FIREBASE_WEB_API_KEY','FIREBASE_PROJECT_ID']) {
  if (!env[name]) throw new Error('Missing configuration: ' + name);
}
const { initializeApp, deleteApp } = await import('firebase/app');
const { getAuth, signInWithEmailAndPassword, signOut } = await import('firebase/auth');
const { getFirestore, collection, doc, getDoc, getDocs, query, limit, where, startAfter, updateDoc, deleteDoc, setDoc, runTransaction, serverTimestamp, terminate } = await import('firebase/firestore');
const config = {sender:env.BREVO_SENDER_EMAIL,listId:Number(env.BREVO_OPTIN_LIST_ID)};
if (!Number.isSafeInteger(config.listId) || config.listId < 1) throw new Error('Invalid opt-in list');
const app = initializeApp({apiKey:env.FIREBASE_WEB_API_KEY,projectId:env.FIREBASE_PROJECT_ID,authDomain:env.FIREBASE_PROJECT_ID+'.firebaseapp.com'});
const auth = getAuth(app), db = getFirestore(app);
const base = 'artifacts/mbtech-public-store/public/data/';
const client = brevoClient(env.BREVO_API_KEY);
let failures = 0, drafted = 0, synced = 0, doiRequested = 0, removed = 0;
let phase = 'Firebase authentication';
try {
  await signInWithEmailAndPassword(auth,env.FIREBASE_WORKER_EMAIL,env.FIREBASE_WORKER_PASSWORD);
  phase = 'Brevo contact read';
  // Mirror the existing confirmed Brevo list for CRM display. This is not send authority.
  const confirmedEmails = new Set();
  for (let offset=0;offset<2000;offset+=100) {
    const page=await client.listContacts(config.listId,offset);
    if (!Array.isArray(page.contacts)) throw new Error('Unexpected Brevo contact response');
    for (const contact of page.contacts) {
      phase = 'Firebase CRM contact snapshot write';
      const row=contactSnapshot(contact,config.listId);
      if(!row) continue;
      await setDoc(doc(db,base+'mbtech_brevo_contacts',String(row.brevoId)),{...row,syncedAt:serverTimestamp()});
      if(!row.suppressed) confirmedEmails.add(row.email);
      synced++;
    }
    if(page.contacts.length<100) break;
  }

  // Historical lead records are eligible only when they contain affirmative consent
  // metadata. Legacy records without this evidence are deliberately excluded.
  phase = 'Consent evidence lookup';
  let consentCursor;
  for(let page=0;page<20;page++) {
    const constraints=[where('marketingOptIn','==',true),...(consentCursor?[startAfter(consentCursor)]:[]),limit(100)];
    phase = 'Consent evidence lookup';
    const consentedLeads=await getDocs(query(collection(db,base+'mbtech_connect_leads'),...constraints));
    for(const leadDoc of consentedLeads.docs) {
    const lead=leadDoc.data();
    const email=String(lead.email||'').trim().toLowerCase();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !lead.marketingConsentAt || !['contact-form','talent-form','legacy-verified'].includes(lead.marketingConsentSource)) continue;
    const emailHash=createHash('sha256').update(email).digest('hex');
    phase = 'Sync ledger lookup';
    const existing=await getDocs(query(collection(db,base+'mbtech_brevo_sync'),where('emailHash','==',emailHash),limit(1)));
    if(existing.size || confirmedEmails.has(email)) continue;
    const templateId=Number(env.BREVO_DOI_TEMPLATE_ID);
    const redirectUrl=env.BREVO_DOI_REDIRECT_URL;
    if(!Number.isSafeInteger(templateId) || templateId<1 || !/^https:\/\//i.test(redirectUrl||'')) {
      throw new Error('Double opt-in template configuration missing');
    }
    const syncRef=doc(db,base+'mbtech_brevo_sync',leadDoc.id);
    await setDoc(syncRef,{emailHash,status:'processing',updatedAt:serverTimestamp()});
    phase = 'Brevo double opt-in request';
    await client.createDoiContact({
      email,
      includeListIds:[config.listId],
      redirectionUrl:redirectUrl,
      templateId,
      attributes:lead.name ? {FNAME:String(lead.name).slice(0,100)} : {},
    });
    await updateDoc(syncRef,{status:'doi_requested',updatedAt:serverTimestamp()});
    doiRequested++;
    }
    if(consentedLeads.size<100) break;
    consentCursor=consentedLeads.docs.at(-1);
  }
  // Claim before calling the external API. Ambiguous failures stay "processing"
  // and require manual reconciliation instead of creating duplicate campaigns.
  phase = 'Email job lookup';
  const jobs=await getDocs(query(collection(db,base+'mbtech_email_jobs'),where('status','==','queued'),limit(20)));
  for(const snapshot of jobs.docs) {
    const job={id:snapshot.id,...snapshot.data()};
    try {
      const claimed=await runTransaction(db,async tx=>{
        const latest=await tx.get(snapshot.ref);
        if(latest.data()?.status!=='queued')return false;
        tx.update(snapshot.ref,{status:'processing',updatedAt:serverTimestamp()});
        return true;
      });
      if(!claimed)continue;
      if(job.type==='contact-remove') {
        const email=String(job.targetEmail||'').trim().toLowerCase();
        if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          await updateDoc(snapshot.ref,{status:'skipped',updatedAt:serverTimestamp()});
          continue;
        }
        if(confirmedEmails.has(email)) await client.removeFromList(config.listId,email);
        const mirrored=await getDocs(query(collection(db,base+'mbtech_brevo_contacts'),where('email','==',email),limit(100)));
        for(const contact of mirrored.docs) await deleteDoc(contact.ref);
        await updateDoc(snapshot.ref,{status:'removed',updatedAt:serverTimestamp()});
        removed++;
        continue;
      }
      let source;
      if(sourceCollections[job.type] && job.sourceId) {
        const item=await getDoc(doc(db,base+sourceCollections[job.type],job.sourceId));
        source=item.exists()?item.data():null;
      }
      const payload=makeDraft(job,source,config);
      if(!payload){await updateDoc(snapshot.ref,{status:'skipped',updatedAt:serverTimestamp()});continue;}
      const result=await client.createDraft(payload);
      if(!Number.isSafeInteger(result.id))throw new Error('Invalid Brevo draft response');
      await updateDoc(snapshot.ref,{status:'drafted',brevoCampaignId:result.id,updatedAt:serverTimestamp()});
      drafted++;
    } catch {
      failures++;
      // Never print raw provider responses, customer data, credentials or job contents.
      console.error('A draft job needs manual reconciliation.');
    }
  }
  console.log(JSON.stringify({drafted,synced,doiRequested,removed,failures,mode}));
  if(failures)process.exitCode=1;
} catch (error) {
  const status = error instanceof Error && /^Brevo HTTP [1-5][0-9]{2}$/.test(error.message) ? ' (' + error.message + ')' : '';
  console.error('Brevo worker stopped during ' + phase + status + '; check the relevant account access or Firebase rules. No campaign sends are supported.');
  process.exitCode=1;
} finally {
  await signOut(auth).catch(()=>{});
  await terminate(db);
  await deleteApp(app);
}
