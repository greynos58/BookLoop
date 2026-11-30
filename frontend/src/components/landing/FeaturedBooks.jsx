import React from 'react';
import BookCard from '../common/BookCard';
import Button from '../common/Button';
import './FeaturedBooks.css';

const FILTER_OPTIONS = [
  'All',
  'Computer Science',
  'Engineering',
  'Business',
  'Sciences',
  'Humanities',
];

function FeaturedBooks({
  books,
  activeCategory,
  onSelectCategory,
  searchQuery,
  onResetFilters,
  onRequestBook,
  onBrowseAll,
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
              Hand-picked student listings available for swap, lending, or
              student-friendly purchase right now.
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

        {books.length > 0 ? (
          <div className="featured-books__grid">
            {books.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                onRequestBook={onRequestBook}
              />
            ))}
          </div>
        ) : (
          <div className="featured-books__empty">
            <h3>No matching textbooks found</h3>
            <p>
              Try searching for another title, author, or course code, or reset
              your filters to explore all featured listings.
            </p>
            <Button variant="primary" size="md" onClick={onResetFilters}>
              Show All Featured Books
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}

export default FeaturedBooks;
