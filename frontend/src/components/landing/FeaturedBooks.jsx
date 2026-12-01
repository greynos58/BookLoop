import React from 'react';
import BookCard from '../common/BookCard';
import Button from '../common/Button';
import { BOOK_CATEGORIES } from '../../constants/bookOptions';
import './FeaturedBooks.css';

const FILTER_OPTIONS = ['All', ...BOOK_CATEGORIES];

function FeaturedBooks({
  books,
  loading = false,
  error = '',
  activeCategory,
  onSelectCategory,
  searchQuery,
  onResetFilters,
  onRetry,
  onViewDetails,
  onBrowseAll,
  onListBook,
  currentUserId,
}) {
  const hasFilters = activeCategory !== 'All' || searchQuery.trim() !== '';

  return (
    <section id="browse-books" className="featured-books">
      <div className="container">
        <div className="featured-books__top">
          <div className="section-header featured-books__header">
            <span className="section-eyebrow">Featured Campus Listings</span>
            <h2 className="section-title">Fresh Textbooks Ready to Loop</h2>
            <p className="section-subtitle">
              All student book listings stored in BookLoopDB with real-time
              availability status.
            </p>
          </div>

          <div className="featured-books__top-actions">
            {hasFilters && (
              <Button variant="outline" size="sm" onClick={onResetFilters}>
                Clear Filters
              </Button>
            )}
            {onBrowseAll && (
              <Button variant="navy" size="sm" onClick={onBrowseAll}>
                Browse Full Catalog →
              </Button>
            )}
          </div>
        </div>

        <div
          className="featured-books__filters"
          role="tablist"
          aria-label="Filter books by subject"
        >
          {FILTER_OPTIONS.map((category) => {
            const isActive = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`filter-pill ${isActive ? 'is-active' : ''}`}
                onClick={() => onSelectCategory(category)}
              >
                {category}
              </button>
            );
          })}
        </div>

        {loading && (
          <div className="featured-books__grid" aria-label="Loading featured books">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="featured-skeleton">
                <div className="featured-skeleton__cover" />
                <div className="featured-skeleton__body">
                  <div className="featured-skeleton__line featured-skeleton__line--short" />
                  <div className="featured-skeleton__line" />
                  <div className="featured-skeleton__line featured-skeleton__line--med" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="featured-books__empty featured-books__empty--error" role="alert">
            <h3>Unable to load featured books</h3>
            <p>{error}</p>
            <div className="featured-books__empty-actions">
              {onRetry && (
                <Button variant="primary" size="md" onClick={onRetry}>
                  Retry
                </Button>
              )}
              {onBrowseAll && (
                <Button variant="outline" size="md" onClick={onBrowseAll}>
                  Open Browse Books
                </Button>
              )}
            </div>
          </div>
        )}

        {!loading && !error && books.length > 0 && (
          <div className="featured-books__grid">
            {books.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                isOwner={Boolean(currentUserId && currentUserId === book.owner_id)}
                onViewDetails={onViewDetails}
              />
            ))}
          </div>
        )}

        {!loading && !error && books.length === 0 && (
          <div className="featured-books__empty">
            <h3>
              {hasFilters
                ? 'No matching textbooks found'
                : 'No featured books available yet'}
            </h3>
            <p>
              {hasFilters
                ? 'Try searching for another title, author, or course code, or explore the full campus catalog.'
                : 'There are currently no available book listings in the database. Be the first student to list a book!'}
            </p>
            <div className="featured-books__empty-actions">
              {onBrowseAll && (
                <Button variant="primary" size="md" onClick={onBrowseAll}>
                  Show All Featured Books
                </Button>
              )}
              {hasFilters ? (
                <Button variant="outline" size="md" onClick={onResetFilters}>
                  Clear Filters
                </Button>
              ) : (
                onListBook && (
                  <Button variant="outline" size="md" onClick={onListBook}>
                    + List a Book
                  </Button>
                )
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default FeaturedBooks;
