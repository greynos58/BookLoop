import React from 'react';
import { HOW_IT_WORKS_STEPS } from '../../constants/landingContent';
import Button from '../common/Button';
import './HowItWorks.css';

function HowItWorks({ onActionClick }) {
  return (
    <section id="how-it-works" className="how-it-works">
      <div className="container">
        <div className="section-header section-header--center">
          <span className="section-eyebrow">Simple 3-Step Exchange</span>
          <h2 className="section-title">How BookLoop Works</h2>
          <p className="section-subtitle">
            Built around campus life so you spend less time hunting for editions
            and less money at the bookstore.
          </p>
        </div>

        <div className="how-it-works__steps">
          {HOW_IT_WORKS_STEPS.map((item) => (
            <div key={item.step} className="step-card">
              <div className="step-card__header">
                <span className="step-card__number">{item.step}</span>
                <span className="step-card__tag">{item.highlight}</span>
              </div>
              <h3 className="step-card__title">{item.title}</h3>
              <p className="step-card__desc">{item.description}</p>
            </div>
          ))}
        </div>

        <div className="how-cta">
          <div className="how-cta__content">
            <span className="how-cta__badge">Join Your Campus Loop</span>
            <h3 className="how-cta__title">
              Ready to turn last semester&apos;s stack into next semester&apos;s savings?
            </h3>
            <p className="how-cta__text">
              Create your free student account in seconds and start listing or
              requesting textbooks on your campus today.
            </p>
          </div>
          <div className="how-cta__actions">
            <Button
              variant="primary"
              size="lg"
              onClick={() => onActionClick && onActionClick('register')}
            >
              Get Started Free
            </Button>
            <Button
              variant="ghost-cream"
              size="lg"
              onClick={() => onActionClick && onActionClick('login')}
            >
              Student Login
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default HowItWorks;
