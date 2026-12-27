import type { Purchase, PurchasePayload } from './types';

const BASE = '/api/purchases';

async function parseJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function fetchPurchases(params: {
  year?: number;
  month?: number;
  q?: string;
}): Promise<Purchase[]> {
  const qs = new URLSearchParams();
  if (params.year !== undefined) qs.set('year', String(params.year));
  if (params.month !== undefined) qs.set('month', String(params.month));
  if (params.q && params.q.trim()) qs.set('q', params.q.trim());
  const url = qs.toString() ? `${BASE}?${qs.toString()}` : BASE;
  const res = await fetch(url);
  return parseJson<Purchase[]>(res);
}

export async function createPurchase(payload: PurchasePayload): Promise<Purchase> {
  const res = await fetch(BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJson<Purchase>(res);
}

export async function updatePurchase(id: number, payload: PurchasePayload): Promise<Purchase> {
  const res = await fetch(`${BASE}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJson<Purchase>(res);
}

export async function togglePurchaseSold(id: number, sold?: boolean): Promise<Purchase> {
  const res = await fetch(`${BASE}/${id}/sold`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sold === undefined ? {} : { sold }),
  });
  return parseJson<Purchase>(res);
}

export async function adjustPurchaseQuantity(id: number, delta: number): Promise<Purchase> {
  const res = await fetch(`${BASE}/${id}/quantity`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ delta }),
  });
  return parseJson<Purchase>(res);
}

export async function deletePurchase(id: number): Promise<void> {
  const res = await fetch(`${BASE}/${id}`, { method: 'DELETE' });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
}
