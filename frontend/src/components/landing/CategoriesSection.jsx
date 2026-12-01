import React from 'react';
import { LANDING_CATEGORIES } from '../../constants/landingContent';
import './CategoriesSection.css';

function CategoryIcon({ type }) {
  switch (type) {
    case 'code':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
        </svg>
      );
    case 'compass':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
        </svg>
      );
    case 'chart':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="18" y1="20" x2="18" y2="10" />
          <line x1="12" y1="20" x2="12" y2="4" />
          <line x1="6" y1="20" x2="6" y2="14" />
        </svg>
      );
    case 'flask':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 3h6" />
          <path d="M10 3v6l-5 8a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-8V3" />
        </svg>
      );
    case 'award':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="8" r="6" />
          <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
        </svg>
      );
    default:
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        </svg>
      );
  }
}

function CategoriesSection({ onSelectCategory }) {
  return (
    <section id="categories" className="categories">
      <div className="container">
        <div className="section-header section-header--center">
          <span className="section-eyebrow">Browse by Department</span>
          <h2 className="section-title">Explore Popular Categories</h2>
          <p className="section-subtitle">
            Find required readings across every major, from freshman foundations
            to senior electives and exam prep.
          </p>
        </div>

        <div className="categories__grid">
          {LANDING_CATEGORIES.map((category) => (
            <button
              key={category.id}
              type="button"
              className="category-card"
              onClick={() => onSelectCategory && onSelectCategory(category.shortName)}
            >
              <div className="category-card__top">
                <span
                  className="category-card__icon"
                  style={{ backgroundColor: category.accent }}
                  aria-hidden="true"
                >
                  <CategoryIcon type={category.icon} />
                </span>
                <span className="category-card__count">
                  {category.tag}
                </span>
              </div>

              <h3 className="category-card__title">{category.name}</h3>
              <p className="category-card__desc">{category.description}</p>

              <span className="category-card__cta">
                Browse shelf <span aria-hidden="true">→</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export default CategoriesSection;
