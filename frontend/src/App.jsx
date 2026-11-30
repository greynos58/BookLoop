import React, { useCallback, useEffect, useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import BrowseBooksPage from './pages/BrowseBooksPage';
import BookDetailsPage from './pages/BookDetailsPage';
import BookFormPage from './pages/BookFormPage';
import MyRequestsPage from './pages/MyRequestsPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

function getLocationState() {
  return {
    pathname: window.location.pathname || '/',
    search: window.location.search || '',
  };
}

function AppRoutes() {
  const [location, setLocation] = useState(getLocationState);

  useEffect(() => {
    const handlePopState = () => {
      setLocation(getLocationState());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((target, hash = '') => {
    const [rawPath, rawSearch = ''] = target.split('?');
    const pathname = rawPath || '/';
    const search = rawSearch ? `?${rawSearch}` : '';
    const targetUrl = `${pathname}${search}${hash}`;

    window.history.pushState({}, '', targetUrl);
    setLocation({ pathname, search });

    if (hash) {
      window.requestAnimationFrame(() => {
        const element = document.querySelector(hash);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const { pathname, search } = location;

  if (pathname === '/login') {
    return <LoginPage onNavigate={navigate} />;
  }

  if (pathname === '/register') {
    return <RegisterPage onNavigate={navigate} />;
  }

  if (pathname === '/admin') {
    return <AdminDashboardPage onNavigate={navigate} />;
  }

  if (pathname === '/requests') {
    return <MyRequestsPage onNavigate={navigate} />;
  }

  if (pathname === '/books') {
    const params = new URLSearchParams(search);
    const initialCategory = params.get('category') || 'All';
    return (
      <BrowseBooksPage
        onNavigate={navigate}
        initialCategory={initialCategory}
      />
    );
  }

  if (pathname === '/books/new') {
    return <BookFormPage onNavigate={navigate} />;
  }

  const editMatch = pathname.match(/^\/books\/([^/]+)\/edit$/);
  if (editMatch) {
    return <BookFormPage bookId={editMatch[1]} onNavigate={navigate} />;
  }

  const detailMatch = pathname.match(/^\/books\/([^/]+)$/);
  if (detailMatch) {
    return <BookDetailsPage bookId={detailMatch[1]} onNavigate={navigate} />;
  }

  return <LandingPage onNavigate={navigate} />;
}

function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}

export default App;
