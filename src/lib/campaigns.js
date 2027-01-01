// Shared, deterministic marketing draft rules. No API credentials or customer data.
export const CAMPAIGN_TYPES = ['new-year', 'welcome-existing', 'welcome-new', 'store', 'courses', 'info', 'events', 'digest'];
const sections = { store: 'store', courses: 'courses', info: 'info', events: 'info', digest: 'info', 'new-year': 'home', 'welcome-existing': 'home', 'welcome-new': 'home' };

export function isPublished(type, item) {
  if (!item) return false;
  if (type === 'store') return item.published !== false;
  if (type === 'courses' || type === 'info') return item.published !== false;
  if (type === 'events') return item.status === 'Active';
  return false;
}

export function publicationDraft(type, id, before, after) {
  if (!isPublished(type, after) || isPublished(type, before)) return null;
  const title = String(after.name || after.title || '').trim().slice(0, 120);
  if (!title || !/^[A-Za-z0-9_-]{1,128}$/.test(id)) return null;
  return { id: `${type}-${id}`, type, sourceId: id, title };
}

export function campaignContent(job, source) {
  if (!CAMPAIGN_TYPES.includes(job.type)) throw new Error('Unsupported campaign type');
  const title = String(source?.name || source?.title || job.title || '').trim().slice(0, 120);
  const route = sections[job.type];
  const deep = ['store', 'courses'].includes(job.type) && job.sourceId ? '/' + encodeURIComponent(job.sourceId) : '';
  const link = `https://mbtech.com.ng/#${route}${deep}`;
  const copy = {
    'new-year': ['Welcome to 2027 from MBTECH NG!', 'Happy New Year! Thank you for being part of our community. Explore technology training, gadgets, solar solutions and opportunities in 2027.'],
    'welcome-existing': ['Welcome back to MBTECH NG', 'Thank you for being part of our community. Explore our academy, store, services and opportunities.'],
    'welcome-new': ['Welcome to the MBTECH community', 'Discover practical technology training, products, services and opportunities.'],
    store: [`New arrival: ${title}`, `Discover ${title} in the MBTECH store. Visit our website for current details, pricing and availability.`],
    courses: [`Explore our course: ${title}`, `Discover ${title} at MBTECH Academy. Visit our website for current course details and enrolment.`],
    info: [`MBTECH update: ${title}`, `Our latest update, ${title}, is available on the MBTECH website.`],
    events: [`Upcoming MBTECH event: ${title}`, `Explore ${title} and see current event information on our website.`],
    digest: ['What’s new at MBTECH NG', 'Explore our latest products, courses, announcements and events.'],
  }[job.type];
  return { subject: copy[0], body: copy[1], link };
}
export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}
export function renderCampaign(content) {
  return `<!doctype html><html lang="en"><body style="margin:0;background:#f1f5f9;font-family:Arial,sans-serif;color:#172b43"><div style="max-width:600px;margin:auto;background:white;padding:28px"><img src="https://mbtech.com.ng/logo.png" alt="MBTECH NG" width="80"><h1 style="color:#154b85;font-size:26px">${escapeHtml(content.subject)}</h1><p style="font-size:16px;line-height:1.7">${escapeHtml(content.body)}</p><p><a style="display:inline-block;background:#154b85;color:white;padding:14px 20px;text-decoration:none;border-radius:6px" href="${escapeHtml(content.link)}">Visit MBTECH NG</a></p><hr><p style="font-size:12px;color:#475569">Mesobest Technology NG · Ikorodu, Lagos, Nigeria<br><a href="{{ unsubscribe }}">Unsubscribe</a></p></div></body></html>`;
}
