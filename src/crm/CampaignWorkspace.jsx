import { useEffect, useState } from 'react';
import { collection, doc, limit, onSnapshot, orderBy, query, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase.js';
import { APP_ID } from '../lib/config.js';
import { queueCampaign, queueEnabled } from '../lib/campaignQueue.js';
import { campaignContent } from '../lib/campaigns.js';

const campaigns = [
  {id:'new-year-2027',type:'new-year',title:'Welcome to 2027'},
  {id:'welcome-existing-2027',type:'welcome-existing',title:'Welcome existing subscribers'},
  {id:'welcome-new-2027',type:'welcome-new',title:'Welcome new subscribers (template)'},
  {id:'digest-2027-launch',type:'digest',title:'2027 launch digest'},
];
const path = 'artifacts/' + APP_ID + '/public/data/';
export default function CampaignWorkspace() {
  const [jobs,setJobs]=useState([]);
  const [contacts,setContacts]=useState(null);
  const [selected,setSelected]=useState(campaigns[0]);
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    if(!queueEnabled)return;
    const stopJobs=onSnapshot(query(collection(db,path+'mbtech_email_jobs'),orderBy('createdAt','desc'),limit(50)),s=>setJobs(s.docs.map(d=>({id:d.id,...d.data()}))),()=>setMessage('Email job access unavailable. Verify deployed rules.'));
    const stopContacts=onSnapshot(query(collection(db,path+'mbtech_brevo_contacts'),limit(100)),s=>setContacts(s.size),()=>setContacts(null));
    return ()=>{stopJobs();stopContacts();};
  },[]);
  async function create() {
    setBusy(true);
    try {setMessage(await queueCampaign(selected)?'Draft queued. Review in Brevo before sending.':'Already queued or disabled.');}
    catch {setMessage('Could not queue campaign. Check access and configuration.');}
    finally {setBusy(false);}
  }
  async function cancel(id) {
    try {await updateDoc(doc(db,path+'mbtech_email_jobs',id),{status:'cancelled',updatedAt:serverTimestamp()});setMessage('Queued draft cancelled.');}
    catch {setMessage('Could not cancel: job may already be processing.');}
  }
  const preview=campaignContent(selected);
  return <section className="space-y-5">
    <header><h1 className="text-2xl font-extrabold text-slate-900">Email campaigns</h1><p className="text-sm text-slate-500">Prepare Brevo drafts and review them in your Brevo account. This workspace cannot send emails.</p></header>
    {!queueEnabled && <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Campaign queue is disabled pending secure configuration.</p>}
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div className="bg-white border border-slate-200 rounded-2xl p-5"><p className="text-sm text-slate-500">Brevo free plan allowance</p><p className="text-2xl font-bold">300 / day</p><p className="text-xs text-slate-500">Check actual remaining credits in Brevo.</p></div>
      <div className="bg-white border border-slate-200 rounded-2xl p-5"><p className="text-sm text-slate-500">Synced list records (sample)</p><p className="text-2xl font-bold">{contacts===null?'—':contacts===100?'100+':contacts}</p><p className="text-xs text-slate-500">Snapshot only; Brevo controls current consent and suppression.</p></div>
    </div>
    <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
      <h2 className="font-bold text-slate-900">Prepare campaign</h2>
      <label className="block text-sm font-semibold" htmlFor="campaign-template">Template</label>
      <select id="campaign-template" className="w-full border rounded-lg p-3" value={selected.id} onChange={e=>setSelected(campaigns.find(c=>c.id===e.target.value))}>{campaigns.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select>
      <div className="p-4 bg-slate-50 rounded-xl"><p className="font-bold">{preview.subject}</p><p className="mt-2 text-sm">{preview.body}</p><a className="text-blue-700 underline text-sm" href={preview.link}>Visit MBTECH NG</a></div>
      <p className="text-xs text-slate-500">The welcome-new draft is a template for a native opt-in automation, not an automatic bulk send. All drafts need audience review.</p>
      <button disabled={!queueEnabled||busy} onClick={create} className="bg-brand-blue text-white rounded-xl px-4 py-3 font-bold disabled:opacity-50">Queue draft</button>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
    </div>
    <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
      <h2 className="font-bold">Recent jobs (up to 50)</h2>
      {!jobs.length && <p className="text-sm text-slate-500">No jobs available.</p>}
      {jobs.map(j=><div key={j.id} className="flex flex-wrap items-center justify-between gap-3 border-b pb-3"><div><p className="font-semibold">{j.title}</p><p className="text-xs text-slate-600">{j.status}{j.brevoCampaignId?' · Brevo #'+j.brevoCampaignId:''}</p></div>{j.status==='queued'&&<button className="text-red-700 text-sm font-bold" onClick={()=>cancel(j.id)}>Cancel</button>}</div>)}
      <a href="https://app.brevo.com/" target="_blank" rel="noopener noreferrer" className="text-blue-700 underline text-sm">Open Brevo to review drafts</a>
    </div>
  </section>;
}
