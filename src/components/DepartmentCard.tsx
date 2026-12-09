import React from 'react';
import { ExternalLink, Clock3 } from 'lucide-react';
import type { Department } from '../types/festival';
import { isValidHttpUrl } from '../lib/validators';
import { getResponsiveImageUrl } from '../lib/cloudinary';
import { DepartmentArtwork } from './DepartmentArtwork';

interface DepartmentCardProps {
  department: Department;
  index: number;
  isCentered?: boolean;
  tiltDeg?: number;
  scale?: number;
  variant?: 'panorama' | 'grid';
}

export const DepartmentCard: React.FC<DepartmentCardProps> = React.memo(({
  department,
  index,
  isCentered = false,
  tiltDeg = 0,
  scale = 1,
  variant = 'grid',
}) => {
  const hasValidWebsite = isValidHttpUrl(department.website_url);
  const accent = department.accent_color || '#d4af37';
  const coverSrc = department.cover_image_url
    ? getResponsiveImageUrl(department.cover_image_url, 720)
    : null;
  const logoSrc = department.logo_url
    ? getResponsiveImageUrl(department.logo_url, 160)
    : null;

  return (
    <article
      className={`dept-card dept-card--${variant} ${isCentered ? 'is-centered' : ''}`}
      style={{
        ['--dept-accent' as string]: accent,
        transform:
          variant === 'panorama'
            ? `perspective(1200px) rotateY(${tiltDeg.toFixed(2)}deg) scale(${scale.toFixed(3)})`
            : undefined,
      }}
      aria-label={`${department.festival_name} — ${department.department_name}`}
    >
      <div className="dept-card__cover">
        {coverSrc ? (
          <img
            src={coverSrc}
            alt={`${department.festival_name} cover`}
            width={400}
            height={208}
            loading="lazy"
            decoding="async"
            className="dept-card__cover-img"
          />
        ) : (
          <div className="dept-card__placeholder" aria-hidden="true">
            <div className="dept-card__placeholder-grid" />
            <DepartmentArtwork id={department.id} accent={accent} />
          </div>
        )}
        <div className="dept-card__cover-scrim" aria-hidden="true" />
        <span className="dept-card__index-chip" aria-hidden="true">
          {String(index + 1).padStart(2, '0')}
        </span>

        {logoSrc && (
          <div className="dept-card__logo-wrap">
            <img
              src={logoSrc}
              alt={`${department.festival_name} logo`}
              width={46}
              height={46}
              loading="lazy"
              decoding="async"
              className="dept-card__logo-img"
            />
          </div>
        )}
      </div>

      <div className="dept-card__body">
        <div className="dept-card__meta">
          <span className="dept-card__dot" aria-hidden="true" />
          <span className="dept-card__badge">Department Festival</span>
        </div>
        <h3 className="dept-card__title">{department.festival_name}</h3>
        <p className="dept-card__dept">{department.department_name}</p>

        <div className="dept-card__actions">
          {hasValidWebsite ? (
            <a
              href={department.website_url!}
              target="_blank"
              rel="noopener noreferrer"
              title="Opens in a new window"
              className="btn-gold dept-card__cta"
            >
              <span>Visit festival</span>
              <span className="sr-only"> (opens in a new window)</span>
              <ExternalLink size={15} aria-hidden="true" />
            </a>
          ) : (
            <span className="dept-card__coming-soon">
              <Clock3 size={14} aria-hidden="true" />
              <span>Website coming soon</span>
            </span>
          )}
        </div>
      </div>
    </article>
  );
});
