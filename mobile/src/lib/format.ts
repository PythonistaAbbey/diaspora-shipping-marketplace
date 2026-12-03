export function money(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat('en', { style: 'currency', currency }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString('en', { day: 'numeric', month: 'short' });
}

export function dateTime(iso: string) {
  return new Date(iso).toLocaleString('en', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

export const shortId = (id: string) => id.replace(/^ord[-_]?/, '').slice(0, 8).toUpperCase();
