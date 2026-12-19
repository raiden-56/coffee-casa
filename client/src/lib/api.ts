import { PREVIEW, PREVIEW_MESSAGE, SNAPSHOT, asset } from './preview';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields?: Record<string, string[] | undefined>,
  ) {
    super(message);
  }
}

type Opts = Omit<RequestInit, 'body'> & { body?: unknown; query?: Record<string, string | number | boolean | undefined | null> };

export async function api<T>(path: string, opts: Opts = {}): Promise<T> {
  const { body, query, headers, ...rest } = opts;
  if (PREVIEW) {
    const p = path.replace(/^\/api/, '');
    if ((!rest.method || rest.method === 'GET') && (SNAPSHOT as readonly string[]).includes(p)) {
      const res = await fetch(asset(`data${p}.json`));
      if (!res.ok) throw new ApiError(res.status, `Request failed (${res.status})`);
      return (await res.json()) as T;
    }
    throw new ApiError(503, PREVIEW_MESSAGE);
  }
  let url = path.startsWith('/api') ? path : `/api${path}`;
  if (query) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    const s = qs.toString();
    if (s) url += `?${s}`;
  }
  const isForm = body instanceof FormData;
  const res = await fetch(url, {
    credentials: 'include',
    ...rest,
    headers: { Accept: 'application/json', ...(body !== undefined && !isForm ? { 'Content-Type': 'application/json' } : {}), ...headers },
    body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error || `Request failed (${res.status})`, data.fields);
  return data as T;
}

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong');
