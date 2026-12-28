import { describe, expect, it } from 'vitest';
import { isLiteBrowser } from './lite.js';

describe('isLiteBrowser', () => {
  it('enables the lightweight preview when explicitly requested', () => {
    expect(isLiteBrowser({ search: '?lite=1', connection: { saveData: false, effectiveType: '4g' } })).toBe(true);
  });

  it('allows users to force the full experience on a constrained connection', () => {
    expect(isLiteBrowser({ search: '?lite=0', connection: { saveData: true, effectiveType: '2g' } })).toBe(false);
  });

  it('enables Lite Mode when Data Saver is active', () => {
    expect(isLiteBrowser({ search: '', connection: { saveData: true, effectiveType: '4g' } })).toBe(true);
  });

  it.each(['slow-2g', '2g'])('enables Lite Mode on %s connections', (effectiveType) => {
    expect(isLiteBrowser({ search: '', connection: { saveData: false, effectiveType } })).toBe(true);
  });

  it.each(['3g', '4g'])('keeps the full experience on %s connections', (effectiveType) => {
    expect(isLiteBrowser({ search: '', connection: { saveData: false, effectiveType } })).toBe(false);
  });

  it('defaults to the full experience when Network Information API is unavailable', () => {
    expect(isLiteBrowser({ search: '', connection: undefined })).toBe(false);
  });
});
