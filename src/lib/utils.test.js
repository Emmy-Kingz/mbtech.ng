import { describe, it, expect, vi } from 'vitest';
import { esc, normalizePhone, isEmail, naira, orderRef, safeUrl, csvCell, normalizeProductImage, categoryFallbackImage } from './utils.js';

describe('esc', () => {
  it('escapes quotes so attribute injection is impossible', () => {
    expect(esc('" onmouseover="x')).toBe('&quot; onmouseover=&quot;x');
    expect(esc("');alert(1);//")).toBe('&#39;);alert(1);//');
    expect(esc('<script>')).toBe('&lt;script&gt;');
  });
  it('handles nullish', () => { expect(esc(null)).toBe(''); expect(esc(undefined)).toBe(''); });
});

describe('csvCell', () => {
  it('neutralizes spreadsheet formulas', () => {
    expect(csvCell('=WEBSERVICE("A1")')).toBe("'=WEBSERVICE(\"A1\")");
    expect(csvCell('+SUM(A1:A2)')).toBe("'+SUM(A1:A2)");
    expect(csvCell('-1')).toBe("'-1");
    expect(csvCell('@SUM(A1)')).toBe("'@SUM(A1)");
  });
  it('removes embedded line breaks', () => {
    expect(csvCell('hello\r\nworld')).toBe('hello world');
  });
});

describe('normalizePhone', () => {
  it.each([['08012345678', '+2348012345678'], ['+234 708 467 2771', '+2347084672771'], ['2349012345678', '+2349012345678'], ['7084672771', '+2347084672771']])('%s', (i, o) => expect(normalizePhone(i)).toBe(o));
  it.each(['123', '', '0601234567', '+1 202 555 0100'])('rejects %s', (i) => expect(normalizePhone(i)).toBeNull());
});

describe('isEmail', () => {
  it('validates', () => { expect(isEmail('a@b.co')).toBe(true); expect(isEmail('bad')).toBe(false); expect(isEmail('a@b')).toBe(false); });
});

describe('naira', () => { it('formats', () => expect(naira(1850000)).toBe('₦1,850,000')); });

describe('orderRef', () => {
  it('matches the pattern enforced by firestore.rules', () => {
    for (let i = 0; i < 200; i++) expect(orderRef()).toMatch(/^MB-[A-Z0-9]{6,12}$/);
  });
});

describe('safeUrl', () => {
  vi.stubGlobal('location', { origin: 'https://mbtech.com.ng' });
  it('blocks dangerous schemes', () => {
    expect(safeUrl('javascript:alert(1)')).toBe('/logo.png');
    expect(safeUrl('data:text/html,<script>')).toBe('/logo.png');
  });
  it('keeps https and roots relative catalog paths', () => {
    expect(safeUrl('https://x.com/a.png')).toBe('https://x.com/a.png');
    expect(safeUrl('product-img/a.png')).toBe('https://mbtech.com.ng/product-img/a.png');
  });
  it('expands product image shorthand and category aliases', () => {
    expect(normalizeProductImage('gadgets/iphone.png')).toBe('/product-img/gadgets/iphone.png');
    expect(normalizeProductImage('electrical/image.png')).toBe('/product-img/electricals/image.png');
    expect(normalizeProductImage('gadgets/iphone/black/front.png')).toBe('/product-img/gadgets/iphone/black/front.png');
    expect(normalizeProductImage('custom/nested/catalog/image.png')).toBe('/product-img/custom/nested/catalog/image.png');
  });
  it('provides fixed category fallback images', () => {
    expect(categoryFallbackImage('Solar & Energy')).toBe('/product-img/defaults/solar-energy.svg');
    expect(categoryFallbackImage('Electricals')).toBe('/product-img/defaults/electricals.svg');
  });
});
