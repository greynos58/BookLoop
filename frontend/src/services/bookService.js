import { apiRequest } from './api';

export function fetchBooks(filters = {}) {
  const params = new URLSearchParams();
  if (filters.q && filters.q.trim()) {
    params.set('q', filters.q.trim());
  }
  if (filters.category && filters.category !== 'All') {
    params.set('category', filters.category);
  }
  if (filters.condition && filters.condition !== 'All') {
    params.set('condition', filters.condition);
  }
  if (filters.exchangeType && filters.exchangeType !== 'All') {
    params.set('exchange_type', filters.exchangeType);
  }
  if (filters.ownerId) {
    params.set('owner_id', filters.ownerId);
  }
  if (filters.availableOnly !== undefined) {
    params.set('available_only', String(Boolean(filters.availableOnly)));
  }

  const queryString = params.toString();
  const endpoint = queryString ? `/books?${queryString}` : '/books';
  return apiRequest(endpoint, { method: 'GET' });
}

export function fetchBookById(bookId) {
  return apiRequest(`/books/${encodeURIComponent(bookId)}`, {
    method: 'GET',
  });
}

export function createBook(payload) {
  return apiRequest('/books', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateBook(bookId, payload) {
  return apiRequest(`/books/${encodeURIComponent(bookId)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteBook(bookId) {
  return apiRequest(`/books/${encodeURIComponent(bookId)}`, {
    method: 'DELETE',
  });
}
