import React, { useState } from 'react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import './AuthPages.css';

function RegisterPage({ onNavigate }) {
  const { register } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [university, setUniversity] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [statusAlert, setStatusAlert] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const validateForm = () => {
    const errors = {};
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || trimmedName.length < 2) {
      errors.full_name = 'Full name must be at least 2 characters.';
    }
    if (!trimmedEmail) {
      errors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      errors.password = 'Password must contain at least one letter and one number.';
    }

    if (confirmPassword !== password) {
      errors.confirmPassword = 'Passwords do not match.';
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
      const result = await register({
        fullName: fullName.trim(),
        email: email.trim(),
        university: university.trim(),
        password,
      });
      setStatusAlert({
        type: 'success',
        message: `Account created for ${result.user.full_name}! Redirecting to BookLoop...`,
      });
      window.setTimeout(() => {
        onNavigate('/');
      }, 950);
    } catch (err) {
      setFieldErrors(err.errors || {});
      setStatusAlert({
        type: 'error',
        message: err.message || 'Registration failed. Please review your details.',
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
                <span className="auth-aside__badge">Join BookLoop Free</span>
                <h1 className="auth-aside__title">
                  Give your textbooks a <span>second life</span>.
                </h1>
                <p className="auth-aside__desc">
                  Create your student profile to list finished semester books,
                  connect with peers in your courses, and cut textbook spending.
                </p>

                <ul className="auth-aside__list">
                  <li className="auth-aside__item">
                    <span className="auth-aside__check" aria-hidden="true">✓</span>
                    <span>List textbooks for swap, lending, or resale in 60 seconds</span>
                  </li>
                  <li className="auth-aside__item">
                    <span className="auth-aside__check" aria-hidden="true">✓</span>
                    <span>Duplicate email checks &amp; bcrypt-hashed passwords</span>
                  </li>
                  <li className="auth-aside__item">
                    <span className="auth-aside__check" aria-hidden="true">✓</span>
                    <span>40+ campus hubs already trading every semester</span>
                  </li>
                </ul>
              </div>

              <div className="auth-aside__note">
                <strong>Privacy First:</strong> Your password is encrypted before
                storage and never stored in plaintext.
              </div>
            </aside>

            <section className="auth-card" aria-label="Student registration form">
              <button
                type="button"
                className="auth-card__back"
                onClick={() => onNavigate('/')}
              >
                ← Back to Home
              </button>

              <h2 className="auth-card__title">Create Student Account</h2>
              <p className="auth-card__subtitle">
                Start swapping and saving on textbooks across your campus.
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
                  <label htmlFor="reg-name" className="auth-field__label">
                    Full Name
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    autoComplete="name"
                    className={`auth-input ${fieldErrors.full_name ? 'has-error' : ''}`}
                    placeholder="e.g. Aarav Patel"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                  {fieldErrors.full_name && (
                    <span className="auth-field__error">{fieldErrors.full_name}</span>
                  )}
                </div>

                <div className="auth-field">
                  <label htmlFor="reg-email" className="auth-field__label">
                    Email Address
                  </label>
                  <input
                    id="reg-email"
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
                  <div className="auth-field__label-row">
                    <label htmlFor="reg-university" className="auth-field__label">
                      University / Campus
                    </label>
                    <span className="auth-field__optional">Optional</span>
                  </div>
                  <input
                    id="reg-university"
                    type="text"
                    autoComplete="organization"
                    className={`auth-input ${fieldErrors.university ? 'has-error' : ''}`}
                    placeholder="e.g. State University"
                    value={university}
                    onChange={(e) => setUniversity(e.target.value)}
                  />
                  {fieldErrors.university && (
                    <span className="auth-field__error">{fieldErrors.university}</span>
                  )}
                </div>

                <div className="auth-field">
                  <label htmlFor="reg-password" className="auth-field__label">
                    Password
                  </label>
                  <div className="auth-input-wrap">
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      className={`auth-input auth-input--with-toggle ${
                        fieldErrors.password ? 'has-error' : ''
                      }`}
                      placeholder="At least 8 characters"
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
                  {fieldErrors.password ? (
                    <span className="auth-field__error">{fieldErrors.password}</span>
                  ) : (
                    <span className="auth-field__hint">
                      Minimum 8 characters, including at least 1 letter and 1 number.
                    </span>
                  )}
                </div>

                <div className="auth-field">
                  <label htmlFor="reg-confirm" className="auth-field__label">
                    Confirm Password
                  </label>
                  <input
                    id="reg-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    className={`auth-input ${
                      fieldErrors.confirmPassword ? 'has-error' : ''
                    }`}
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                  {fieldErrors.confirmPassword && (
                    <span className="auth-field__error">
                      {fieldErrors.confirmPassword}
                    </span>
                  )}
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="auth-submit"
                  disabled={submitting}
                >
                  {submitting ? 'Creating Account...' : 'Create Free Account'}
                </Button>
              </form>

              <p className="auth-switch">
                Already have a BookLoop account?
                <button
                  type="button"
                  className="auth-switch__link"
                  onClick={() => onNavigate('/login')}
                >
                  Login here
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

export default RegisterPage;
