import React from 'react';
import Badge from './Badge';
import Button from './Button';
import { getBookCoverPalette } from '../../constants/bookOptions';
import './BookCard.css';

function BookCard({
  book,
  onRequestBook,
  onViewDetails,
  isOwner = false,
  actionLabel,
}) {
  const palette = getBookCoverPalette(book);
  const courseCode = book.course_code || book.courseCode || 'COURSE';
  const exchangeType = book.exchange_type || book.exchangeType || 'Exchange';
  const sellerName = book.owner?.full_name || book.sellerName || 'Student';
  const sellerSubtitle =
    book.owner?.university || book.sellerMajor || 'Campus Verified';
  const sellerInitials =
    book.sellerInitials ||
    sellerName
      .split(' ')
      .filter(Boolean)
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() ||
    'ST';

  const savingsPercent =
    book.price && book.originalPrice
      ? Math.round(((book.originalPrice - book.price) / book.originalPrice) * 100)
      : null;

  const handleAction = (event) => {
    event.stopPropagation();
    if (onViewDetails) {
      onViewDetails(book);
      return;
    }
    if (onRequestBook) {
      onRequestBook(book);
    }
  };

  const handleCardClick = () => {
    if (onViewDetails) {
      onViewDetails(book);
    }
  };

  const resolvedActionLabel =
    actionLabel || (onViewDetails ? 'View Details' : 'Request Book');

  const isSell = exchangeType === 'Sell' || (book.price !== null && book.price !== undefined && exchangeType !== 'Free');

  return (
    <article
      className={`book-card ${onViewDetails ? 'book-card--clickable' : ''}`}
      onClick={handleCardClick}
    >
      <div
        className="book-card__cover"
        style={{
          backgroundColor: palette.bg,
          color: palette.text,
        }}
      >
        <div
          className="book-card__spine"
          style={{ backgroundColor: palette.stripe }}
        />
        <div className="book-card__cover-top">
          <span className="book-card__course-chip">{courseCode}</span>
          <Badge tone="solid-orange">{exchangeType}</Badge>
        </div>

        <div className="book-card__cover-body">
          <span className="book-card__cover-category">{book.category}</span>
          <h3 className="book-card__cover-title">{book.title}</h3>
          <p className="book-card__cover-author">{book.author}</p>
        </div>

        <div className="book-card__cover-pattern" aria-hidden="true" />
      </div>

      <div className="book-card__content">
        <div className="book-card__meta-row">
          <Badge tone="navy-soft">{book.condition}</Badge>
          {isOwner ? (
            <Badge tone="orange">Your Listing</Badge>
          ) : savingsPercent ? (
            <span className="book-card__savings">Save {savingsPercent}%</span>
          ) : (
            <span className="book-card__savings">
              {exchangeType === 'Free'
                ? 'Free Pickup'
                : exchangeType === 'Exchange'
                  ? 'Peer Swap'
                  : 'Student Price'}
            </span>
          )}
        </div>

        <h3 className="book-card__title" title={book.title}>
          {book.title}
        </h3>
        <p className="book-card__author">{book.author}</p>

        <div className="book-card__campus">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          <span>{book.campus}</span>
        </div>

        <div className="book-card__seller">
          <div className="book-card__avatar" aria-hidden="true">
            {sellerInitials}
          </div>
          <div className="book-card__seller-info">
            <span className="book-card__seller-name">{sellerName}</span>
            <span className="book-card__seller-major">{sellerSubtitle}</span>
          </div>
          {book.rating && (
            <div className="book-card__rating" aria-label={`Rated ${book.rating} out of 5`}>
              <span className="book-card__star">★</span>
              <span>{book.rating}</span>
            </div>
          )}
        </div>

        <div className="book-card__footer">
          <div className="book-card__price-group">
            {isSell && book.price !== null && book.price !== undefined ? (
              <>
                <span className="book-card__price">
                  ${Number(book.price).toFixed(book.price % 1 === 0 ? 0 : 2)}
                </span>
                {book.originalPrice && (
                  <span className="book-card__original">${book.originalPrice}</span>
                )}
              </>
            ) : (
              <span className="book-card__price book-card__price--swap">
                {exchangeType === 'Free' ? 'Free Book' : 'Peer Swap'}
              </span>
            )}
          </div>

          <Button variant="navy" size="sm" onClick={handleAction}>
            {resolvedActionLabel}
          </Button>
        </div>
      </div>
    </article>
  );
}

export default BookCard;
