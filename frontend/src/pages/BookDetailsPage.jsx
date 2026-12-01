import React, { useCallback, useEffect, useState } from 'react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import {
  getBookCoverPalette,
  getBookStatusMeta,
} from '../constants/bookOptions';
import { deleteBook, fetchBookById, fetchBooks } from '../services/bookService';
import { sendExchangeRequest } from '../services/requestService';
import { useAuth } from '../context/AuthContext';
import './BookDetailsPage.css';

function BookDetailsPage({ bookId, onNavigate }) {
  const { user, isAuthenticated, authLoading } = useAuth();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Exchange request UI state
  const [requestOpen, setRequestOpen] = useState(false);
  const [requestType, setRequestType] = useState('Simple');
  const [myBooks, setMyBooks] = useState([]);
  const [loadingMyBooks, setLoadingMyBooks] = useState(false);
  const [myBooksError, setMyBooksError] = useState('');
  const [offeredBookId, setOfferedBookId] = useState('');
  const [message, setMessage] = useState('');
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [requestFeedback, setRequestFeedback] = useState(null);

  const loadBook = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchBookById(bookId);
      setBook(data?.book || null);
    } catch (err) {
      setError(err.message || 'Unable to load book details.');
    } finally {
      setLoading(false);
    }
  }, [bookId]);

  useEffect(() => {
    loadBook();
  }, [loadBook]);

  const loadMyAvailableBooks = useCallback(async () => {
    if (!user?.id) return;
    setLoadingMyBooks(true);
    setMyBooksError('');
    try {
      const data = await fetchBooks({
        ownerId: user.id,
        availableOnly: true,
      });
      const available = (data?.books || []).filter((item) => item.id !== bookId);
      setMyBooks(available);
      setOfferedBookId((prev) =>
        available.some((item) => item.id === prev)
          ? prev
          : available[0]?.id || ''
      );
    } catch (err) {
      setMyBooksError(err.message || 'Could not load your available books.');
    } finally {
      setLoadingMyBooks(false);
    }
  }, [user?.id, bookId]);

  useEffect(() => {
    if (requestOpen && requestType === 'Exchange' && isAuthenticated) {
      loadMyAvailableBooks();
    }
  }, [requestOpen, requestType, isAuthenticated, loadMyAvailableBooks]);

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteBook(bookId);
      onNavigate('/books');
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete listing.');
      setDeleting(false);
    }
  };

  const handleOpenRequestPanel = () => {
    if (!isAuthenticated) {
      onNavigate('/login');
      return;
    }
    setRequestFeedback(null);
    setRequestOpen((prev) => !prev);
  };

  const handleSendRequest = async (event) => {
    event.preventDefault();
    setRequestFeedback(null);

    if (requestType === 'Exchange' && !offeredBookId) {
      setRequestFeedback({
        type: 'error',
        message: 'Please select one of your available books to offer in exchange.',
      });
      return;
    }

    setSubmittingRequest(true);
    try {
      const res = await sendExchangeRequest({
        requestedBookId: book.id,
        requestType,
        offeredBookId: requestType === 'Exchange' ? offeredBookId : null,
        message: message.trim(),
      });
      setRequestFeedback({
        type: 'success',
        message:
          res?.message ||
          'Request sent! You can track its status in My Requests.',
      });
      setMessage('');
    } catch (err) {
      setRequestFeedback({
        type: 'error',
        message: err.message || 'Unable to send request.',
      });
    } finally {
      setSubmittingRequest(false);
    }
  };

  const isOwner = Boolean(isAuthenticated && user?.id && book?.owner_id === user.id);
  const statusMeta = getBookStatusMeta(book?.status);
  const isAvailable = statusMeta.isAvailable;
  const palette = getBookCoverPalette(book);

  const formattedDate = book?.created_at
    ? new Date(book.created_at).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : '';

  return (
    <div className="details-page">
      <Navbar onNavigate={onNavigate} />

      <main className="details-main">
        <div className="container">
          <button
            type="button"
            className="details-back"
            onClick={() => onNavigate('/books')}
          >
            ← Back to Browse Books
          </button>

          {loading && (
            <div className="details-state-card">
              <div className="details-spinner" aria-hidden="true" />
              <p>Loading book details...</p>
            </div>
          )}

          {!loading && error && (
            <div className="details-state-card details-state-card--error" role="alert">
              <h2>Book listing unavailable</h2>
              <p>{error}</p>
              <div className="details-state-actions">
                <Button variant="outline" size="md" onClick={loadBook}>
                  Try Again
                </Button>
                <Button variant="primary" size="md" onClick={() => onNavigate('/books')}>
                  Browse All Books
                </Button>
              </div>
            </div>
          )}

          {!loading && !error && book && (
            <div className="details-layout">
              <div className="details-cover-panel">
                <div
                  className="details-cover"
                  style={{ backgroundColor: palette.bg, color: palette.text }}
                >
                  <div
                    className="details-cover__spine"
                    style={{ backgroundColor: palette.stripe }}
                  />
                  <div className="details-cover__top">
                    <span className="details-cover__course">{book.course_code}</span>
                    <Badge tone="solid-orange">{book.exchange_type}</Badge>
                  </div>

                  <div className="details-cover__body">
                    <span className="details-cover__category">{book.category}</span>
                    <h2 className="details-cover__title">{book.title}</h2>
                    <p className="details-cover__author">{book.author}</p>
                  </div>

                  <div className="details-cover__footer">
                    <span>Condition: {book.condition}</span>
                    {book.isbn && <span>ISBN: {book.isbn}</span>}
                  </div>
                </div>
              </div>

              <div className="details-info-panel">
                <div className="details-badges">
                  <Badge tone="navy">{book.course_code}</Badge>
                  <Badge tone="orange">{book.exchange_type}</Badge>
                  <Badge tone="navy-soft">{book.condition}</Badge>
                  <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                  {isOwner && <Badge tone="cream">Listed by You</Badge>}
                </div>

                <h1 className="details-title">{book.title}</h1>
                <p className="details-author">by {book.author}</p>

                <div className="details-price-banner">
                  {book.exchange_type === 'Sell' && book.price !== null ? (
                    <>
                      <span className="details-price-label">Student Asking Price</span>
                      <span className="details-price-value">
                        ${Number(book.price).toFixed(book.price % 1 === 0 ? 0 : 2)}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="details-price-label">Exchange Mode</span>
                      <span className="details-price-value details-price-value--orange">
                        {book.exchange_type === 'Free'
                          ? 'Free Campus Pickup'
                          : 'Open for Book Swap'}
                      </span>
                    </>
                  )}
                </div>

                <div className="details-section">
                  <h3>About This Textbook</h3>
                  <p className="details-description">{book.description}</p>
                </div>

                <div className="details-meta-grid">
                  <div className="details-meta-item">
                    <span>Subject / Category</span>
                    <strong>{book.category}</strong>
                  </div>
                  <div className="details-meta-item">
                    <span>Course Code</span>
                    <strong>{book.course_code}</strong>
                  </div>
                  <div className="details-meta-item">
                    <span>Campus Location</span>
                    <strong>{book.campus}</strong>
                  </div>
                  <div className="details-meta-item">
                    <span>ISBN</span>
                    <strong>{book.isbn || 'Not provided'}</strong>
                  </div>
                  <div className="details-meta-item">
                    <span>Listed By</span>
                    <strong>
                      {book.owner?.full_name || 'Student'}
                      {book.owner?.university ? ` (${book.owner.university})` : ''}
                    </strong>
                  </div>
                  <div className="details-meta-item">
                    <span>Posted On</span>
                    <strong>{formattedDate || 'Recently'}</strong>
                  </div>
                </div>

                {deleteError && (
                  <div className="details-error-banner" role="alert">
                    {deleteError}
                  </div>
                )}

                {authLoading ? (
                  <div className="details-campus-note">
                    Checking session status...
                  </div>
                ) : isOwner ? (
                  <div className="details-owner-box">
                    <div className="details-owner-box__text">
                      <strong>Manage Your Listing</strong>
                      <span>
                        {isAvailable
                          ? 'Only you can edit or delete this textbook listing.'
                          : 'This book has already been marked as Exchanged.'}
                      </span>
                    </div>

                    {!confirmDelete ? (
                      <div className="details-owner-actions">
                        <Button
                          variant="navy"
                          size="md"
                          onClick={() => onNavigate(`/books/${book.id}/edit`)}
                        >
                          Edit Book
                        </Button>
                        <Button
                          variant="outline"
                          size="md"
                          className="details-delete-btn"
                          onClick={() => setConfirmDelete(true)}
                        >
                          Delete Book
                        </Button>
                      </div>
                    ) : (
                      <div className="details-confirm-delete">
                        <span>Delete this listing permanently?</span>
                        <div className="details-owner-actions">
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={handleDelete}
                            disabled={deleting}
                          >
                            {deleting ? 'Deleting...' : 'Confirm Delete'}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setConfirmDelete(false)}
                            disabled={deleting}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="details-request-section">
                    {!isAvailable ? (
                      <div className="details-unavailable-banner">
                        <strong>Listing Unavailable:</strong> This book has already
                        been exchanged and is no longer accepting requests.
                      </div>
                    ) : (
                      <>
                        <div className="details-request-cta">
                          <div>
                            <strong>Interested in this textbook?</strong>
                            <span>
                              {isAuthenticated
                                ? 'Send a simple request or offer one of your available books in exchange.'
                                : 'Sign in to request this book or propose a book-for-book swap.'}
                            </span>
                          </div>
                          <Button
                            variant="primary"
                            size="lg"
                            onClick={handleOpenRequestPanel}
                          >
                            {isAuthenticated
                              ? requestOpen
                                ? 'Close Request Form'
                                : 'Request This Book'
                              : 'Sign in to Request This Book'}
                          </Button>
                        </div>

                        {requestOpen && isAuthenticated && (
                          <form
                            className="request-panel"
                            onSubmit={handleSendRequest}
                          >
                            <h3 className="request-panel__title">
                              Choose Request Type
                            </h3>

                            <div className="request-type-grid" role="radiogroup" aria-label="Request type">
                              <button
                                type="button"
                                role="radio"
                                aria-checked={requestType === 'Simple'}
                                className={`request-type-card ${
                                  requestType === 'Simple' ? 'is-selected' : ''
                                }`}
                                onClick={() => {
                                  setRequestType('Simple');
                                  setRequestFeedback(null);
                                }}
                              >
                                <span className="request-type-card__title">
                                  Simple Book Request
                                </span>
                                <span className="request-type-card__desc">
                                  Request this book directly without offering one
                                  in return.
                                </span>
                              </button>

                              <button
                                type="button"
                                role="radio"
                                aria-checked={requestType === 'Exchange'}
                                className={`request-type-card ${
                                  requestType === 'Exchange' ? 'is-selected' : ''
                                }`}
                                onClick={() => {
                                  setRequestType('Exchange');
                                  setRequestFeedback(null);
                                }}
                              >
                                <span className="request-type-card__title">
                                  Offer a Book in Exchange
                                </span>
                                <span className="request-type-card__desc">
                                  Propose a book-for-book swap using one of your
                                  available listings.
                                </span>
                              </button>
                            </div>

                            {requestType === 'Exchange' && (
                              <div className="request-offer-box">
                                <div className="request-offer-box__header">
                                  <label htmlFor="offered-book-select">
                                    Select Your Book to Offer *
                                  </label>
                                  <button
                                    type="button"
                                    className="request-offer-box__add-link"
                                    onClick={() => onNavigate('/books/new')}
                                  >
                                    + List another book
                                  </button>
                                </div>

                                {loadingMyBooks && (
                                  <p className="request-offer-box__status">
                                    Loading your available books...
                                  </p>
                                )}

                                {!loadingMyBooks && myBooksError && (
                                  <div className="request-offer-box__error">
                                    <span>{myBooksError}</span>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={loadMyAvailableBooks}
                                    >
                                      Retry
                                    </Button>
                                  </div>
                                )}

                                {!loadingMyBooks &&
                                  !myBooksError &&
                                  myBooks.length === 0 && (
                                    <div className="request-offer-box__empty">
                                      <p>
                                        You do not have any available book
                                        listings to offer right now.
                                      </p>
                                      <Button
                                        type="button"
                                        variant="navy"
                                        size="sm"
                                        onClick={() => onNavigate('/books/new')}
                                      >
                                        + Add a Book First
                                      </Button>
                                    </div>
                                  )}

                                {!loadingMyBooks &&
                                  !myBooksError &&
                                  myBooks.length > 0 && (
                                    <select
                                      id="offered-book-select"
                                      className="request-offer-select"
                                      value={offeredBookId}
                                      onChange={(e) =>
                                        setOfferedBookId(e.target.value)
                                      }
                                    >
                                      {myBooks.map((myBook) => (
                                        <option key={myBook.id} value={myBook.id}>
                                          {myBook.title} ({myBook.course_code} •{' '}
                                          {myBook.condition})
                                        </option>
                                      ))}
                                    </select>
                                  )}
                              </div>
                            )}

                            <div className="request-message-box">
                              <label htmlFor="request-message">
                                Message to {book.owner?.full_name || 'Owner'} (Optional)
                              </label>
                              <textarea
                                id="request-message"
                                rows="3"
                                maxLength={500}
                                placeholder="Share when you can meet on campus or why you're interested..."
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                              />
                              <span className="request-message-box__count">
                                {message.length}/500
                              </span>
                            </div>

                            {requestFeedback && (
                              <div
                                className={`request-feedback request-feedback--${requestFeedback.type}`}
                                role="alert"
                              >
                                <span>{requestFeedback.message}</span>
                                {requestFeedback.type === 'success' && (
                                  <button
                                    type="button"
                                    className="request-feedback__link"
                                    onClick={() => onNavigate('/requests')}
                                  >
                                    Go to My Requests →
                                  </button>
                                )}
                              </div>
                            )}

                            <div className="request-panel__actions">
                              <Button
                                type="button"
                                variant="outline"
                                size="md"
                                onClick={() => setRequestOpen(false)}
                              >
                                Cancel
                              </Button>
                              <Button
                                type="submit"
                                variant="primary"
                                size="md"
                                disabled={
                                  submittingRequest ||
                                  (requestType === 'Exchange' &&
                                    myBooks.length === 0)
                                }
                              >
                                {submittingRequest
                                  ? 'Sending Request...'
                                  : requestType === 'Exchange'
                                    ? 'Send Exchange Offer'
                                    : 'Send Simple Request'}
                              </Button>
                            </div>
                          </form>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer onNavigate={onNavigate} />
    </div>
  );
}

export default BookDetailsPage;
