// API utility for consistent API calls with configurable base URL
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export const apiFetch = async (endpoint, options = {}) => {
  const url = endpoint.startsWith('http') ? endpoint : `${API_URL}${endpoint}`;
  return fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
};

export const getApiUrl = () => API_URL;
