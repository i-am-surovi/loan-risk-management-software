const API_BASE_URL = "http://127.0.0.1:8000";

export async function apiFetch(endpoint, options = {}) {
  const role = sessionStorage.getItem("active_role");

  const token = role ? localStorage.getItem(`${role}_token`) : null;

  const headers = {
    ...(options.body instanceof FormData
      ? {}
      : { "Content-Type": "application/json" }),
    ...options.headers,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    const activeRole = sessionStorage.getItem("active_role");

    if (activeRole) {
      localStorage.removeItem(`${activeRole}_token`);
    }

    sessionStorage.removeItem("active_role");
  }

  return response;
}

export default apiFetch;
