/**
 * Formats a number or string into Indian Rupee currency string, e.g. ₹42,50,000
 */
export const formatCurrency = (amount: number | string | null | undefined): string => {
  if (amount === null || amount === undefined || isNaN(Number(amount))) {
    return '₹0';
  }
  const numericVal = typeof amount === 'string' ? parseFloat(amount) : amount;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(numericVal);
};

/**
 * Formats a percentage number or string to display cleanly e.g. 82.4%
 */
export const formatPercentage = (val: number | string | null | undefined): string => {
  if (val === null || val === undefined || isNaN(Number(val))) {
    return '0%';
  }
  const num = typeof val === 'string' ? parseFloat(val) : val;
  return `${Math.round(num * 10) / 10}%`;
};

/**
 * Formats an ISO date string or Date object to dd-MM-yyyy format
 */
export const formatDate = (val: string | Date | null | undefined): string => {
  if (!val) return '-';
  try {
    const d = typeof val === 'string' ? new Date(val) : val;
    if (isNaN(d.getTime())) return String(val);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  } catch {
    return String(val);
  }
};
