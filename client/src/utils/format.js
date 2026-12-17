export const SUPPORTED_CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'AUD', 'CAD', 'JPY'];

const normalizeCurrency = (currencyCode) => {
  if (!currencyCode || typeof currencyCode !== 'string') return 'INR';
  const upper = currencyCode.trim().toUpperCase();
  return SUPPORTED_CURRENCIES.includes(upper) ? upper : 'INR';
};

export const formatCurrency = (value = 0, currencyCode = 'INR') => {
  const safeCurrency = normalizeCurrency(currencyCode);
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: safeCurrency,
      maximumFractionDigits: 0
    }).format(Number(value) || 0);
  } catch {
    return `₹${Math.round(Number(value) || 0)}`;
  }
};

export const getCurrencySymbol = (currencyCode = 'INR') => {
  const safeCurrency = normalizeCurrency(currencyCode);
  try {
    const parts = new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: safeCurrency,
      maximumFractionDigits: 0
    }).formatToParts(0);
    return parts.find(part => part.type === 'currency')?.value || '₹';
  } catch {
    return '₹';
  }
};

export const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'

export const categories = [
  'Salary',
  'Freelance',
  'Food',
  'Rent',
  'Transport',
  'Shopping',
  'Entertainment',
  'Bills',
  'Healthcare',
  'Education',
  'Investments',
  'Other'
]

export const paymentMethods = ['cash', 'card', 'bank_transfer', 'upi', 'wallet', 'other']
