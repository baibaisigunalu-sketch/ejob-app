import {
  apiDelete,
  apiGet,
  apiPatchJson,
  apiPostForm,
  apiPostJson,
  apiPutJson,
} from './client.js';

const BASE = '/api/purchases';

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function parseJson(res) {
  if (!res.ok) {
    const text = await res.text();
    let message = text || `HTTP ${res.status}`;
    try {
      const parsed = JSON.parse(text);
      if (parsed && parsed.message) {
        message = parsed.message;
      }
    } catch {
      // keep raw text
    }
    throw new ApiError(res.status, message);
  }
  return res.json();
}

export async function fetchPurchases(params = {}) {
  const qs = new URLSearchParams();
  if (params.year !== undefined) qs.set('year', String(params.year));
  if (params.month !== undefined) qs.set('month', String(params.month));
  if (params.q && params.q.trim()) qs.set('q', params.q.trim());
  const url = qs.toString() ? `${BASE}?${qs.toString()}` : BASE;
  const res = await apiGet(url);
  return parseJson(res);
}

export async function fetchPurchaseById(id) {
  const res = await apiGet(`${BASE}/${id}`);
  return parseJson(res);
}

export async function createPurchase(payload) {
  const res = await apiPostJson(BASE, payload);
  return parseJson(res);
}

export async function updatePurchase(id, payload) {
  const res = await apiPutJson(`${BASE}/${id}`, payload);
  return parseJson(res);
}

export async function togglePurchaseSold(id, sold) {
  const res = await apiPatchJson(`${BASE}/${id}/sold`, sold === undefined ? {} : { sold });
  return parseJson(res);
}

export async function adjustPurchaseQuantity(id, delta) {
  const res = await apiPatchJson(`${BASE}/${id}/quantity`, { delta });
  return parseJson(res);
}

export async function deletePurchase(id) {
  const res = await apiDelete(`${BASE}/${id}`);
  if (!res.ok) {
    const text = await res.text();
    throw new ApiError(res.status, text || `HTTP ${res.status}`);
  }
}

export async function fetchCurrentUser() {
  const res = await apiGet('/api/auth/me');
  return parseJson(res);
}

export async function loginWithJson(username, password) {
  const res = await apiPostJson('/api/auth/login', { username, password });
  return parseJson(res);
}

export async function loginWithForm(username, password) {
  const res = await apiPostForm('/api/auth/login', { username, password });
  return parseJson(res);
}

export async function logoutApi() {
  const res = await apiPostJson('/api/auth/logout', {});
  if (!res.ok) {
    const text = await res.text();
    throw new ApiError(res.status, text || `HTTP ${res.status}`);
  }
}
