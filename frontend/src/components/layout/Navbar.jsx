import React, { useState } from 'react';
import Button from '../common/Button';
import { useAuth } from '../../context/AuthContext';
import './Navbar.css';

function Navbar({ onActionClick, onNavigate }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();

  const handleSectionLink = (event, hash) => {
    setMenuOpen(false);
    if (onNavigate && window.location.pathname !== '/') {
      event.preventDefault();
      onNavigate('/', hash);
    }
  };

  const handleRouteLink = (event, path) => {
    setMenuOpen(false);
    if (onNavigate) {
      event.preventDefault();
      onNavigate(path);
    }
  };

  const handleAuthAction = (mode) => {
    setMenuOpen(false);
    if (onNavigate) {
      onNavigate(mode === 'login' ? '/login' : '/register');
      return;
    }
    if (onActionClick) {
      onActionClick(mode);
    }
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    if (onNavigate) {
      onNavigate('/');
    }
  };

  const firstName = user?.full_name ? user.full_name.split(' ')[0] : 'Student';
  const initials = user?.full_name
    ? user.full_name
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'BL';

  return (
    <header className="navbar">
      <div className="container navbar__inner">
        <a
          href="/"
          className="navbar__brand"
          aria-label="BookLoop Home"
          onClick={(e) => handleRouteLink(e, '/')}
        >
          <span className="navbar__logo-mark" aria-hidden="true">
            <svg width="34" height="34" viewBox="0 0 64 64" fill="none">
              <rect width="64" height="64" rx="16" fill="#0F1E36" />
              <path
                d="M16 21C16 18.7909 17.7909 17 20 17H30C31.1046 17 32 17.8954 32 19V45C32 43.8954 31.1046 43 30 43H20C17.7909 43 16 41.2091 16 39V21Z"
                fill="#FAF7F2"
              />
              <path
                d="M48 21C48 18.7909 46.2091 17 44 17H34C32.8954 17 32 17.8954 32 19V45C32 43.8954 32.8954 43 34 43H44C46.2091 43 48 41.2091 48 39V21Z"
                fill="#FAF7F2"
                fillOpacity="0.88"
              />
              <path
                d="M21 48.5C25.5 52.5 38.5 52.5 43 48.5"
                stroke="#F97316"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <path
                d="M40.5 45.5L44.5 48.5L41.5 52.5"
                stroke="#F97316"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="navbar__brand-text">
            Book<span className="navbar__brand-accent">Loop</span>
          </span>
        </a>

        <nav className="navbar__nav" aria-label="Main navigation">
          <a
            href="/"
            className="navbar__link"
            onClick={(e) => handleRouteLink(e, '/')}
          >
            Home
          </a>
          <a
            href="/books"
            className="navbar__link"
            onClick={(e) => handleRouteLink(e, '/books')}
          >
            Browse Books
          </a>
          <a
            href="#categories"
            className="navbar__link"
            onClick={(e) => handleSectionLink(e, '#categories')}
          >
            Categories
          </a>
          <a
            href="#how-it-works"
            className="navbar__link"
            onClick={(e) => handleSectionLink(e, '#how-it-works')}
          >
            How It Works
          </a>
          {isAuthenticated && (
            <a
              href="/requests"
              className="navbar__link"
              onClick={(e) => handleRouteLink(e, '/requests')}
            >
              My Requests
            </a>
          )}
          {isAuthenticated && user?.role === 'admin' && (
            <a
              href="/admin"
              className="navbar__link navbar__link--admin"
              onClick={(e) => handleRouteLink(e, '/admin')}
            >
              Admin Dashboard
            </a>
          )}
        </nav>

        <div className="navbar__actions">
          {isAuthenticated ? (
            <div className="navbar__user-group">
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setMenuOpen(false);
                  onNavigate && onNavigate('/books/new');
                }}
              >
                + Add Book
              </Button>
              <span className="navbar__user-pill" title={user?.email}>
                <span className="navbar__user-avatar" aria-hidden="true">
                  {initials}
                </span>
                <span>{firstName}</span>
              </span>
              <Button variant="outline" size="sm" onClick={handleLogout}>
                Logout
              </Button>
            </div>
          ) : (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleAuthAction('login')}
              >
                Login
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => handleAuthAction('register')}
              >
                Register
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          className="navbar__toggle"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <span className={`navbar__hamburger ${menuOpen ? 'is-open' : ''}`} />
        </button>
      </div>

      {menuOpen && (
        <div className="navbar__mobile">
          <div className="container navbar__mobile-inner">
            <a
              href="/"
              className="navbar__mobile-link"
              onClick={(e) => handleRouteLink(e, '/')}
            >
              Home
            </a>
            <a
              href="/books"
              className="navbar__mobile-link"
              onClick={(e) => handleRouteLink(e, '/books')}
            >
              Browse Books
            </a>
            <a
              href="#categories"
              className="navbar__mobile-link"
              onClick={(e) => handleSectionLink(e, '#categories')}
            >
              Categories
            </a>
            <a
              href="#how-it-works"
              className="navbar__mobile-link"
              onClick={(e) => handleSectionLink(e, '#how-it-works')}
            >
              How It Works
            </a>
            {isAuthenticated && (
              <a
                href="/requests"
                className="navbar__mobile-link"
                onClick={(e) => handleRouteLink(e, '/requests')}
              >
                My Requests
              </a>
            )}
            {isAuthenticated && user?.role === 'admin' && (
              <a
                href="/admin"
                className="navbar__mobile-link navbar__link--admin"
                onClick={(e) => handleRouteLink(e, '/admin')}
              >
                Admin Dashboard
              </a>
            )}
            {isAuthenticated ? (
              <div className="navbar__mobile-actions">
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => {
                    setMenuOpen(false);
                    onNavigate && onNavigate('/books/new');
                  }}
                >
                  + Add Book
                </Button>
                <Button variant="outline" size="md" onClick={handleLogout}>
                  Logout ({firstName})
                </Button>
              </div>
            ) : (
              <div className="navbar__mobile-actions">
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => handleAuthAction('login')}
                >
                  Login
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => handleAuthAction('register')}
                >
                  Register
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
