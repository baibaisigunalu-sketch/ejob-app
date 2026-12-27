import {
  apiDelete,
  apiGet,
  apiPatchJson,
  apiPostForm,
  apiPostJson,
  apiPutJson,
} from './client';
import type { AuthUser, Purchase, PurchasePayload } from './types';

const BASE = '/api/purchases';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function parseJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text();
    let message = text || `HTTP ${res.status}`;
    try {
      const parsed = JSON.parse(text) as { message?: string };
      if (parsed.message) {
        message = parsed.message;
      }
    } catch {
      // keep raw text
    }
    throw new ApiError(res.status, message);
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
  const res = await apiGet(url);
  return parseJson<Purchase[]>(res);
}

export async function fetchPurchaseById(id: number): Promise<Purchase> {
  const res = await apiGet(`${BASE}/${id}`);
  return parseJson<Purchase>(res);
}

export async function createPurchase(payload: PurchasePayload): Promise<Purchase> {
  const res = await apiPostJson(BASE, payload);
  return parseJson<Purchase>(res);
}

export async function updatePurchase(id: number, payload: PurchasePayload): Promise<Purchase> {
  const res = await apiPutJson(`${BASE}/${id}`, payload);
  return parseJson<Purchase>(res);
}

export async function togglePurchaseSold(id: number, sold?: boolean): Promise<Purchase> {
  const res = await apiPatchJson(`${BASE}/${id}/sold`, sold === undefined ? {} : { sold });
  return parseJson<Purchase>(res);
}

export async function adjustPurchaseQuantity(id: number, delta: number): Promise<Purchase> {
  const res = await apiPatchJson(`${BASE}/${id}/quantity`, { delta });
  return parseJson<Purchase>(res);
}

export async function deletePurchase(id: number): Promise<void> {
  const res = await apiDelete(`${BASE}/${id}`);
  if (!res.ok) {
    const text = await res.text();
    throw new ApiError(res.status, text || `HTTP ${res.status}`);
  }
}

export async function fetchCurrentUser(): Promise<AuthUser> {
  const res = await apiGet('/api/auth/me');
  return parseJson<AuthUser>(res);
}

export async function loginWithJson(username: string, password: string): Promise<AuthUser> {
  const res = await apiPostJson('/api/auth/login', { username, password });
  return parseJson<AuthUser>(res);
}

export async function loginWithForm(username: string, password: string): Promise<AuthUser> {
  const res = await apiPostForm('/api/auth/login', { username, password });
  return parseJson<AuthUser>(res);
}

export async function logoutApi(): Promise<void> {
  const res = await apiPostJson('/api/auth/logout', {});
  if (!res.ok) {
    const text = await res.text();
    throw new ApiError(res.status, text || `HTTP ${res.status}`);
  }
}
