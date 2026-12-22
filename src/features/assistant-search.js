export function normalizeChatQuery(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s₦]/gu, ' ')
    .replace(/\b(iphon|iphonee|iphine)\b/g, 'iphone')
    .replace(/\b(laptope|labtop)\b/g, 'laptop')
    .replace(/\b(solarp|solars)\b/g, 'solar')
    .replace(/\b(frontend|front end)\b/g, 'frontend')
    .replace(/\b(back end|backend)\b/g, 'backend')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractChatBudget(text) {
  const normalized = String(text || '').toLowerCase();
  const match = normalized.match(/(?:under|below|less than|maximum|max|budget)\s*(?:₦|ngn)?\s*(\d+(?:,\d+)*(?:\.\d+)?)\s*(k|million|m)?/i);
  if (!match) return null;
  let amount = Number(match[1].replace(/,/g, ''));
  if (/k/i.test(match[2] || '')) amount *= 1000;
  if (/million|m/i.test(match[2] || '') && amount < 1000) amount *= 1000000;
  return Number.isFinite(amount) ? amount : null;
}

export function rankChatItems(query, items, getText) {
  const words = normalizeChatQuery(query).split(' ').filter((word) => word.length > 2);
  return items.map((item) => {
    const text = normalizeChatQuery(getText(item));
    let score = text === normalizeChatQuery(query) ? 100 : 0;
    words.forEach((word) => {
      if (text.includes(word)) score += 12;
      if (text.split(' ').some((part) => part.startsWith(word.slice(0, Math.max(3, word.length - 2))))) score += 4;
    });
    return { item, score };
  }).filter((entry) => entry.score > 0).sort((a, b) => b.score - a.score).map((entry) => entry.item);
}
