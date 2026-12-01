import React, { useCallback, useEffect, useState } from 'react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import HeroSection from '../components/landing/HeroSection';
import FeaturedBooks from '../components/landing/FeaturedBooks';
import CategoriesSection from '../components/landing/CategoriesSection';
import HowItWorks from '../components/landing/HowItWorks';
import { fetchBooks } from '../services/bookService';
import { useAuth } from '../context/AuthContext';
import './LandingPage.css';

function LandingPage({ onNavigate }) {
  const { user, isAuthenticated } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Debounce live typing so homepage search queries MongoDB cleanly without
  // firing a request on every single keystroke.
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed === appliedSearch) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setAppliedSearch(trimmed);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchQuery, appliedSearch]);

  const loadFeaturedBooks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchBooks({
        q: appliedSearch,
        category: activeCategory,
        availableOnly: false,
      });
      const fetched = Array.isArray(data?.books) ? data.books : [];
      setBooks(fetched);
    } catch (err) {
      setBooks([]);
      setError(err.message || 'Unable to load books from the server.');
    } finally {
      setLoading(false);
    }
  }, [appliedSearch, activeCategory]);

  useEffect(() => {
    loadFeaturedBooks();
  }, [loadFeaturedBooks]);

  const scrollToBrowse = () => {
    const section = document.getElementById('browse-books');
    if (section) {
      section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSearchSubmit = () => {
    setAppliedSearch(searchQuery.trim());
    scrollToBrowse();
  };

  const handleTagClick = (tag) => {
    setActiveCategory('All');
    setSearchQuery(tag);
    setAppliedSearch(tag);
    scrollToBrowse();
  };

  const handleCategoryFromGrid = (categoryShortName) => {
    setActiveCategory(categoryShortName);
    setSearchQuery('');
    setAppliedSearch('');
    scrollToBrowse();
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setAppliedSearch('');
    setActiveCategory('All');
  };

  const handleAuthAction = (mode) => {
    if (onNavigate) {
      onNavigate(mode === 'login' ? '/login' : '/register');
    }
  };

  const handleBrowseAll = () => {
    if (onNavigate) {
      onNavigate('/books');
    }
  };

  const handleListBook = () => {
    if (onNavigate) {
      onNavigate(isAuthenticated ? '/books/new' : '/login');
    }
  };

  return (
    <div className="landing-page">
      <Navbar onActionClick={handleAuthAction} onNavigate={onNavigate} />

      <main>
        <HeroSection
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSearchSubmit={handleSearchSubmit}
          onTagClick={handleTagClick}
        />

        <FeaturedBooks
          books={books}
          loading={loading}
          error={error}
          activeCategory={activeCategory}
          onSelectCategory={setActiveCategory}
          searchQuery={appliedSearch}
          onResetFilters={handleResetFilters}
          onRetry={loadFeaturedBooks}
          onViewDetails={(selected) =>
            onNavigate && onNavigate(`/books/${selected.id}`)
          }
          onBrowseAll={handleBrowseAll}
          onListBook={handleListBook}
          currentUserId={user?.id}
        />

        <CategoriesSection onSelectCategory={handleCategoryFromGrid} />

        <HowItWorks onActionClick={handleAuthAction} />
      </main>

      <Footer onActionClick={handleAuthAction} onNavigate={onNavigate} />
    </div>
  );
}

export default LandingPage;
