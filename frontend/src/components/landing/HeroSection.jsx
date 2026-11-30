import React from 'react';
import Badge from '../common/Badge';
import Button from '../common/Button';
import './HeroSection.css';

const QUICK_TAGS = ['Algorithms', 'CS 301', 'Microeconomics', 'Organic Chemistry'];

function HeroSection({ searchQuery, onSearchChange, onSearchSubmit, onTagClick }) {
  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (onSearchSubmit) {
      onSearchSubmit();
    }
  };

  return (
    <section id="home" className="hero">
      <div className="container hero__grid">
        <div className="hero__content">
          <Badge tone="orange" className="hero__eyebrow">
            <span className="hero__dot" aria-hidden="true" />
            Campus Peer-to-Peer Book Marketplace
          </Badge>

          <h1 className="hero__title">
            Give Books a <span className="hero__title-accent">Second Life</span>
          </h1>

          <p className="hero__subtitle">
            Swap, buy, or lend textbooks directly with verified students on your
            campus. Save up to 85% every semester and keep great editions in
            circulation.
          </p>

          <form className="hero__search" onSubmit={handleFormSubmit} role="search">
            <span className="hero__search-icon" aria-hidden="true">
              <svg
                width="20"
                height="20"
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
              className="hero__search-input"
              placeholder="Search by book title, author, or course code (e.g. CS 301)..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label="Search books by title, author, or course code"
            />
            <Button type="submit" variant="primary" size="md">
              Search Books
            </Button>
          </form>

          <div className="hero__quick-tags">
            <span className="hero__quick-label">Popular:</span>
            {QUICK_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                className="hero__tag-btn"
                onClick={() => onTagClick && onTagClick(tag)}
              >
                {tag}
              </button>
            ))}
          </div>

          <div className="hero__stats">
            <div className="hero__stat">
              <span className="hero__stat-value">2,400+</span>
              <span className="hero__stat-label">Active Campus Books</span>
            </div>
            <div className="hero__stat-divider" aria-hidden="true" />
            <div className="hero__stat">
              <span className="hero__stat-value">85%</span>
              <span className="hero__stat-label">Avg. Student Savings</span>
            </div>
            <div className="hero__stat-divider" aria-hidden="true" />
            <div className="hero__stat">
              <span className="hero__stat-value">40+</span>
              <span className="hero__stat-label">University Hubs</span>
            </div>
          </div>
        </div>

        <div className="hero__visual" aria-hidden="true">
          <div className="hero-card-stack">
            <div className="hero-showcase-bg" />

            <div className="hero-showcase-main">
              <div className="hero-showcase-top">
                <span className="hero-showcase-pill">Live Campus Match</span>
                <span className="hero-showcase-price">$28 vs $115</span>
              </div>

              <div className="hero-showcase-books">
                <div className="mini-book mini-book--navy">
                  <span className="mini-book__code">CS 301</span>
                  <strong className="mini-book__name">Intro to Algorithms</strong>
                  <span className="mini-book__meta">Like New • Swap or Buy</span>
                </div>
                <div className="mini-book mini-book--orange">
                  <span className="mini-book__code">MATH 240</span>
                  <strong className="mini-book__name">Linear Algebra</strong>
                  <span className="mini-book__meta">Mint • $19 on Campus</span>
                </div>
                <div className="mini-book mini-book--cream">
                  <span className="mini-book__code">ECON 101</span>
                  <strong className="mini-book__name">Microeconomics</strong>
                  <span className="mini-book__meta">Free Peer Swap</span>
                </div>
              </div>

              <div className="hero-showcase-footer">
                <div className="hero-showcase-user">
                  <span className="hero-showcase-avatar">AP</span>
                  <div>
                    <strong>North Engineering Hall</strong>
                    <span>Verified Student Handoff</span>
                  </div>
                </div>
                <span className="hero-showcase-check">✓ Matched</span>
              </div>
            </div>

            <div className="hero-floating-badge">
              <span className="hero-floating-icon">♻</span>
              <div>
                <strong>Zero Shipping Fees</strong>
                <span>Meet right on campus</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default HeroSection;
