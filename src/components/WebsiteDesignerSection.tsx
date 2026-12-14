import React from 'react';
import { ArrowLeft, ArrowUpRight, Code2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import './WebsiteDesignerSection.css';

interface WebsiteDesignerSectionProps {
  standalone?: boolean;
}

export const WebsiteDesignerSection: React.FC<WebsiteDesignerSectionProps> = ({
  standalone = false,
}) => {
  return (
    <section
      id="designer"
      className="designer-section"
      aria-labelledby="designer-heading"
      style={
        standalone
          ? { paddingTop: 'calc(var(--nav-height) + 2.5rem)', minHeight: 'calc(100vh - 180px)' }
          : undefined
      }
    >
      <div className="container">
        <div className="designer-header">
          {standalone && (
            <div style={{ marginBottom: '1.25rem' }}>
              <Link
                to="/"
                className="btn-ghost"
                style={{ padding: '0.45rem 0.95rem', fontSize: '0.82rem' }}
              >
                <ArrowLeft size={15} aria-hidden="true" />
                <span>Back to Home</span>
              </Link>
            </div>
          )}
          <p className="section-eyebrow">Digital Craft &amp; Engineering</p>
          <h2 id="designer-heading" className="section-title" style={{ marginBottom: 0 }}>
            Website Designed By
          </h2>
        </div>

        <article className="designer-card">
          <div className="designer-card__portrait">
            <img
              src="/assets/chodi-praveen-designer.webp"
              alt="Portrait of Chodi Praveen, Lead Web Designer for STRIDES 2K27"
              className="designer-card__img"
              width={540}
              height={720}
              loading="lazy"
              decoding="async"
            />
            <div className="designer-card__scrim" aria-hidden="true" />
          </div>

          <div className="designer-card__body">
            <span className="designer-card__badge">
              <Code2 size={14} aria-hidden="true" />
              <span>Lead Web Designer &amp; Developer</span>
            </span>

            <h3 className="designer-card__name">Chodi Praveen</h3>

            <p className="designer-card__meta">
              B.Tech CSE — AI · Section C · 3rd Year · Pragati University
            </p>

            <p className="designer-card__bio">
              Designed and engineered the official STRIDES 2K27 web experience — uniting the
              interactive 3D stadium runner corridor, unified department festival directory,
              spotlight showcase, and responsive media gallery.
            </p>

            <div className="designer-card__actions">
              <a
                href="https://www.linkedin.com/in/praveen-chodi/"
                target="_blank"
                rel="noopener noreferrer"
                className="designer-card__link"
              >
                <svg
                  width={16}
                  height={16}
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  style={{ color: '#f2d06b', flexShrink: 0 }}
                  aria-hidden="true"
                >
                  <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                </svg>
                <span>Connect on LinkedIn</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
};
