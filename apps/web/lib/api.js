const apiBaseUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

export function getApiBaseUrl() {
  return apiBaseUrl;
}

export async function apiRequest(path, options = {}) {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Request failed." }));
    const requestError = new Error(error.error || "Request failed.");
    requestError.status = response.status;
    throw requestError;
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}
