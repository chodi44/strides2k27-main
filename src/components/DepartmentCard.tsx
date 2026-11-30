import React from 'react';
import { ExternalLink, Clock3 } from 'lucide-react';
import type { Department } from '../types/festival';
import { isValidHttpUrl } from '../lib/validators';
import { DepartmentArtwork } from './DepartmentArtwork';

interface DepartmentCardProps {
  department: Department;
  index: number;
  isCentered?: boolean;
  tiltDeg?: number;
  scale?: number;
  variant?: 'panorama' | 'grid';
}

export const DepartmentCard: React.FC<DepartmentCardProps> = ({
  department,
  index,
  isCentered = false,
  tiltDeg = 0,
  scale = 1,
  variant = 'grid',
}) => {
  const hasValidWebsite = isValidHttpUrl(department.website_url);
  const accent = department.accent_color || '#d4af37';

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
        {department.cover_image_url ? (
          <img
            src={department.cover_image_url}
            alt={`${department.festival_name} cover`}
            loading="lazy"
            className="dept-card__cover-img"
          />
        ) : (
          <div className="dept-card__placeholder" aria-hidden="true">
            <div className="dept-card__placeholder-grid" />
            <DepartmentArtwork id={department.id} accent={accent} />
            <span className="dept-card__placeholder-index">
              {String(index + 1).padStart(2, '0')}
            </span>
          </div>
        )}
        <div className="dept-card__cover-scrim" aria-hidden="true" />

        {department.logo_url ? (
          <div className="dept-card__logo-wrap">
            <img
              src={department.logo_url}
              alt={`${department.festival_name} logo`}
              loading="lazy"
              className="dept-card__logo-img"
            />
          </div>
        ) : (
          <div className="dept-card__track-pill" aria-hidden="true">
            TRACK {String(index + 1).padStart(2, '0')}
          </div>
        )}
      </div>

      <div className="dept-card__body">
        <div className="dept-card__meta">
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
              className="btn-gold dept-card__cta"
            >
              <span>Visit festival</span>
              <ExternalLink size={15} aria-hidden="true" />
            </a>
          ) : (
            <span className="dept-card__coming-soon" aria-label="Website coming soon">
              <Clock3 size={14} aria-hidden="true" />
              <span>Website coming soon</span>
            </span>
          )}
        </div>
      </div>
    </article>
  );
};
