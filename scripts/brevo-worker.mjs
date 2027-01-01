import { makeDraft, sourceCollections, brevoClient, contactSnapshot } from './brevo-core.mjs';

const env = process.env;
const mode = env.BREVO_MODE || 'dry-run';
if (!['dry-run','drafts'].includes(mode)) throw new Error('Invalid mode');
if (mode === 'dry-run') { console.log('Dry run: no credentials, network calls, or writes.'); process.exit(0); }
for (const name of ['BREVO_API_KEY','BREVO_SENDER_EMAIL','BREVO_OPTIN_LIST_ID','FIREBASE_WORKER_EMAIL','FIREBASE_WORKER_PASSWORD','FIREBASE_WEB_API_KEY','FIREBASE_PROJECT_ID']) {
  if (!env[name]) throw new Error('Missing configuration: ' + name);
}
const { initializeApp, deleteApp } = await import('firebase/app');
const { getAuth, signInWithEmailAndPassword, signOut } = await import('firebase/auth');
const { getFirestore, collection, doc, getDoc, getDocs, query, limit, where, updateDoc, setDoc, runTransaction, serverTimestamp, terminate } = await import('firebase/firestore');
const config = {sender:env.BREVO_SENDER_EMAIL,listId:Number(env.BREVO_OPTIN_LIST_ID)};
if (!Number.isSafeInteger(config.listId) || config.listId < 1) throw new Error('Invalid opt-in list');
const app = initializeApp({apiKey:env.FIREBASE_WEB_API_KEY,projectId:env.FIREBASE_PROJECT_ID,authDomain:env.FIREBASE_PROJECT_ID+'.firebaseapp.com'});
const auth = getAuth(app), db = getFirestore(app);
const base = 'artifacts/mbtech-public-store/public/data/';
const client = brevoClient(env.BREVO_API_KEY);
let failures = 0, drafted = 0, synced = 0;
try {
  await signInWithEmailAndPassword(auth,env.FIREBASE_WORKER_EMAIL,env.FIREBASE_WORKER_PASSWORD);
  // Contacts are copied ONLY from a dedicated double-opt-in list; MBTECH registrations
  // and guest enquiries never silently become subscribers. This snapshot is not a send authority.
  for (let offset=0;offset<2000;offset+=100) {
    const page=await client.listContacts(config.listId,offset);
    if (!Array.isArray(page.contacts)) throw new Error('Unexpected Brevo contact response');
    for (const contact of page.contacts) {
      const row=contactSnapshot(contact,config.listId);
      if(!row) continue;
      await setDoc(doc(db,base+'mbtech_brevo_contacts',String(row.brevoId)),{...row,syncedAt:serverTimestamp()});
      synced++;
    }
    if(page.contacts.length<100) break;
  }
  // Claim before calling the external API. Ambiguous failures stay "processing"
  // and require manual reconciliation instead of creating duplicate campaigns.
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
  console.log(JSON.stringify({drafted,synced,failures,mode}));
  if(failures)process.exitCode=1;
} catch {
  console.error('Brevo worker stopped; check configuration and provider access. No sends are supported.');
  process.exitCode=1;
} finally {
  await signOut(auth).catch(()=>{});
  await terminate(db);
  await deleteApp(app);
}
