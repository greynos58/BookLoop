import { apiRequest } from './api';

export function registerAccount({ fullName, email, university, password }) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      full_name: fullName,
      email,
      university,
      password,
    }),
  });
}

export function loginAccount({ email, password }) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email,
      password,
    }),
  });
}

export function fetchCurrentUser() {
  return apiRequest('/auth/me', {
    method: 'GET',
  });
}

export function logoutAccount() {
  return apiRequest('/auth/logout', {
    method: 'POST',
  });
}
