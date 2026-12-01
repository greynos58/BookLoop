export const BOOK_CATEGORIES = [
  'Computer Science',
  'Engineering',
  'Business',
  'Sciences',
  'Humanities',
  'Exam Prep',
  'Mathematics',
  'Other',
];

export const BOOK_CONDITIONS = ['Mint', 'Like New', 'Good', 'Fair'];

export const EXCHANGE_TYPES = ['Sell', 'Exchange', 'Free'];

const CATEGORY_PALETTES = {
  'Computer Science': { bg: '#0F1E36', stripe: '#F97316', text: '#FAF7F2' },
  Engineering: { bg: '#162A4A', stripe: '#FB923C', text: '#FAF7F2' },
  Business: { bg: '#1E3A5F', stripe: '#F97316', text: '#FAF7F2' },
  Sciences: { bg: '#EA580C', stripe: '#0F1E36', text: '#FFFFFF' },
  Humanities: { bg: '#23406E', stripe: '#F97316', text: '#FAF7F2' },
  'Exam Prep': { bg: '#091426', stripe: '#FB923C', text: '#FAF7F2' },
  Mathematics: { bg: '#162A4A', stripe: '#F97316', text: '#FAF7F2' },
  Other: { bg: '#0F1E36', stripe: '#FB923C', text: '#FAF7F2' },
};

export function getBookCoverPalette(book) {
  if (book?.coverPalette) {
    return book.coverPalette;
  }
  return (
    CATEGORY_PALETTES[book?.category] || {
      bg: '#0F1E36',
      stripe: '#F97316',
      text: '#FAF7F2',
    }
  );
}

export function getBookStatusMeta(rawStatus) {
  const status = typeof rawStatus === 'string' && rawStatus.trim()
    ? rawStatus.trim()
    : 'Available';
  const normalized = status.toLowerCase();

  if (normalized === 'available') {
    return {
      label: 'Available',
      tone: 'green',
      isAvailable: true,
    };
  }

  if (normalized === 'reserved') {
    return {
      label: 'Reserved',
      tone: 'amber',
      isAvailable: false,
    };
  }

  return {
    label: status,
    tone: 'muted',
    isAvailable: false,
  };
}
