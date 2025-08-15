import axios from 'axios';
export type JsonRecord = Record<string, unknown>;

export interface RequestOptions extends RequestInit {
  asJson?: boolean;
}

async function request(url: string, init?: RequestOptions): Promise<any> {
  const { asJson = true, headers, ...rest } = init || {};
  const authHeader = (axios.defaults.headers?.common?.Authorization as string) || '';
  const response = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(authHeader ? { Authorization: authHeader } : {}),
      ...(headers || {}),
    },
    ...rest,
  });

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');

  if (!response.ok) {
    let body: any = null;
    try {
      body = isJson ? await response.json() : await response.text();
    } catch (_) {
      // ignore parse errors
    }
    const message = (body && (body.error || body.message)) || `HTTP ${response.status}`;
    const error: any = new Error(message);
    error.status = response.status;
    error.body = body;
    throw error;
  }

  if (!asJson) {
    return response;
  }

  return isJson ? response.json() : response.text();
}

export default request;




