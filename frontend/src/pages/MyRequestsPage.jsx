import React, { useCallback, useEffect, useState } from 'react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import {
  acceptExchangeRequest,
  fetchReceivedRequests,
  fetchRequestById,
  fetchSentRequests,
  rejectExchangeRequest,
} from '../services/requestService';
import { useAuth } from '../context/AuthContext';
import './MyRequestsPage.css';

function StatusBadge({ status }) {
  const normalized = (status || 'Pending').toLowerCase();
  return (
    <span className={`req-status-badge req-status-badge--${normalized}`}>
      {status}
    </span>
  );
}

function BookMiniCard({ label, book, onOpenBook }) {
  if (!book) {
    return (
      <div className="req-book-box req-book-box--missing">
        <span className="req-book-box__label">{label}</span>
        <strong>Listing no longer available</strong>
      </div>
    );
  }

  return (
    <button
      type="button"
      className="req-book-box"
      onClick={() => onOpenBook(book.id)}
    >
      <div className="req-book-box__top">
        <span className="req-book-box__label">{label}</span>
        <span className="req-book-box__code">{book.course_code}</span>
      </div>
      <strong className="req-book-box__title">{book.title}</strong>
      <span className="req-book-box__author">{book.author}</span>
      <div className="req-book-box__meta">
        <span>{book.condition}</span>
        <span>•</span>
        <span>
          {book.exchange_type === 'Sell' && book.price !== null
            ? `$${Number(book.price).toFixed(book.price % 1 === 0 ? 0 : 2)}`
            : book.exchange_type}
        </span>
      </div>
    </button>
  );
}

function MyRequestsPage({ onNavigate }) {
  const { isAuthenticated, authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState('received');
  const [received, setReceived] = useState([]);
  const [sent, setSent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState('');
  const [actionFeedback, setActionFeedback] = useState(null);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [loadingDetailId, setLoadingDetailId] = useState('');

  const loadAllRequests = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError('');
    try {
      const [receivedRes, sentRes] = await Promise.all([
        fetchReceivedRequests(),
        fetchSentRequests(),
      ]);
      setReceived(receivedRes?.requests || []);
      setSent(sentRes?.requests || []);
    } catch (err) {
      setError(err.message || 'Unable to load your exchange requests.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      loadAllRequests();
    } else if (!authLoading && !isAuthenticated) {
      setLoading(false);
    }
  }, [authLoading, isAuthenticated, loadAllRequests]);

  const handleDecision = async (requestId, decision) => {
    setActionLoadingId(requestId);
    setActionFeedback(null);
    try {
      const res =
        decision === 'accept'
          ? await acceptExchangeRequest(requestId)
          : await rejectExchangeRequest(requestId);

      setActionFeedback({
        type: 'success',
        message:
          res?.message ||
          `Request ${decision === 'accept' ? 'accepted' : 'rejected'}.`,
      });
      await loadAllRequests();
      if (selectedDetail?.id === requestId && res?.request) {
        setSelectedDetail(res.request);
      }
    } catch (err) {
      setActionFeedback({
        type: 'error',
        message: err.message || 'Unable to update request status.',
      });
    } finally {
      setActionLoadingId('');
    }
  };

  const handleViewDetails = async (requestId) => {
    if (selectedDetail?.id === requestId) {
      setSelectedDetail(null);
      return;
    }
    setLoadingDetailId(requestId);
    try {
      const res = await fetchRequestById(requestId);
      setSelectedDetail(res?.request || null);
    } catch (err) {
      setActionFeedback({
        type: 'error',
        message: err.message || 'Failed to load request details.',
      });
    } finally {
      setLoadingDetailId('');
    }
  };

  const activeItems = activeTab === 'received' ? received : sent;
  const pendingReceivedCount = received.filter(
    (item) => item.status === 'Pending'
  ).length;

  return (
    <div className="requests-page">
      <Navbar onNavigate={onNavigate} />

      <main className="requests-main">
        <section className="requests-hero">
          <div className="container requests-hero__inner">
            <div>
              <Badge tone="orange">Student Exchange Hub</Badge>
              <h1 className="requests-hero__title">My Requests</h1>
              <p className="requests-hero__subtitle">
                Manage incoming book requests from peers and track outgoing
                requests or swap offers you have sent.
              </p>
            </div>
            <div className="requests-hero__actions">
              <Button variant="navy" size="md" onClick={() => onNavigate('/books')}>
                Browse Books
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={() => onNavigate('/books/new')}
              >
                + Add Book
              </Button>
            </div>
          </div>
        </section>

        <section className="requests-content">
          <div className="container">
            {!authLoading && !isAuthenticated ? (
              <div className="requests-state-card">
                <h2>Sign in to view your requests</h2>
                <p>
                  Log in to review incoming requests for your books or check the
                  status of requests you sent.
                </p>
                <div className="requests-state-actions">
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => onNavigate('/login')}
                  >
                    Student Login
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() => onNavigate('/register')}
                  >
                    Create Free Account
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="requests-tabs" role="tablist" aria-label="Request views">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'received'}
                    className={`requests-tab ${
                      activeTab === 'received' ? 'is-active' : ''
                    }`}
                    onClick={() => setActiveTab('received')}
                  >
                    <span>Received Requests</span>
                    <span className="requests-tab__count">{received.length}</span>
                    {pendingReceivedCount > 0 && (
                      <span className="requests-tab__pending">
                        {pendingReceivedCount} pending
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'sent'}
                    className={`requests-tab ${
                      activeTab === 'sent' ? 'is-active' : ''
                    }`}
                    onClick={() => setActiveTab('sent')}
                  >
                    <span>Sent Requests</span>
                    <span className="requests-tab__count">{sent.length}</span>
                  </button>
                </div>

                {actionFeedback && (
                  <div
                    className={`requests-alert requests-alert--${actionFeedback.type}`}
                    role="alert"
                  >
                    {actionFeedback.message}
                  </div>
                )}

                {loading && (
                  <div className="requests-state-card">
                    <div className="requests-spinner" aria-hidden="true" />
                    <p>Loading your requests...</p>
                  </div>
                )}

                {!loading && error && (
                  <div className="requests-state-card requests-state-card--error" role="alert">
                    <h3>Unable to load requests</h3>
                    <p>{error}</p>
                    <Button variant="primary" size="md" onClick={loadAllRequests}>
                      Retry
                    </Button>
                  </div>
                )}

                {!loading && !error && activeItems.length === 0 && (
                  <div className="requests-state-card">
                    <h3>
                      {activeTab === 'received'
                        ? 'No incoming requests yet'
                        : 'No outgoing requests yet'}
                    </h3>
                    <p>
                      {activeTab === 'received'
                        ? 'When another student requests one of your listed books, it will appear here for you to accept or reject.'
                        : 'Browse the campus catalog and request a book or propose a book-for-book exchange.'}
                    </p>
                    <Button
                      variant="primary"
                      size="md"
                      onClick={() =>
                        onNavigate(
                          activeTab === 'received' ? '/books/new' : '/books'
                        )
                      }
                    >
                      {activeTab === 'received' ? '+ List a Book' : 'Browse Books'}
                    </Button>
                  </div>
                )}

                {!loading && !error && activeItems.length > 0 && (
                  <div className="requests-list">
                    {activeItems.map((reqItem) => {
                      const isReceived = activeTab === 'received';
                      const isExchange = reqItem.request_type === 'Exchange';
                      const isPending = reqItem.status === 'Pending';
                      const counterparty = isReceived
                        ? reqItem.requester
                        : reqItem.owner;
                      const formattedDate = reqItem.created_at
                        ? new Date(reqItem.created_at).toLocaleString(undefined, {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })
                        : '';

                      return (
                        <article key={reqItem.id} className="req-card">
                          <div className="req-card__header">
                            <div className="req-card__badges">
                              <StatusBadge status={reqItem.status} />
                              <Badge
                                tone={isExchange ? 'navy' : 'navy-soft'}
                              >
                                {isExchange
                                  ? 'Book-for-Book Exchange'
                                  : 'Simple Request'}
                              </Badge>
                            </div>
                            <span className="req-card__date">{formattedDate}</span>
                          </div>

                          <div className="req-card__party">
                            <strong>
                              {isReceived ? 'Requested by:' : 'Book Owner:'}
                            </strong>{' '}
                            <span>
                              {counterparty?.full_name || 'Student'}
                              {counterparty?.university
                                ? ` • ${counterparty.university}`
                                : ''}
                            </span>
                          </div>

                          <div
                            className={`req-card__books ${
                              isExchange ? 'req-card__books--exchange' : ''
                            }`}
                          >
                            <BookMiniCard
                              label={
                                isReceived ? 'Your Listed Book' : 'Requested Book'
                              }
                              book={reqItem.requested_book}
                              onOpenBook={(id) => onNavigate(`/books/${id}`)}
                            />

                            {isExchange && (
                              <>
                                <div className="req-swap-arrow" aria-hidden="true">
                                  ⇄
                                </div>
                                <BookMiniCard
                                  label={
                                    isReceived
                                      ? 'Offered in Exchange'
                                      : 'Your Offered Book'
                                  }
                                  book={reqItem.offered_book}
                                  onOpenBook={(id) => onNavigate(`/books/${id}`)}
                                />
                              </>
                            )}
                          </div>

                          {reqItem.message && (
                            <div className="req-card__message">
                              <span>Message:</span>
                              <p>&ldquo;{reqItem.message}&rdquo;</p>
                            </div>
                          )}

                          {selectedDetail?.id === reqItem.id && (
                            <div className="req-card__details-box">
                              <div>
                                <strong>Request ID:</strong> {selectedDetail.id}
                              </div>
                              <div>
                                <strong>Status:</strong> {selectedDetail.status}
                              </div>
                              <div>
                                <strong>Pickup Location:</strong>{' '}
                                {selectedDetail.requested_book?.campus || 'Campus'}
                              </div>
                            </div>
                          )}

                          <div className="req-card__footer">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleViewDetails(reqItem.id)}
                              disabled={loadingDetailId === reqItem.id}
                            >
                              {loadingDetailId === reqItem.id
                                ? 'Loading...'
                                : selectedDetail?.id === reqItem.id
                                  ? 'Hide Details'
                                  : 'Request Details'}
                            </Button>

                            {isReceived && isPending && (
                              <div className="req-card__decision-actions">
                                <Button
                                  variant="primary"
                                  size="sm"
                                  onClick={() =>
                                    handleDecision(reqItem.id, 'accept')
                                  }
                                  disabled={actionLoadingId === reqItem.id}
                                >
                                  {actionLoadingId === reqItem.id
                                    ? 'Updating...'
                                    : 'Accept Request'}
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="req-reject-btn"
                                  onClick={() =>
                                    handleDecision(reqItem.id, 'reject')
                                  }
                                  disabled={actionLoadingId === reqItem.id}
                                >
                                  Reject
                                </Button>
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </main>

      <Footer onNavigate={onNavigate} />
    </div>
  );
}

export default MyRequestsPage;
