import { describe, expect, test } from 'vitest';
import { formatCurrency, getCurrencySymbol, formatDate } from './format';

describe('Client format utilities', () => {
  test('formatCurrency formats INR and USD properly', () => {
    expect(formatCurrency(50000, 'INR')).toContain('50,000');
    expect(formatCurrency(1200, 'USD')).toContain('1,200');
  });

  test('getCurrencySymbol returns expected symbols', () => {
    expect(getCurrencySymbol('INR')).toBe('₹');
    expect(getCurrencySymbol('USD')).toContain('$');
  });

  test('formatDate handles valid dates and empty values', () => {
    expect(formatDate(null)).toBe('-');
    expect(formatDate('2026-12-17')).toContain('2026');
  });
});
