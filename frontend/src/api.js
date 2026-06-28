// API utility for consistent API calls with Firebase Functions
const API_URL = import.meta.env.VITE_API_URL || window.location.origin;

export const apiFetch = async (endpoint, options = {}) => {
  // Firebase Functions URL format
  const url = endpoint.startsWith('http') 
    ? endpoint 
    : `${API_URL}${endpoint}`;
  
  return fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
};

export const getApiUrl = () => API_URL;
