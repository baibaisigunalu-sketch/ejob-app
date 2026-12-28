import {
  NetworkError,
  apiDelete,
  apiGet,
  apiPatchJson,
  apiPostForm,
  apiPostJson,
  apiPutJson,
} from './client.js';

const BASE = '/api/purchases';

export class ApiError extends Error {
  constructor(status, message, fieldErrors = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

const FIELD_LABELS = {
  purchaseDate: '日付',
  supplier: '仕入先',
  brand: 'ブランド',
  itemName: '商品名',
  quantity: '個数',
  purchasePriceJpy: '仕入価格',
  expectedSalePriceUsd: '販売予定価格(ドル)',
  asin: 'ASIN',
  sku: 'SKU',
  productUrlUs: '商品ページ（アメリカ）',
  productUrlJp: '商品ページ（日本）',
  kitamuraOther: 'キタムラ他',
  memo: 'メモ',
  username: 'ユーザー名',
  password: 'パスワード',
};

function defaultStatusMessage(status) {
  switch (status) {
    case 400:
      return '入力内容に不備があります。各項目を確認してください。';
    case 401:
      return 'ログインが必要です。再度ログインしてください。';
    case 403:
      return 'リクエストが拒否されました（CSRFトークン切れまたは権限エラー）。画面を再読み込みしてお試しください。';
    case 404:
      return '対象のデータが見つかりませんでした。';
    case 409:
      return 'データが競合しています（SKUの重複や制約違反を確認してください）。';
    case 502:
    case 503:
    case 504:
      return 'バックエンドサーバーに接続できませんでした。サーバーが起動しているか確認してください。';
    default:
      return status >= 500
        ? `サーバー内部でエラーが発生しました（HTTP ${status}）。`
        : `通信エラーが発生しました（HTTP ${status}）。`;
  }
}

function parseFieldErrors(message, status) {
  const fieldErrors = {};
  if (typeof message === 'string') {
    const parts = message.split(/,\s*/);
    for (const part of parts) {
      const match = part.match(/^([a-zA-Z0-9_]+):\s*(.+)$/);
      if (match && FIELD_LABELS[match[1]]) {
        fieldErrors[match[1]] = match[2].trim();
      }
    }
    if (status === 409 && message.includes('SKU')) {
      fieldErrors.sku = 'このSKUはすでに登録されています。別のSKUを入力してください。';
    }
  }
  return fieldErrors;
}

function formatServerMessage(rawMessage, fieldErrors) {
  const entries = Object.entries(fieldErrors);
  if (entries.length === 0) {
    return rawMessage;
  }
  return entries
    .map(([field, msg]) => `${FIELD_LABELS[field] || field}: ${msg}`)
    .join(' / ');
}

async function buildApiError(res) {
  let rawText = '';
  try {
    rawText = await res.text();
  } catch {
    // ignore read failure
  }

  let message = '';
  if (rawText) {
    try {
      const parsed = JSON.parse(rawText);
      if (parsed && typeof parsed.message === 'string' && parsed.message.trim()) {
        message = parsed.message.trim();
      } else if (parsed && typeof parsed.error === 'string' && parsed.error.trim()) {
        message = parsed.error.trim();
      }
    } catch {
      // HTML error pages (e.g. proxy 502) should fall back to friendly status text
      const trimmed = rawText.trim();
      if (trimmed && !trimmed.startsWith('<')) {
        message = trimmed;
      }
    }
  }

  const resolvedMessage = message || defaultStatusMessage(res.status);
  const fieldErrors = parseFieldErrors(resolvedMessage, res.status);
  const displayMessage =
    res.status === 400 && Object.keys(fieldErrors).length > 0
      ? `入力内容に不備があります（${formatServerMessage(resolvedMessage, fieldErrors)}）`
      : resolvedMessage;

  return new ApiError(res.status, displayMessage, fieldErrors);
}

async function parseJson(res) {
  if (!res.ok) {
    throw await buildApiError(res);
  }
  try {
    return await res.json();
  } catch {
    throw new ApiError(res.status, 'サーバーからの応答形式が不正です。');
  }
}

async function ensureOk(res) {
  if (!res.ok) {
    throw await buildApiError(res);
  }
}

export function getErrorMessage(err, fallback = '通信処理に失敗しました。') {
  if (err instanceof ApiError || err instanceof NetworkError) {
    return err.message;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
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
  await ensureOk(res);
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
  await ensureOk(res);
}
