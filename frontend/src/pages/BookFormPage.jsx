import React, { useEffect, useState } from 'react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import {
  BOOK_CATEGORIES,
  BOOK_CONDITIONS,
  EXCHANGE_TYPES,
} from '../constants/bookOptions';
import { createBook, fetchBookById, updateBook } from '../services/bookService';
import { useAuth } from '../context/AuthContext';
import './BookFormPage.css';

const INITIAL_FORM = {
  title: '',
  author: '',
  isbn: '',
  category: 'Computer Science',
  course_code: '',
  description: '',
  condition: 'Like New',
  exchange_type: 'Sell',
  price: '',
  campus: '',
};

function BookFormPage({ bookId = null, onNavigate }) {
  const isEditMode = Boolean(bookId);
  const { user, isAuthenticated, authLoading } = useAuth();
  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [statusAlert, setStatusAlert] = useState(null);
  const [loadingBook, setLoadingBook] = useState(isEditMode);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isEditMode || authLoading || !isAuthenticated) {
      return;
    }

    let active = true;

    async function loadExistingBook() {
      setLoadingBook(true);
      setStatusAlert(null);
      try {
        const data = await fetchBookById(bookId);
        const existing = data?.book;
        if (!active || !existing) return;

        if (user?.id && existing.owner_id !== user.id) {
          setPermissionDenied(true);
        }

        setForm({
          title: existing.title || '',
          author: existing.author || '',
          isbn: existing.isbn || '',
          category: existing.category || 'Computer Science',
          course_code: existing.course_code || '',
          description: existing.description || '',
          condition: existing.condition || 'Like New',
          exchange_type: existing.exchange_type || 'Sell',
          price:
            existing.price !== null && existing.price !== undefined
              ? String(existing.price)
              : '',
          campus: existing.campus || '',
        });
      } catch (err) {
        if (active) {
          setStatusAlert({
            type: 'error',
            message: err.message || 'Unable to load book listing.',
          });
        }
      } finally {
        if (active) {
          setLoadingBook(false);
        }
      }
    }

    loadExistingBook();
    return () => {
      active = false;
    };
  }, [bookId, isEditMode, authLoading, isAuthenticated, user]);

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'exchange_type' && value !== 'Sell') {
        next.price = '';
      }
      return next;
    });
  };

  const validateClient = () => {
    const errors = {};
    if (!form.title.trim() || form.title.trim().length < 2) {
      errors.title = 'Book title must be at least 2 characters.';
    }
    if (!form.author.trim() || form.author.trim().length < 2) {
      errors.author = 'Author name must be at least 2 characters.';
    }
    if (form.isbn.trim()) {
      const digits = form.isbn.trim().replace(/[-\s]/g, '');
      if (digits.length !== 10 && digits.length !== 13) {
        errors.isbn = 'ISBN must be 10 or 13 characters (digits/X).';
      }
    }
    if (!form.course_code.trim() || form.course_code.trim().length < 2) {
      errors.course_code = 'Course code is required (e.g. CS 301).';
    }
    if (!form.description.trim() || form.description.trim().length < 10) {
      errors.description = 'Description must be at least 10 characters.';
    }
    if (form.exchange_type === 'Sell') {
      const parsed = Number(form.price);
      if (!form.price || Number.isNaN(parsed) || parsed <= 0) {
        errors.price = 'Enter a valid sale price greater than 0.';
      }
    }
    if (!form.campus.trim() || form.campus.trim().length < 2) {
      errors.campus = 'Campus / meetup location is required.';
    }
    return errors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatusAlert(null);

    const clientErrors = validateClient();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    const payload = {
      title: form.title.trim(),
      author: form.author.trim(),
      isbn: form.isbn.trim(),
      category: form.category,
      course_code: form.course_code.trim(),
      description: form.description.trim(),
      condition: form.condition,
      exchange_type: form.exchange_type,
      price: form.exchange_type === 'Sell' ? Number(form.price) : null,
      campus: form.campus.trim(),
    };

    try {
      const result = isEditMode
        ? await updateBook(bookId, payload)
        : await createBook(payload);

      const savedId = result?.book?.id || bookId;
      setStatusAlert({
        type: 'success',
        message: isEditMode
          ? 'Book listing updated successfully! Redirecting...'
          : 'Book listed in BookLoopDB! Redirecting...',
      });

      window.setTimeout(() => {
        onNavigate(`/books/${savedId}`);
      }, 750);
    } catch (err) {
      setFieldErrors(err.errors || {});
      setStatusAlert({
        type: 'error',
        message: err.message || 'Unable to save book listing.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="book-form-page">
      <Navbar onNavigate={onNavigate} />

      <main className="book-form-main">
        <div className="container book-form-container">
          <button
            type="button"
            className="book-form-back"
            onClick={() => onNavigate(isEditMode ? `/books/${bookId}` : '/books')}
          >
            ← {isEditMode ? 'Back to Book Details' : 'Back to Browse Books'}
          </button>

          {!authLoading && !isAuthenticated ? (
            <div className="book-form-guard">
              <Badge tone="orange">Student Sign-In Required</Badge>
              <h1>Sign in to list or manage textbooks</h1>
              <p>
                Only signed-in BookLoop students can post new books or update
                their own campus listings.
              </p>
              <div className="book-form-guard__actions">
                <Button variant="primary" size="lg" onClick={() => onNavigate('/login')}>
                  Login to Continue
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => onNavigate('/register')}
                >
                  Create Free Account
                </Button>
              </div>
            </div>
          ) : loadingBook || authLoading ? (
            <div className="book-form-guard">
              <p>Loading book form...</p>
            </div>
          ) : permissionDenied ? (
            <div className="book-form-guard">
              <Badge tone="orange">Permission Required</Badge>
              <h1>You can only edit your own listings</h1>
              <p>This book listing belongs to another student account.</p>
              <Button variant="navy" size="md" onClick={() => onNavigate('/books')}>
                Back to Browse Books
              </Button>
            </div>
          ) : (
            <section className="book-form-card">
              <div className="book-form-card__header">
                <Badge tone="orange">
                  {isEditMode ? 'Edit Textbook Listing' : 'New Textbook Listing'}
                </Badge>
                <h1>{isEditMode ? 'Update Book Details' : 'Add a Book to BookLoop'}</h1>
                <p>
                  Share accurate course and condition details so peers on campus can
                  find your textbook quickly.
                </p>
              </div>

              {statusAlert && (
                <div
                  className={`book-form-alert book-form-alert--${statusAlert.type}`}
                  role="alert"
                >
                  {statusAlert.message}
                </div>
              )}

              <form className="book-form" onSubmit={handleSubmit} noValidate>
                <div className="book-form__grid">
                  <div className="book-field book-field--full">
                    <label htmlFor="book-title">Book Title *</label>
                    <input
                      id="book-title"
                      type="text"
                      className={fieldErrors.title ? 'has-error' : ''}
                      placeholder="e.g. Introduction to Algorithms (4th Edition)"
                      value={form.title}
                      onChange={handleChange('title')}
                    />
                    {fieldErrors.title && (
                      <span className="book-field__error">{fieldErrors.title}</span>
                    )}
                  </div>

                  <div className="book-field">
                    <label htmlFor="book-author">Author(s) *</label>
                    <input
                      id="book-author"
                      type="text"
                      className={fieldErrors.author ? 'has-error' : ''}
                      placeholder="e.g. Thomas H. Cormen"
                      value={form.author}
                      onChange={handleChange('author')}
                    />
                    {fieldErrors.author && (
                      <span className="book-field__error">{fieldErrors.author}</span>
                    )}
                  </div>

                  <div className="book-field">
                    <label htmlFor="book-isbn">ISBN (Optional)</label>
                    <input
                      id="book-isbn"
                      type="text"
                      className={fieldErrors.isbn ? 'has-error' : ''}
                      placeholder="e.g. 978-0262046305"
                      value={form.isbn}
                      onChange={handleChange('isbn')}
                    />
                    {fieldErrors.isbn && (
                      <span className="book-field__error">{fieldErrors.isbn}</span>
                    )}
                  </div>

                  <div className="book-field">
                    <label htmlFor="book-category">Subject / Category *</label>
                    <select
                      id="book-category"
                      className={fieldErrors.category ? 'has-error' : ''}
                      value={form.category}
                      onChange={handleChange('category')}
                    >
                      {BOOK_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.category && (
                      <span className="book-field__error">{fieldErrors.category}</span>
                    )}
                  </div>

                  <div className="book-field">
                    <label htmlFor="book-course">Course Code *</label>
                    <input
                      id="book-course"
                      type="text"
                      className={fieldErrors.course_code ? 'has-error' : ''}
                      placeholder="e.g. CS 301"
                      value={form.course_code}
                      onChange={handleChange('course_code')}
                    />
                    {fieldErrors.course_code && (
                      <span className="book-field__error">
                        {fieldErrors.course_code}
                      </span>
                    )}
                  </div>

                  <div className="book-field">
                    <label htmlFor="book-condition">Book Condition *</label>
                    <select
                      id="book-condition"
                      className={fieldErrors.condition ? 'has-error' : ''}
                      value={form.condition}
                      onChange={handleChange('condition')}
                    >
                      {BOOK_CONDITIONS.map((cond) => (
                        <option key={cond} value={cond}>
                          {cond}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.condition && (
                      <span className="book-field__error">{fieldErrors.condition}</span>
                    )}
                  </div>

                  <div className="book-field">
                    <label htmlFor="book-exchange">Exchange Type *</label>
                    <select
                      id="book-exchange"
                      className={fieldErrors.exchange_type ? 'has-error' : ''}
                      value={form.exchange_type}
                      onChange={handleChange('exchange_type')}
                    >
                      {EXCHANGE_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.exchange_type && (
                      <span className="book-field__error">
                        {fieldErrors.exchange_type}
                      </span>
                    )}
                  </div>

                  <div className="book-field">
                    <label htmlFor="book-price">
                      {form.exchange_type === 'Sell'
                        ? 'Price (USD) *'
                        : 'Price (Not required)'}
                    </label>
                    <input
                      id="book-price"
                      type="number"
                      min="0.01"
                      step="0.01"
                      disabled={form.exchange_type !== 'Sell'}
                      className={fieldErrors.price ? 'has-error' : ''}
                      placeholder={
                        form.exchange_type === 'Sell'
                          ? 'e.g. 25.00'
                          : 'Disabled for Exchange / Free'
                      }
                      value={form.price}
                      onChange={handleChange('price')}
                    />
                    {fieldErrors.price && (
                      <span className="book-field__error">{fieldErrors.price}</span>
                    )}
                  </div>

                  <div className="book-field">
                    <label htmlFor="book-campus">Campus / Meetup Location *</label>
                    <input
                      id="book-campus"
                      type="text"
                      className={fieldErrors.campus ? 'has-error' : ''}
                      placeholder="e.g. Main Library Atrium"
                      value={form.campus}
                      onChange={handleChange('campus')}
                    />
                    {fieldErrors.campus && (
                      <span className="book-field__error">{fieldErrors.campus}</span>
                    )}
                  </div>

                  <div className="book-field book-field--full">
                    <label htmlFor="book-description">Description *</label>
                    <textarea
                      id="book-description"
                      rows="4"
                      className={fieldErrors.description ? 'has-error' : ''}
                      placeholder="Describe edition, highlights/notes, wear, and preferred swap books or meetup hours..."
                      value={form.description}
                      onChange={handleChange('description')}
                    />
                    {fieldErrors.description && (
                      <span className="book-field__error">
                        {fieldErrors.description}
                      </span>
                    )}
                  </div>
                </div>

                <div className="book-form__actions">
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={() => onNavigate(isEditMode ? `/books/${bookId}` : '/books')}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    disabled={submitting}
                  >
                    {submitting
                      ? isEditMode
                        ? 'Saving Changes...'
                        : 'Publishing Book...'
                      : isEditMode
                        ? 'Save Changes'
                        : 'Publish Book Listing'}
                  </Button>
                </div>
              </form>
            </section>
          )}
        </div>
      </main>

      <Footer onNavigate={onNavigate} />
    </div>
  );
}

export default BookFormPage;
