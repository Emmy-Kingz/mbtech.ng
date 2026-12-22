import { describe, it, expect } from 'vitest';
import { normalizeChatQuery, extractChatBudget, rankChatItems } from './assistant-search.js';

describe('assistant on-device search', () => {
  it('normalizes common spelling and punctuation', () => {
    expect(normalizeChatQuery('  IPHONe  & laptop! ')).toBe('iphone laptop');
  });

  it('extracts Nigerian budgets in naira and thousands', () => {
    expect(extractChatBudget('gadgets under ₦500k')).toBe(500000);
    expect(extractChatBudget('course less than 200,000')).toBe(200000);
    expect(extractChatBudget('show me gadgets')).toBeNull();
  });

  it('ranks exact and partial catalog matches', () => {
    const items = [
      { name: 'Solar Inverter' },
      { name: 'Laptop Computer' },
      { name: 'iPhone 15 Pro' },
    ];
    expect(rankChatItems('iphone', items, (item) => item.name)[0].name).toBe('iPhone 15 Pro');
  });
});
