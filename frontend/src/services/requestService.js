import { apiRequest } from './api';

export function sendExchangeRequest({
  requestedBookId,
  requestType,
  offeredBookId = null,
  message = '',
}) {
  const payload = {
    requested_book_id: requestedBookId,
    request_type: requestType,
    message,
  };

  if (requestType === 'Exchange' && offeredBookId) {
    payload.offered_book_id = offeredBookId;
  }

  return apiRequest('/requests', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchSentRequests() {
  return apiRequest('/requests/sent', { method: 'GET' });
}

export function fetchReceivedRequests() {
  return apiRequest('/requests/received', { method: 'GET' });
}

export function fetchRequestById(requestId) {
  return apiRequest(`/requests/${encodeURIComponent(requestId)}`, {
    method: 'GET',
  });
}

export function acceptExchangeRequest(requestId) {
  return apiRequest(`/requests/${encodeURIComponent(requestId)}/accept`, {
    method: 'PUT',
  });
}

export function rejectExchangeRequest(requestId) {
  return apiRequest(`/requests/${encodeURIComponent(requestId)}/reject`, {
    method: 'PUT',
  });
}
