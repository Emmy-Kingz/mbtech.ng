import test from 'node:test';
import assert from 'node:assert/strict';
import { publicationDraft, campaignContent, renderCampaign } from '../src/lib/campaigns.js';
import { makeDraft, brevoClient, contactSnapshot } from './brevo-core.mjs';
const config={sender:'test@example.com',listId:1};
test('publishing creates one deterministic draft, edits and hidden items do not',()=>{
  assert.deepEqual(publicationDraft('info','one',{published:false},{published:true,title:'News'}),{id:'info-one',type:'info',sourceId:'one',title:'News'});
  assert.equal(publicationDraft('info','one',{published:true},{published:true,title:'Edit'}),null);
  assert.equal(publicationDraft('courses','one',null,{published:false,title:'Course'}),null);
  assert.equal(publicationDraft('events','one',null,{status:'Cancelled',title:'Event'}),null);
  assert.equal(publicationDraft('store','one',null,{name:'Product'}).id,'store-one');
});
test('worker rechecks publication and uses current title; HTML escaped',()=>{
  assert.equal(makeDraft({id:'info-one',type:'info',sourceId:'one'}, {published:false}, config),null);
  const draft=makeDraft({id:'store-one',type:'store',sourceId:'one'}, {name:'<script>x</script>'}, config);
  assert.equal(draft.name,'MBTECH:store-one');
  assert.ok(draft.htmlContent.includes('&lt;script&gt;'));
  assert.ok(!draft.htmlContent.includes('<script>'));
  assert.ok(draft.htmlContent.includes('{{ unsubscribe }}'));
  assert.deepEqual(draft.recipients,{listIds:[1]});
  assert.throws(()=>makeDraft({id:'2027',type:'new-year'},null,{sender:'wrong',listId:0}));
  assert.ok(renderCampaign(campaignContent({type:'new-year'})).includes('2027'));
});
test('provider client only creates drafts and reads contacts, never sends',async()=>{
  const calls=[];
  const api=brevoClient('fixture-key',async (url,opts)=>{calls.push([url,opts.method]);return {ok:true,json:async()=>({id:42})};});
  await api.createDraft({name:'sample'});
  await api.listContacts(5,0);
  assert.deepEqual(calls,[['https://api.brevo.com/v3/emailCampaigns','POST'],['https://api.brevo.com/v3/contacts/lists/5/contacts?limit=100&offset=0','GET']]);
  assert.equal(api.send,undefined);
  assert.equal(contactSnapshot({id:1,email:'Example@EXAMPLE.COM'},1).suppressed,true);
  assert.equal(contactSnapshot({id:1,email:'Example@EXAMPLE.COM',emailBlacklisted:false},1).email,'example@example.com');
});
