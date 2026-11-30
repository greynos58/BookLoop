import React, { useCallback, useEffect, useState } from 'react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import BookCard from '../components/common/BookCard';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import {
  BOOK_CATEGORIES,
  BOOK_CONDITIONS,
  EXCHANGE_TYPES,
} from '../constants/bookOptions';
import { fetchBooks } from '../services/bookService';
import { useAuth } from '../context/AuthContext';
import './BrowseBooksPage.css';

function BrowseBooksPage({ onNavigate, initialCategory = 'All' }) {
  const { user, isAuthenticated } = useAuth();
  const [books, setBooks] = useState([]);
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [category, setCategory] = useState(initialCategory || 'All');
  const [condition, setCondition] = useState('All');
  const [exchangeType, setExchangeType] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialCategory) {
      setCategory(initialCategory);
    }
  }, [initialCategory]);

  const loadBooks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchBooks({
        q: appliedSearch,
        category,
        condition,
        exchangeType,
      });
      setBooks(Array.isArray(data?.books) ? data.books : []);
    } catch (err) {
      setError(err.message || 'Failed to load books from the server.');
    } finally {
      setLoading(false);
    }
  }, [appliedSearch, category, condition, exchangeType]);

  useEffect(() => {
    loadBooks();
  }, [loadBooks]);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    setAppliedSearch(searchInput.trim());
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setAppliedSearch('');
    setCategory('All');
    setCondition('All');
    setExchangeType('All');
  };

  const handleAddBookClick = () => {
    if (isAuthenticated) {
      onNavigate('/books/new');
    } else {
      onNavigate('/login');
    }
  };

  const hasActiveFilters =
    appliedSearch !== '' ||
    category !== 'All' ||
    condition !== 'All' ||
    exchangeType !== 'All';

  return (
    <div className="browse-page">
      <Navbar onNavigate={onNavigate} />

      <main className="browse-main">
        <section className="browse-hero">
          <div className="container browse-hero__inner">
            <div>
              <Badge tone="orange">Live Campus Catalog</Badge>
              <h1 className="browse-hero__title">Browse Student Textbooks</h1>
              <p className="browse-hero__subtitle">
                Search real listings posted by students in BookLoopDB. Filter by
                subject, condition, or exchange option.
              </p>
            </div>

            <div className="browse-hero__actions">
              <Button variant="primary" size="lg" onClick={handleAddBookClick}>
                + List a Book
              </Button>
            </div>
          </div>
        </section>

        <section className="browse-controls-wrap">
          <div className="container">
            <div className="browse-controls">
              <form className="browse-search" onSubmit={handleSearchSubmit} role="search">
                <span className="browse-search__icon" aria-hidden="true">
                  <svg
                    width="19"
                    height="19"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </span>
                <input
                  type="search"
                  className="browse-search__input"
                  placeholder="Search by title, author, subject, or course code (e.g. CS 301)..."
                  value={searchInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSearchInput(val);
                    if (val.trim() === '' && appliedSearch !== '') {
                      setAppliedSearch('');
                    }
                  }}
                  aria-label="Search books"
                />
                <Button type="submit" variant="navy" size="sm">
                  Search
                </Button>
              </form>

              <div className="browse-selects">
                <label className="browse-select-group">
                  <span>Condition</span>
                  <select
                    value={condition}
                    onChange={(e) => setCondition(e.target.value)}
                    aria-label="Filter by condition"
                  >
                    <option value="All">All Conditions</option>
                    {BOOK_CONDITIONS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="browse-select-group">
                  <span>Exchange Type</span>
                  <select
                    value={exchangeType}
                    onChange={(e) => setExchangeType(e.target.value)}
                    aria-label="Filter by exchange type"
                  >
                    <option value="All">All Types</option>
                    {EXCHANGE_TYPES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            <div className="browse-categories" role="tablist" aria-label="Category filter">
              {['All', ...BOOK_CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={category === cat}
                  className={`browse-cat-pill ${category === cat ? 'is-active' : ''}`}
                  onClick={() => setCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="browse-status-bar">
              <p className="browse-count">
                {loading
                  ? 'Loading books...'
                  : `${books.length} ${books.length === 1 ? 'book' : 'books'} found`}
              </p>
              {hasActiveFilters && (
                <Button variant="outline" size="sm" onClick={handleResetFilters}>
                  Clear Filters
                </Button>
              )}
            </div>
          </div>
        </section>

        <section className="browse-results">
          <div className="container">
            {loading && (
              <div className="browse-grid" aria-label="Loading books">
                {[1, 2, 3, 4, 5, 6].map((idx) => (
                  <div key={idx} className="book-skeleton">
                    <div className="book-skeleton__cover" />
                    <div className="book-skeleton__body">
                      <div className="book-skeleton__line book-skeleton__line--short" />
                      <div className="book-skeleton__line" />
                      <div className="book-skeleton__line book-skeleton__line--med" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!loading && error && (
              <div className="browse-state-card browse-state-card--error" role="alert">
                <h3>Unable to load books</h3>
                <p>{error}</p>
                <Button variant="primary" size="md" onClick={loadBooks}>
                  Retry
                </Button>
              </div>
            )}

            {!loading && !error && books.length === 0 && (
              <div className="browse-state-card">
                <h3>
                  {hasActiveFilters
                    ? 'No books match your filters'
                    : 'No books listed yet'}
                </h3>
                <p>
                  {hasActiveFilters
                    ? 'Try adjusting your search keywords, category, condition, or exchange type.'
                    : 'Be the first student on campus to list a textbook in BookLoop!'}
                </p>
                <div className="browse-state-card__actions">
                  {hasActiveFilters && (
                    <Button variant="outline" size="md" onClick={handleResetFilters}>
                      Reset Filters
                    </Button>
                  )}
                  <Button variant="primary" size="md" onClick={handleAddBookClick}>
                    {isAuthenticated ? '+ Add Your First Book' : 'Login to List a Book'}
                  </Button>
                </div>
              </div>
            )}

            {!loading && !error && books.length > 0 && (
              <div className="browse-grid">
                {books.map((book) => (
                  <BookCard
                    key={book.id}
                    book={book}
                    isOwner={Boolean(user?.id && user.id === book.owner_id)}
                    onViewDetails={(selected) => onNavigate(`/books/${selected.id}`)}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer onNavigate={onNavigate} />
    </div>
  );
}

export default BrowseBooksPage;
