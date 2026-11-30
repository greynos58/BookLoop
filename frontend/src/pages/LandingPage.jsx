import React, { useMemo, useState } from 'react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import HeroSection from '../components/landing/HeroSection';
import FeaturedBooks from '../components/landing/FeaturedBooks';
import CategoriesSection from '../components/landing/CategoriesSection';
import HowItWorks from '../components/landing/HowItWorks';
import { FEATURED_BOOKS } from '../data/mockBooks';
import './LandingPage.css';

function LandingPage({ onNavigate }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (message) => {
    setToastMessage(message);
    window.clearTimeout(window.__bookloopToastTimer);
    window.__bookloopToastTimer = window.setTimeout(() => {
      setToastMessage('');
    }, 3600);
  };

  const scrollToBrowse = () => {
    const section = document.getElementById('browse-books');
    if (section) {
      section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleTagClick = (tag) => {
    setActiveCategory('All');
    setSearchQuery(tag);
    scrollToBrowse();
  };

  const handleCategoryFromGrid = (categoryShortName) => {
    if (categoryShortName === 'Exam Prep') {
      setActiveCategory('All');
      setSearchQuery('');
      showToast('Showing all featured books — Exam Prep shelf coming with full catalog!');
    } else {
      setActiveCategory(categoryShortName);
      setSearchQuery('');
    }
    scrollToBrowse();
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setActiveCategory('All');
  };

  const handleAuthAction = (mode) => {
    if (onNavigate) {
      onNavigate(mode === 'login' ? '/login' : '/register');
      return;
    }
    if (mode === 'login') {
      showToast('Student Login view is ready to be connected in the next step.');
    } else {
      showToast('Student Registration view is ready to be connected in the next step.');
    }
  };

  const handleRequestBook = (book) => {
    showToast(`Book selected: "${book.title}" (${book.courseCode}). Request flow coming next!`);
  };

  const filteredBooks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return FEATURED_BOOKS.filter((book) => {
      const matchesCategory =
        activeCategory === 'All' || book.category === activeCategory;
      const matchesQuery =
        !query ||
        book.title.toLowerCase().includes(query) ||
        book.author.toLowerCase().includes(query) ||
        book.courseCode.toLowerCase().includes(query) ||
        book.category.toLowerCase().includes(query);
      return matchesCategory && matchesQuery;
    });
  }, [searchQuery, activeCategory]);

  return (
    <div className="landing-page">
      <Navbar onActionClick={handleAuthAction} onNavigate={onNavigate} />

      <main>
        <HeroSection
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSearchSubmit={scrollToBrowse}
          onTagClick={handleTagClick}
        />

        <FeaturedBooks
          books={filteredBooks}
          activeCategory={activeCategory}
          onSelectCategory={setActiveCategory}
          searchQuery={searchQuery}
          onResetFilters={handleResetFilters}
          onRequestBook={handleRequestBook}
          onBrowseAll={onNavigate ? () => onNavigate('/books') : undefined}
        />

        <CategoriesSection onSelectCategory={handleCategoryFromGrid} />

        <HowItWorks onActionClick={handleAuthAction} />
      </main>

      <Footer onActionClick={handleAuthAction} onNavigate={onNavigate} />

      {toastMessage && (
        <div className="bl-toast" role="status" aria-live="polite">
          <span className="bl-toast__dot" aria-hidden="true" />
          <span>{toastMessage}</span>
          <button
            type="button"
            className="bl-toast__close"
            aria-label="Dismiss notification"
            onClick={() => setToastMessage('')}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}

export default LandingPage;
