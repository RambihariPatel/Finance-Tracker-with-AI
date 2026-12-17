import { describe, expect, test } from 'vitest';
import { formatCurrency, getCurrencySymbol, formatDate } from './format';

describe('Client format utilities', () => {
  test('formatCurrency handles INR, USD, and invalid/empty currency codes safely', () => {
    expect(formatCurrency(50000, 'INR')).toContain('50,000');
    expect(formatCurrency(1200, 'USD')).toContain('1,200');
    expect(formatCurrency(500, '')).toContain('500');
    expect(formatCurrency(500, null)).toContain('500');
    expect(formatCurrency(500, 'INVALID')).toContain('500');
  });

  test('getCurrencySymbol returns expected symbols safely', () => {
    expect(getCurrencySymbol('INR')).toBe('₹');
    expect(getCurrencySymbol('USD')).toContain('$');
    expect(getCurrencySymbol('')).toBe('₹');
    expect(getCurrencySymbol(null)).toBe('₹');
  });

  test('formatDate handles valid dates and empty values', () => {
    expect(formatDate(null)).toBe('-');
    expect(formatDate('2026-12-17')).toContain('2026');
  });
});
