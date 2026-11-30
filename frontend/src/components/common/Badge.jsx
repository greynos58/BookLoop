import React from 'react';
import './Badge.css';

function Badge({ children, tone = 'cream', className = '' }) {
  return (
    <span className={`bl-badge bl-badge--${tone} ${className}`.trim()}>
      {children}
    </span>
  );
}

export default Badge;
