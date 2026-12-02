import { Currency } from '../types/trip';

export function toKRW(amount: number, currency: Currency, exchangeRate: number): number {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const safeRate = Number.isFinite(exchangeRate) && exchangeRate > 0 ? exchangeRate : 1400;
  return currency === 'USD' ? Math.round(safeAmount * safeRate) : Math.round(safeAmount);
}

export function formatKRW(num: number): string {
  const n = Math.round(Number(num || 0));
  if (n >= 10000) {
    const man = Math.floor(n / 10000);
    const rest = n % 10000;
    return rest === 0
      ? `${man.toLocaleString('ko-KR')}만 원`
      : `${man.toLocaleString('ko-KR')}만 ${rest.toLocaleString('ko-KR')}원`;
  }
  return `${n.toLocaleString('ko-KR')}원`;
}

export function formatKRWCompact(num: number): string {
  const n = Math.round(Number(num || 0));
  return `${n.toLocaleString('ko-KR')}원`;
}

export function formatUSD(num: number): string {
  const n = Number(num || 0);
  const hasDecimals = Math.abs(n % 1) > 0.001;
  return `$${n.toLocaleString('en-US', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

export function formatExpensePrimary(
  amount: number,
  currency: Currency,
  exchangeRate: number
): { primary: string; secondary: string | null } {
  if (currency === 'USD') {
    const krw = toKRW(amount, 'USD', exchangeRate);
    return {
      primary: formatUSD(amount),
      secondary: `약 ${formatKRWCompact(krw)}`,
    };
  }
  return {
    primary: formatKRWCompact(amount),
    secondary: null,
  };
}

export function sanitizeExternalUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function getGoogleMapsDirectionsUrl(lat: number, lng: number, title?: string): string {
  const params = new URLSearchParams({
    api: '1',
    destination: `${lat},${lng}`,
  });
  if (title) {
    params.set('query', title);
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}
