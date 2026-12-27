export function getCookie(name: string): string | null;

export function apiGet(url: string, options?: RequestInit): Promise<Response>;

export function apiPostForm(
  url: string,
  formData:
    | FormData
    | URLSearchParams
    | Record<string, string | number | boolean | null | undefined>,
  options?: RequestInit,
): Promise<Response>;

export function apiPostJson(
  url: string,
  payload: unknown,
  options?: RequestInit,
): Promise<Response>;

export function apiPutJson(
  url: string,
  payload: unknown,
  options?: RequestInit,
): Promise<Response>;

export function apiPatchJson(
  url: string,
  payload: unknown,
  options?: RequestInit,
): Promise<Response>;

export function apiDelete(url: string, options?: RequestInit): Promise<Response>;
