/**
 * CSRF 対応 HTTP クライアント
 *
 * Spring Security の csrf.spa() が発行する XSRF-TOKEN Cookie を読み取り、
 * POST / PUT / PATCH / DELETE リクエスト送信時に X-XSRF-TOKEN ヘッダーを付与します。
 * クライアントサイドから POST リクエストを送る際は、標準 fetch を直接呼ばず
 * apiPostForm（フォーム形式）または apiPostJson（JSON 形式）を使用してください。
 */

const XSRF_COOKIE_NAME = 'XSRF-TOKEN';
const XSRF_HEADER_NAME = 'X-XSRF-TOKEN';

/**
 * document.cookie から指定名の Cookie 値を取得します。
 * @param {string} name
 * @returns {string | null}
 */
export function getCookie(name) {
  if (typeof document === 'undefined' || !document.cookie) {
    return null;
  }
  const cookies = document.cookie.split(';');
  for (const raw of cookies) {
    const trimmed = raw.trim();
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex);
    if (key === name) {
      return decodeURIComponent(trimmed.slice(eqIndex + 1));
    }
  }
  return null;
}

export class NetworkError extends Error {
  constructor(message = 'サーバーと通信できませんでした。ネットワーク接続またはバックエンドの起動状態を確認してください。') {
    super(message);
    this.name = 'NetworkError';
    this.status = 0;
  }
}

/**
 * XSRF-TOKEN Cookie を取得します。未発行の場合は /api/csrf へ GET して取得します。
 * @returns {Promise<string | null>}
 */
async function ensureCsrfToken() {
  let token = getCookie(XSRF_COOKIE_NAME);
  if (token) {
    return token;
  }
  try {
    await fetch('/api/csrf', {
      method: 'GET',
      credentials: 'same-origin',
    });
  } catch {
    throw new NetworkError();
  }
  token = getCookie(XSRF_COOKIE_NAME);
  return token;
}

/**
 * 共通リクエスト実行ヘルパー
 * @param {string} url
 * @param {RequestInit} options
 * @returns {Promise<Response>}
 */
async function requestWithCsrf(url, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = new Headers(options.headers || {});

  if (!['GET', 'HEAD', 'OPTIONS', 'TRACE'].includes(method)) {
    const token = await ensureCsrfToken();
    if (token) {
      headers.set(XSRF_HEADER_NAME, token);
    }
  }

  try {
    return await fetch(url, {
      ...options,
      method,
      headers,
      credentials: options.credentials || 'same-origin',
    });
  } catch {
    throw new NetworkError();
  }
}

/**
 * GET リクエストを送信します。
 * @param {string} url
 * @param {RequestInit} [options]
 * @returns {Promise<Response>}
 */
export async function apiGet(url, options = {}) {
  return requestWithCsrf(url, { ...options, method: 'GET' });
}

/**
 * フォーム形式で POST リクエストを送信します（X-XSRF-TOKEN ヘッダー自動付与）。
 * @param {string} url
 * @param {FormData | URLSearchParams | Record<string, string | number | boolean | null | undefined>} formData
 * @param {RequestInit} [options]
 * @returns {Promise<Response>}
 */
export async function apiPostForm(url, formData, options = {}) {
  const headers = new Headers(options.headers || {});
  let body;

  if (formData instanceof FormData) {
    body = formData;
  } else if (formData instanceof URLSearchParams) {
    headers.set('Content-Type', 'application/x-www-form-urlencoded;charset=UTF-8');
    body = formData.toString();
  } else {
    const params = new URLSearchParams();
    if (formData && typeof formData === 'object') {
      for (const [key, value] of Object.entries(formData)) {
        if (value !== undefined && value !== null) {
          params.append(key, String(value));
        }
      }
    }
    headers.set('Content-Type', 'application/x-www-form-urlencoded;charset=UTF-8');
    body = params.toString();
  }

  return requestWithCsrf(url, {
    ...options,
    method: 'POST',
    headers,
    body,
  });
}

/**
 * JSON 形式で POST リクエストを送信します（X-XSRF-TOKEN ヘッダー自動付与）。
 * @param {string} url
 * @param {unknown} payload
 * @param {RequestInit} [options]
 * @returns {Promise<Response>}
 */
export async function apiPostJson(url, payload, options = {}) {
  const headers = new Headers(options.headers || {});
  headers.set('Content-Type', 'application/json');
  return requestWithCsrf(url, {
    ...options,
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
}

/**
 * JSON 形式で PUT リクエストを送信します（X-XSRF-TOKEN ヘッダー自動付与）。
 * @param {string} url
 * @param {unknown} payload
 * @param {RequestInit} [options]
 * @returns {Promise<Response>}
 */
export async function apiPutJson(url, payload, options = {}) {
  const headers = new Headers(options.headers || {});
  headers.set('Content-Type', 'application/json');
  return requestWithCsrf(url, {
    ...options,
    method: 'PUT',
    headers,
    body: JSON.stringify(payload),
  });
}

/**
 * JSON 形式で PATCH リクエストを送信します（X-XSRF-TOKEN ヘッダー自動付与）。
 * @param {string} url
 * @param {unknown} payload
 * @param {RequestInit} [options]
 * @returns {Promise<Response>}
 */
export async function apiPatchJson(url, payload, options = {}) {
  const headers = new Headers(options.headers || {});
  headers.set('Content-Type', 'application/json');
  return requestWithCsrf(url, {
    ...options,
    method: 'PATCH',
    headers,
    body: JSON.stringify(payload),
  });
}

/**
 * DELETE リクエストを送信します（X-XSRF-TOKEN ヘッダー自動付与）。
 * @param {string} url
 * @param {RequestInit} [options]
 * @returns {Promise<Response>}
 */
export async function apiDelete(url, options = {}) {
  return requestWithCsrf(url, {
    ...options,
    method: 'DELETE',
  });
}
