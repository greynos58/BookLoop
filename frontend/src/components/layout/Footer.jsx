import React from 'react';
import './Footer.css';

function Footer({ onActionClick, onNavigate }) {
  const year = new Date().getFullYear();

  const handleSectionLink = (event, hash) => {
    if (onNavigate && window.location.pathname !== '/') {
      event.preventDefault();
      onNavigate('/', hash);
    }
  };

  const handleRouteLink = (event, path) => {
    if (onNavigate) {
      event.preventDefault();
      onNavigate(path);
    }
  };

  const handleAuthAction = (mode) => {
    if (onNavigate) {
      onNavigate(mode === 'login' ? '/login' : '/register');
      return;
    }
    if (onActionClick) {
      onActionClick(mode);
    }
  };

  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div className="footer__brand-col">
          <a
            href="#home"
            className="footer__brand"
            onClick={(e) => handleSectionLink(e, '#home')}
          >
            <span className="footer__logo-mark" aria-hidden="true">
              <svg width="32" height="32" viewBox="0 0 64 64" fill="none">
                <rect width="64" height="64" rx="16" fill="#162A4A" />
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
            <span className="footer__brand-name">
              Book<span>Loop</span>
            </span>
          </a>
          <p className="footer__tagline">
            The student-first book exchange network helping campuses share textbooks,
            slash semester costs, and give every edition a second life.
          </p>
          <div className="footer__pill">Built for Campus Communities</div>
        </div>

        <div className="footer__col">
          <h4 className="footer__heading">Platform</h4>
          <ul className="footer__list">
            <li>
              <a href="#home" onClick={(e) => handleSectionLink(e, '#home')}>
                Home
              </a>
            </li>
            <li>
              <a
                href="/books"
                onClick={(e) => handleRouteLink(e, '/books')}
              >
                Browse Books
              </a>
            </li>
            <li>
              <a
                href="#categories"
                onClick={(e) => handleSectionLink(e, '#categories')}
              >
                Categories
              </a>
            </li>
            <li>
              <a
                href="#how-it-works"
                onClick={(e) => handleSectionLink(e, '#how-it-works')}
              >
                How It Works
              </a>
            </li>
          </ul>
        </div>

        <div className="footer__col">
          <h4 className="footer__heading">Popular Subjects</h4>
          <ul className="footer__list">
            <li>
              <a
                href="#browse-books"
                onClick={(e) => handleSectionLink(e, '#browse-books')}
              >
                Computer Science
              </a>
            </li>
            <li>
              <a
                href="#browse-books"
                onClick={(e) => handleSectionLink(e, '#browse-books')}
              >
                Engineering &amp; Math
              </a>
            </li>
            <li>
              <a
                href="#browse-books"
                onClick={(e) => handleSectionLink(e, '#browse-books')}
              >
                Business &amp; Finance
              </a>
            </li>
            <li>
              <a
                href="#browse-books"
                onClick={(e) => handleSectionLink(e, '#browse-books')}
              >
                Medicine &amp; Biology
              </a>
            </li>
          </ul>
        </div>

        <div className="footer__col">
          <h4 className="footer__heading">Student Account</h4>
          <ul className="footer__list">
            <li>
              <button
                type="button"
                className="footer__text-btn"
                onClick={() => handleAuthAction('login')}
              >
                Student Login
              </button>
            </li>
            <li>
              <button
                type="button"
                className="footer__text-btn"
                onClick={() => handleAuthAction('register')}
              >
                Create Free Account
              </button>
            </li>
            <li>
              <a
                href="/requests"
                onClick={(e) => handleRouteLink(e, '/requests')}
              >
                My Requests
              </a>
            </li>
            <li>
              <a
                href="#how-it-works"
                onClick={(e) => handleSectionLink(e, '#how-it-works')}
              >
                Campus Safety Tips
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="footer__bottom">
        <div className="container footer__bottom-inner">
          <p>&copy; {year} BookLoop. Student Book Exchange Platform.</p>
          <p className="footer__made">Reuse. Read. Repeat.</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
