import { describe, expect, it, beforeEach } from 'vitest';
import {
  formatCurrency,
  formatLocation,
  formatNumber,
  getInitials,
  getMovementTypeMeta,
  getStockStatusMeta,
} from '../utils/formatters';
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
} from '../utils/tokenStorage';
import { formatReportCell } from '../utils/reportExports';
import { NAV_ITEMS, SUGGESTED_AI_PROMPTS, resolveApiBaseUrl } from '../utils/constants';

describe('Formatters & Status Metadata', () => {
  it('formats currency, numbers, locations, and initials', () => {
    expect(formatCurrency(1250.5)).toBe('$1,250.50');
    expect(formatNumber(14820)).toBe('14,820');
    expect(formatLocation({ zone: 'B', aisle: '03', bin: '12' })).toBe('B-03-12');
    expect(getInitials('Alex Morgan')).toBe('AM');
    expect(getInitials('')).toBe('SS');
  });

  it('maps stock statuses accurately', () => {
    expect(getStockStatusMeta('in_stock')).toEqual({ label: 'In Stock', variant: 'success' });
    expect(getStockStatusMeta('low_stock')).toEqual({ label: 'Low Stock', variant: 'warning' });
    expect(getStockStatusMeta('out_of_stock')).toEqual({ label: 'Out of Stock', variant: 'danger' });
  });

  it('maps stock movement types accurately', () => {
    expect(getMovementTypeMeta('IN').label).toBe('Stock In');
    expect(getMovementTypeMeta('OUT').label).toBe('Stock Out');
    expect(getMovementTypeMeta('ADJUSTMENT').label).toBe('Adjustment');
    expect(getMovementTypeMeta('TRANSFER').label).toBe('Transfer');
  });
});

describe('Remember-Me Token Storage', () => {
  beforeEach(() => {
    clearStoredToken();
  });

  it('stores token in localStorage when rememberMe is true', () => {
    setStoredToken('jwt-persist', true);
    expect(localStorage.getItem('smartstock_auth_token')).toBe('jwt-persist');
    expect(sessionStorage.getItem('smartstock_auth_token')).toBeNull();
    expect(getStoredToken()).toBe('jwt-persist');
  });

  it('stores token in sessionStorage when rememberMe is false', () => {
    setStoredToken('jwt-session', false);
    expect(sessionStorage.getItem('smartstock_auth_token')).toBe('jwt-session');
    expect(localStorage.getItem('smartstock_auth_token')).toBeNull();
    expect(getStoredToken()).toBe('jwt-session');
  });

  it('clears tokens from both storages on logout', () => {
    setStoredToken('jwt-both', true);
    clearStoredToken();
    expect(getStoredToken()).toBeNull();
  });
});

describe('Report Cell Formatting', () => {
  it('formats currency, number, percent, and null values cleanly', () => {
    expect(formatReportCell(450, 'currency')).toBe('$450.00');
    expect(formatReportCell(1200, 'number')).toBe('1,200');
    expect(formatReportCell(34.5, 'percent')).toBe('34.5%');
    expect(formatReportCell(null, 'number')).toBe('—');
  });
});

describe('Navigation & AI Prompts Integrity', () => {
  it('defines unique routes for every sidebar navigation item', () => {
    const paths = NAV_ITEMS.map((item) => item.to);
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths).toContain('/dashboard');
    expect(paths).toContain('/inventory');
    expect(paths).toContain('/stock-in');
    expect(paths).toContain('/stock-out');
    expect(paths).toContain('/suppliers');
    expect(paths).toContain('/reports');
    expect(paths).toContain('/notifications');
    expect(paths).toContain('/ai-assistant');
  });

  it('includes all 8 suggested AI Assistant questions', () => {
    expect(SUGGESTED_AI_PROMPTS.length).toBe(8);
  });

  it('normalizes VITE_API_URL with or without /api/v1 and trailing slashes', () => {
    expect(resolveApiBaseUrl('')).toBe('/api/v1');
    expect(resolveApiBaseUrl('/api/v1')).toBe('/api/v1');
    expect(resolveApiBaseUrl('https://smartstock-api.onrender.com')).toBe(
      'https://smartstock-api.onrender.com/api/v1'
    );
    expect(resolveApiBaseUrl('https://smartstock-api.onrender.com/')).toBe(
      'https://smartstock-api.onrender.com/api/v1'
    );
    expect(resolveApiBaseUrl('https://smartstock-api.onrender.com/api/v1/')).toBe(
      'https://smartstock-api.onrender.com/api/v1'
    );
  });
});

