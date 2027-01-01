import { campaignContent, renderCampaign, isPublished } from '../src/lib/campaigns.js';

export const sourceCollections = { store: 'mbtech_products', courses: 'mbtech_courses', info: 'mbtech_updates', events: 'mbtech_events' };
export function makeDraft(job, source, config) {
  if (sourceCollections[job.type] && (!job.sourceId || !isPublished(job.type, source))) return null;
  if (!Number.isSafeInteger(config.listId) || config.listId <= 0 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.sender)) throw new Error('Verified sender and opt-in list required');
  const content = campaignContent(job, source);
  return { name: 'MBTECH:' + job.id, subject: content.subject, sender: { name: 'MBTECH NG', email: config.sender }, recipients: { listIds: [config.listId] }, htmlContent: renderCampaign(content) };
}

// This client supports campaign drafts, contact reads, DOI requests and opt-in-list removal.
// No transactional email or marketing campaign send routes exist here.
export function brevoClient(key, fetcher = fetch) {
  if (!key) throw new Error('BREVO_API_KEY missing');
  async function request(path, method = 'GET', body) {
    const response = await fetcher('https://api.brevo.com/v3' + path, {
      method, redirect: 'error', headers: {'api-key': key, 'accept': 'application/json', 'content-type':'application/json'},
      body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20000)
    });
    if (!response.ok) throw new Error('Brevo HTTP ' + response.status);
    return response.json();
  }
  return {
    createDraft: payload => request('/emailCampaigns', 'POST', payload),
    listContacts: (listId, offset) => request(`/contacts/lists/${listId}/contacts?limit=100&offset=${offset}`),
    createDoiContact: payload => request('/contacts/doubleOptinConfirmation', 'POST', payload),
    removeFromList: (listId, email) => request(`/contacts/lists/${listId}/contacts/remove`, 'POST', {emails:[email]}),
  };
}
export function contactSnapshot(contact, listId) {
  if (!Number.isSafeInteger(contact.id) || contact.id < 1 || typeof contact.email !== 'string') return null;
  return {email: contact.email.trim().toLowerCase(), brevoId: contact.id, listId, suppressed: contact.emailBlacklisted !== false};
}
