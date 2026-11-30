import React, { useCallback, useEffect, useState } from 'react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import {
  deleteAdminBook,
  fetchAdminBooks,
  fetchAdminRequests,
  fetchAdminStats,
  fetchAdminUserDetails,
  fetchAdminUsers,
} from '../services/adminService';
import { useAuth } from '../context/AuthContext';
import './AdminDashboardPage.css';

const REQUEST_FILTERS = ['All', 'Pending', 'Accepted', 'Rejected'];

function formatDate(isoString, withTime = false) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (withTime) {
    return date.toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function AdminDashboardPage({ onNavigate }) {
  const { user, isAuthenticated, authLoading } = useAuth();
  const isAdmin = Boolean(isAuthenticated && user?.role === 'admin');

  const [activeTab, setActiveTab] = useState('users');
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState('');

  const [usersList, setUsersList] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [userDetailLoading, setUserDetailLoading] = useState(false);
  const [userDetailError, setUserDetailError] = useState('');

  const [booksList, setBooksList] = useState([]);
  const [booksLoading, setBooksLoading] = useState(true);
  const [booksError, setBooksError] = useState('');
  const [bookSearch, setBookSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState('');
  const [deletingBookId, setDeletingBookId] = useState('');
  const [bookActionFeedback, setBookActionFeedback] = useState(null);

  const [requestsList, setRequestsList] = useState([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [requestsError, setRequestsError] = useState('');
  const [requestStatusFilter, setRequestStatusFilter] = useState('All');

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    setStatsError('');
    try {
      const res = await fetchAdminStats();
      setStats(res?.stats || null);
    } catch (err) {
      setStatsError(err.message || 'Unable to load dashboard statistics.');
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    setUsersError('');
    try {
      const res = await fetchAdminUsers();
      setUsersList(res?.users || []);
    } catch (err) {
      setUsersError(err.message || 'Unable to load registered users.');
    } finally {
      setUsersLoading(false);
    }
  }, []);

  const loadBooks = useCallback(async (searchTerm = '') => {
    setBooksLoading(true);
    setBooksError('');
    try {
      const res = await fetchAdminBooks(searchTerm);
      setBooksList(res?.books || []);
    } catch (err) {
      setBooksError(err.message || 'Unable to load book listings.');
    } finally {
      setBooksLoading(false);
    }
  }, []);

  const loadRequests = useCallback(async (statusFilter = 'All') => {
    setRequestsLoading(true);
    setRequestsError('');
    try {
      const res = await fetchAdminRequests(statusFilter);
      setRequestsList(res?.requests || []);
    } catch (err) {
      setRequestsError(err.message || 'Unable to load exchange requests.');
    } finally {
      setRequestsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && isAdmin) {
      loadStats();
      loadUsers();
      loadBooks('');
    }
  }, [authLoading, isAdmin, loadStats, loadUsers, loadBooks]);

  useEffect(() => {
    if (!authLoading && isAdmin) {
      loadRequests(requestStatusFilter);
    }
  }, [authLoading, isAdmin, requestStatusFilter, loadRequests]);

  const handleViewUserDetails = async (targetUserId) => {
    if (selectedUser?.id === targetUserId) {
      setSelectedUser(null);
      return;
    }
    setUserDetailLoading(true);
    setUserDetailError('');
    try {
      const res = await fetchAdminUserDetails(targetUserId);
      setSelectedUser(res?.user || null);
    } catch (err) {
      setUserDetailError(err.message || 'Failed to load user details.');
    } finally {
      setUserDetailLoading(false);
    }
  };

  const handleBookSearchSubmit = (event) => {
    event.preventDefault();
    loadBooks(bookSearch);
  };

  const handleDeleteBook = async (bookId) => {
    setDeletingBookId(bookId);
    setBookActionFeedback(null);
    try {
      const res = await deleteAdminBook(bookId);
      setBookActionFeedback({
        type: 'success',
        message: res?.message || 'Book listing removed successfully.',
      });
      setConfirmDeleteId('');
      await Promise.all([
        loadBooks(bookSearch),
        loadStats(),
        loadRequests(requestStatusFilter),
      ]);
    } catch (err) {
      setBookActionFeedback({
        type: 'error',
        message: err.message || 'Unable to remove book listing.',
      });
    } finally {
      setDeletingBookId('');
    }
  };

  const handleRefreshAll = () => {
    loadStats();
    loadUsers();
    loadBooks(bookSearch);
    loadRequests(requestStatusFilter);
  };

  return (
    <div className="admin-page">
      <Navbar onNavigate={onNavigate} />

      <main className="admin-main">
        {authLoading ? (
          <div className="container admin-guard-wrap">
            <div className="admin-state-card">
              <div className="admin-spinner" aria-hidden="true" />
              <p>Verifying administrator permissions...</p>
            </div>
          </div>
        ) : !isAdmin ? (
          <div className="container admin-guard-wrap">
            <section className="admin-denied-card" role="alert">
              <Badge tone="orange">403 • Access Denied</Badge>
              <h1>Administrator Access Required</h1>
              <p>
                {isAuthenticated
                  ? 'Your account has the student role. Only authenticated BookLoop administrators can access the Admin Dashboard.'
                  : 'Please sign in with an administrator account to access the BookLoop Admin Dashboard.'}
              </p>
              <div className="admin-denied-actions">
                <Button variant="primary" size="lg" onClick={() => onNavigate('/')}>
                  Return to Home
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() =>
                    onNavigate(isAuthenticated ? '/books' : '/login')
                  }
                >
                  {isAuthenticated ? 'Browse Books' : 'Student / Admin Login'}
                </Button>
              </div>
            </section>
          </div>
        ) : (
          <>
            <section className="admin-hero">
              <div className="container admin-hero__inner">
                <div>
                  <Badge tone="orange">Role: Administrator</Badge>
                  <h1 className="admin-hero__title">Admin Dashboard</h1>
                  <p className="admin-hero__subtitle">
                    Monitor platform activity, review registered students, moderate
                    textbook listings, and track campus exchange requests.
                  </p>
                </div>

                <div className="admin-hero__actions">
                  <Button variant="navy" size="md" onClick={handleRefreshAll}>
                    Refresh Metrics
                  </Button>
                </div>
              </div>
            </section>

            <section className="admin-stats-section">
              <div className="container">
                {statsError ? (
                  <div className="admin-alert admin-alert--error" role="alert">
                    <span>{statsError}</span>
                    <Button variant="outline" size="sm" onClick={loadStats}>
                      Retry
                    </Button>
                  </div>
                ) : (
                  <div className="admin-stats-grid">
                    <div className="admin-stat-card">
                      <span className="admin-stat-card__label">
                        Total Registered Users
                      </span>
                      <strong className="admin-stat-card__value">
                        {statsLoading ? '—' : stats?.total_users ?? 0}
                      </strong>
                      <span className="admin-stat-card__hint">
                        {statsLoading
                          ? 'Loading...'
                          : `${stats?.total_students ?? 0} students`}
                      </span>
                    </div>

                    <div className="admin-stat-card">
                      <span className="admin-stat-card__label">
                        Total Book Listings
                      </span>
                      <strong className="admin-stat-card__value">
                        {statsLoading ? '—' : stats?.total_books ?? 0}
                      </strong>
                      <span className="admin-stat-card__hint">
                        All campus posts
                      </span>
                    </div>

                    <div className="admin-stat-card admin-stat-card--accent">
                      <span className="admin-stat-card__label">
                        Available Books
                      </span>
                      <strong className="admin-stat-card__value">
                        {statsLoading ? '—' : stats?.available_books ?? 0}
                      </strong>
                      <span className="admin-stat-card__hint">
                        Open for requests
                      </span>
                    </div>

                    <div className="admin-stat-card">
                      <span className="admin-stat-card__label">
                        Total Exchange Requests
                      </span>
                      <strong className="admin-stat-card__value">
                        {statsLoading ? '—' : stats?.total_requests ?? 0}
                      </strong>
                      <span className="admin-stat-card__hint">
                        Simple &amp; swaps
                      </span>
                    </div>

                    <div className="admin-stat-card admin-stat-card--navy">
                      <span className="admin-stat-card__label">
                        Pending Exchange Requests
                      </span>
                      <strong className="admin-stat-card__value">
                        {statsLoading ? '—' : stats?.pending_requests ?? 0}
                      </strong>
                      <span className="admin-stat-card__hint">
                        Awaiting owner response
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </section>

            <section className="admin-workspace">
              <div className="container">
                <div className="admin-tabs" role="tablist" aria-label="Admin sections">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'users'}
                    className={`admin-tab ${activeTab === 'users' ? 'is-active' : ''}`}
                    onClick={() => setActiveTab('users')}
                  >
                    <span>Manage Students</span>
                    <span className="admin-tab__count">{usersList.length}</span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'books'}
                    className={`admin-tab ${activeTab === 'books' ? 'is-active' : ''}`}
                    onClick={() => setActiveTab('books')}
                  >
                    <span>Manage Book Listings</span>
                    <span className="admin-tab__count">{booksList.length}</span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'requests'}
                    className={`admin-tab ${activeTab === 'requests' ? 'is-active' : ''}`}
                    onClick={() => setActiveTab('requests')}
                  >
                    <span>Monitor Requests</span>
                    <span className="admin-tab__count">{requestsList.length}</span>
                  </button>
                </div>

                {activeTab === 'users' && (
                  <div className="admin-panel">
                    <div className="admin-panel__header">
                      <div>
                        <h2>Registered Students &amp; Accounts</h2>
                        <p>
                          View registered members, roles, and account activity.
                          Password hashes and tokens are never exposed.
                        </p>
                      </div>
                    </div>

                    {userDetailError && (
                      <div className="admin-alert admin-alert--error" role="alert">
                        {userDetailError}
                      </div>
                    )}

                    {(userDetailLoading || selectedUser) && (
                      <div className="admin-user-detail">
                        {userDetailLoading ? (
                          <p>Loading user details...</p>
                        ) : (
                          selectedUser && (
                            <>
                              <div className="admin-user-detail__top">
                                <div>
                                  <div className="admin-user-detail__badges">
                                    <Badge
                                      tone={
                                        selectedUser.role === 'admin'
                                          ? 'solid-orange'
                                          : 'navy-soft'
                                      }
                                    >
                                      {selectedUser.role}
                                    </Badge>
                                    <span className="admin-user-detail__id">
                                      ID: {selectedUser.id}
                                    </span>
                                  </div>
                                  <h3>{selectedUser.full_name}</h3>
                                  <p>
                                    {selectedUser.email}
                                    {selectedUser.university
                                      ? ` • ${selectedUser.university}`
                                      : ''}
                                  </p>
                                </div>

                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setSelectedUser(null)}
                                >
                                  Close Details
                                </Button>
                              </div>

                              <div className="admin-user-detail__metrics">
                                <div>
                                  <span>Joined</span>
                                  <strong>{formatDate(selectedUser.created_at)}</strong>
                                </div>
                                <div>
                                  <span>Books Listed</span>
                                  <strong>
                                    {selectedUser.activity?.books_count ?? 0}
                                  </strong>
                                </div>
                                <div>
                                  <span>Requests Sent</span>
                                  <strong>
                                    {selectedUser.activity?.sent_requests_count ?? 0}
                                  </strong>
                                </div>
                                <div>
                                  <span>Requests Received</span>
                                  <strong>
                                    {selectedUser.activity?.received_requests_count ?? 0}
                                  </strong>
                                </div>
                              </div>

                              {selectedUser.books?.length > 0 && (
                                <div className="admin-user-detail__books">
                                  <h4>Listed Textbooks</h4>
                                  <ul>
                                    {selectedUser.books.map((b) => (
                                      <li key={b.id}>
                                        <button
                                          type="button"
                                          onClick={() => onNavigate(`/books/${b.id}`)}
                                        >
                                          {b.title} ({b.course_code}) —{' '}
                                          <span>{b.status}</span>
                                        </button>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </>
                          )
                        )}
                      </div>
                    )}

                    {usersLoading && (
                      <div className="admin-state-card">
                        <div className="admin-spinner" aria-hidden="true" />
                        <p>Loading registered users...</p>
                      </div>
                    )}

                    {!usersLoading && usersError && (
                      <div className="admin-state-card admin-state-card--error" role="alert">
                        <p>{usersError}</p>
                        <Button variant="primary" size="sm" onClick={loadUsers}>
                          Retry
                        </Button>
                      </div>
                    )}

                    {!usersLoading && !usersError && usersList.length === 0 && (
                      <div className="admin-state-card">
                        <h3>No registered users found</h3>
                        <p>New student registrations will appear here.</p>
                      </div>
                    )}

                    {!usersLoading && !usersError && usersList.length > 0 && (
                      <div className="admin-table-wrap">
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>Name</th>
                              <th>Email</th>
                              <th>University</th>
                              <th>Role</th>
                              <th>Registered</th>
                              <th>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {usersList.map((u) => (
                              <tr key={u.id}>
                                <td className="admin-table__strong">
                                  {u.full_name}
                                </td>
                                <td>{u.email}</td>
                                <td>{u.university || '—'}</td>
                                <td>
                                  <Badge
                                    tone={
                                      u.role === 'admin'
                                        ? 'solid-orange'
                                        : 'navy-soft'
                                    }
                                  >
                                    {u.role}
                                  </Badge>
                                </td>
                                <td>{formatDate(u.created_at)}</td>
                                <td>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleViewUserDetails(u.id)}
                                  >
                                    {selectedUser?.id === u.id
                                      ? 'Hide Details'
                                      : 'View Details'}
                                  </Button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'books' && (
                  <div className="admin-panel">
                    <div className="admin-panel__header">
                      <div>
                        <h2>Manage Book Listings</h2>
                        <p>
                          Review all textbook listings across BookLoop and remove
                          inappropriate or invalid posts.
                        </p>
                      </div>

                      <form
                        className="admin-inline-search"
                        onSubmit={handleBookSearchSubmit}
                      >
                        <input
                          type="search"
                          placeholder="Search title, author, or course..."
                          value={bookSearch}
                          onChange={(e) => {
                            const val = e.target.value;
                            setBookSearch(val);
                            if (val.trim() === '') {
                              loadBooks('');
                            }
                          }}
                          aria-label="Search admin book listings"
                        />
                        <Button type="submit" variant="navy" size="sm">
                          Search
                        </Button>
                      </form>
                    </div>

                    {bookActionFeedback && (
                      <div
                        className={`admin-alert admin-alert--${bookActionFeedback.type}`}
                        role="alert"
                      >
                        {bookActionFeedback.message}
                      </div>
                    )}

                    {booksLoading && (
                      <div className="admin-state-card">
                        <div className="admin-spinner" aria-hidden="true" />
                        <p>Loading book listings...</p>
                      </div>
                    )}

                    {!booksLoading && booksError && (
                      <div className="admin-state-card admin-state-card--error" role="alert">
                        <p>{booksError}</p>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => loadBooks(bookSearch)}
                        >
                          Retry
                        </Button>
                      </div>
                    )}

                    {!booksLoading && !booksError && booksList.length === 0 && (
                      <div className="admin-state-card">
                        <h3>No book listings found</h3>
                        <p>
                          {bookSearch
                            ? 'No books match your search query.'
                            : 'No textbooks have been listed yet.'}
                        </p>
                      </div>
                    )}

                    {!booksLoading && !booksError && booksList.length > 0 && (
                      <div className="admin-table-wrap">
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>Book</th>
                              <th>Course</th>
                              <th>Owner</th>
                              <th>Type / Price</th>
                              <th>Status</th>
                              <th>Moderation</th>
                            </tr>
                          </thead>
                          <tbody>
                            {booksList.map((b) => (
                              <tr key={b.id}>
                                <td>
                                  <button
                                    type="button"
                                    className="admin-book-link"
                                    onClick={() => onNavigate(`/books/${b.id}`)}
                                  >
                                    {b.title}
                                  </button>
                                  <div className="admin-table__sub">
                                    {b.author} • {b.category}
                                  </div>
                                </td>
                                <td>
                                  <Badge tone="navy-soft">{b.course_code}</Badge>
                                </td>
                                <td>{b.owner?.full_name || 'Student'}</td>
                                <td>
                                  {b.exchange_type === 'Sell' && b.price !== null
                                    ? `$${Number(b.price).toFixed(b.price % 1 === 0 ? 0 : 2)}`
                                    : b.exchange_type}
                                </td>
                                <td>
                                  <Badge
                                    tone={
                                      b.status === 'Available'
                                        ? 'orange'
                                        : 'cream'
                                    }
                                  >
                                    {b.status}
                                  </Badge>
                                </td>
                                <td>
                                  {confirmDeleteId === b.id ? (
                                    <div className="admin-confirm-row">
                                      <Button
                                        variant="primary"
                                        size="sm"
                                        onClick={() => handleDeleteBook(b.id)}
                                        disabled={deletingBookId === b.id}
                                      >
                                        {deletingBookId === b.id
                                          ? 'Removing...'
                                          : 'Confirm Delete'}
                                      </Button>
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setConfirmDeleteId('')}
                                        disabled={deletingBookId === b.id}
                                      >
                                        Cancel
                                      </Button>
                                    </div>
                                  ) : (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="admin-danger-btn"
                                      onClick={() => setConfirmDeleteId(b.id)}
                                    >
                                      Remove
                                    </Button>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'requests' && (
                  <div className="admin-panel">
                    <div className="admin-panel__header">
                      <div>
                        <h2>Monitor Exchange Requests</h2>
                        <p>
                          Track peer book requests and swap offers across the
                          platform.
                        </p>
                      </div>

                      <div className="admin-filter-pills" role="tablist" aria-label="Filter requests by status">
                        {REQUEST_FILTERS.map((statusOption) => (
                          <button
                            key={statusOption}
                            type="button"
                            role="tab"
                            aria-selected={requestStatusFilter === statusOption}
                            className={`admin-filter-pill ${
                              requestStatusFilter === statusOption ? 'is-active' : ''
                            }`}
                            onClick={() => setRequestStatusFilter(statusOption)}
                          >
                            {statusOption}
                          </button>
                        ))}
                      </div>
                    </div>

                    {requestsLoading && (
                      <div className="admin-state-card">
                        <div className="admin-spinner" aria-hidden="true" />
                        <p>Loading exchange requests...</p>
                      </div>
                    )}

                    {!requestsLoading && requestsError && (
                      <div className="admin-state-card admin-state-card--error" role="alert">
                        <p>{requestsError}</p>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => loadRequests(requestStatusFilter)}
                        >
                          Retry
                        </Button>
                      </div>
                    )}

                    {!requestsLoading && !requestsError && requestsList.length === 0 && (
                      <div className="admin-state-card">
                        <h3>No {requestStatusFilter !== 'All' ? requestStatusFilter.toLowerCase() : ''} requests found</h3>
                        <p>Exchange requests matching this filter will appear here.</p>
                      </div>
                    )}

                    {!requestsLoading && !requestsError && requestsList.length > 0 && (
                      <div className="admin-table-wrap">
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>Requested Book</th>
                              <th>Requester</th>
                              <th>Owner</th>
                              <th>Type</th>
                              <th>Status</th>
                              <th>Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            {requestsList.map((r) => (
                              <tr key={r.id}>
                                <td>
                                  <div className="admin-table__strong">
                                    {r.requested_book?.title || 'Deleted Book'}
                                  </div>
                                  {r.offered_book && (
                                    <div className="admin-table__sub">
                                      Offered: {r.offered_book.title}
                                    </div>
                                  )}
                                </td>
                                <td>{r.requester?.full_name || 'Student'}</td>
                                <td>{r.owner?.full_name || 'Student'}</td>
                                <td>
                                  <Badge
                                    tone={
                                      r.request_type === 'Exchange'
                                        ? 'navy'
                                        : 'navy-soft'
                                    }
                                  >
                                    {r.request_type}
                                  </Badge>
                                </td>
                                <td>
                                  <span
                                    className={`admin-req-status admin-req-status--${(
                                      r.status || 'pending'
                                    ).toLowerCase()}`}
                                  >
                                    {r.status}
                                  </span>
                                </td>
                                <td>{formatDate(r.created_at, true)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>
          </>
        )}
      </main>

      <Footer onNavigate={onNavigate} />
    </div>
  );
}

export default AdminDashboardPage;
