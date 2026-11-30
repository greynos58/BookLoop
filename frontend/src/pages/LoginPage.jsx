import React, { useState } from 'react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import './AuthPages.css';

function LoginPage({ onNavigate }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [statusAlert, setStatusAlert] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const validateForm = () => {
    const errors = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      errors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }
    if (!password) {
      errors.password = 'Password is required.';
    }
    return errors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatusAlert(null);

    const clientErrors = validateForm();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const result = await login({ email: email.trim(), password });
      setStatusAlert({
        type: 'success',
        message: `Welcome back, ${result.user.full_name}! Redirecting to BookLoop...`,
      });
      window.setTimeout(() => {
        onNavigate('/');
      }, 900);
    } catch (err) {
      setFieldErrors(err.errors || {});
      setStatusAlert({
        type: 'error',
        message: err.message || 'Unable to log in. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <Navbar onNavigate={onNavigate} />

      <main className="auth-main">
        <div className="container">
          <div className="auth-shell">
            <aside className="auth-aside">
              <div>
                <span className="auth-aside__badge">BookLoop Student Portal</span>
                <h1 className="auth-aside__title">
                  Welcome back to your <span>campus shelf</span>.
                </h1>
                <p className="auth-aside__desc">
                  Sign in to browse verified student listings, track exchange
                  requests, and swap textbooks right on campus.
                </p>

                <ul className="auth-aside__list">
                  <li className="auth-aside__item">
                    <span className="auth-aside__check" aria-hidden="true">✓</span>
                    <span>Save up to 85% compared to campus bookstore prices</span>
                  </li>
                  <li className="auth-aside__item">
                    <span className="auth-aside__check" aria-hidden="true">✓</span>
                    <span>Direct peer-to-peer handoffs with zero shipping fees</span>
                  </li>
                  <li className="auth-aside__item">
                    <span className="auth-aside__check" aria-hidden="true">✓</span>
                    <span>Protected session cookies &amp; encrypted credentials</span>
                  </li>
                </ul>
              </div>

              <div className="auth-aside__note">
                <strong>Tip:</strong> New to BookLoop? Create a free student
                account in under 30 seconds.
              </div>
            </aside>

            <section className="auth-card" aria-label="Student login form">
              <button
                type="button"
                className="auth-card__back"
                onClick={() => onNavigate('/')}
              >
                ← Back to Home
              </button>

              <h2 className="auth-card__title">Student Login</h2>
              <p className="auth-card__subtitle">
                Enter your email and password to access your BookLoop account.
              </p>

              {statusAlert && (
                <div
                  className={`auth-alert auth-alert--${statusAlert.type}`}
                  role="alert"
                >
                  <span>{statusAlert.message}</span>
                </div>
              )}

              <form className="auth-form" onSubmit={handleSubmit} noValidate>
                <div className="auth-field">
                  <label htmlFor="login-email" className="auth-field__label">
                    Email Address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    className={`auth-input ${fieldErrors.email ? 'has-error' : ''}`}
                    placeholder="student@university.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  {fieldErrors.email && (
                    <span className="auth-field__error">{fieldErrors.email}</span>
                  )}
                </div>

                <div className="auth-field">
                  <label htmlFor="login-password" className="auth-field__label">
                    Password
                  </label>
                  <div className="auth-input-wrap">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      className={`auth-input auth-input--with-toggle ${
                        fieldErrors.password ? 'has-error' : ''
                      }`}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="auth-toggle-pw"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <span className="auth-field__error">{fieldErrors.password}</span>
                  )}
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="auth-submit"
                  disabled={submitting}
                >
                  {submitting ? 'Signing In...' : 'Login to BookLoop'}
                </Button>
              </form>

              <p className="auth-switch">
                Don&apos;t have an account yet?
                <button
                  type="button"
                  className="auth-switch__link"
                  onClick={() => onNavigate('/register')}
                >
                  Create Free Account
                </button>
              </p>
            </section>
          </div>
        </div>
      </main>

      <Footer onNavigate={onNavigate} />
    </div>
  );
}

export default LoginPage;
