import { apiRequest } from './api';

export function fetchAdminStats() {
  return apiRequest('/admin/stats', { method: 'GET' });
}

export function fetchAdminUsers() {
  return apiRequest('/admin/users', { method: 'GET' });
}

export function fetchAdminUserDetails(userId) {
  return apiRequest(`/admin/users/${encodeURIComponent(userId)}`, {
    method: 'GET',
  });
}

export function fetchAdminBooks(query = '') {
  const params = new URLSearchParams();
  if (query && query.trim()) {
    params.set('q', query.trim());
  }
  const qs = params.toString();
  return apiRequest(qs ? `/admin/books?${qs}` : '/admin/books', {
    method: 'GET',
  });
}

export function deleteAdminBook(bookId) {
  return apiRequest(`/admin/books/${encodeURIComponent(bookId)}`, {
    method: 'DELETE',
  });
}

export function fetchAdminRequests(status = 'All') {
  const params = new URLSearchParams();
  if (status && status !== 'All') {
    params.set('status', status);
  }
  const qs = params.toString();
  return apiRequest(qs ? `/admin/requests?${qs}` : '/admin/requests', {
    method: 'GET',
  });
}
