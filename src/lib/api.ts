// Custom API fetching helper with automatically injected authorization headers from localStorage to secure API actions
const TOKEN_KEY = "saas_user_token";

export function getStoredToken(): string {
  // Safe default to immediately show the demo user if no token is created
  let token = localStorage.getItem(TOKEN_KEY);
  if (!token) {
    token = "demo-user-1";
    localStorage.setItem(TOKEN_KEY, token);
  }
  return token;
}

export function setStoredToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearStoredToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function request(url: string, options: RequestInit = {}) {
  const token = getStoredToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { "Authorization": `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || `Yêu cầu thất bại với mã trạng thái ${response.status}`);
  }

  return response.json();
}

export const api = {
  get: (url: string) => request(url, { method: "GET" }),
  post: (url: string, body?: any) => request(url, { method: "POST", body: JSON.stringify(body) }),
  put: (url: string, body?: any) => request(url, { method: "PUT", body: JSON.stringify(body) }),
  delete: (url: string) => request(url, { method: "DELETE" }),
};
