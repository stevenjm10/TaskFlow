// Small fetch wrapper used by TanStack Query. It turns network and HTTP errors
// into readable messages for the interface.
export class ApiClientError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      credentials: 'same-origin',
    });
  } catch {
    throw new ApiClientError('Network error: the server could not be reached. Check your connection.', 0);
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined' && !path.startsWith('/api/auth/login')) {
      // This helper is not a component, so useRouter() is not available here. A full page
      // load is intended: it also drops the in-memory state of the expired session
      // (TanStack Query cache, notifications).
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = '/login?expired=1';
    }
    const message = data?.error?.message || `Request failed (${response.status})`;
    throw new ApiClientError(message, response.status, data?.error?.details);
  }
  return data;
}
