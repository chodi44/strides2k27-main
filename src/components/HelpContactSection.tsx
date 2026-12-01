import React from 'react';
import { Compass, Mail, Phone, UserCheck } from 'lucide-react';
import { useFestival } from '../context/FestivalContext';

export const HelpContactSection: React.FC = () => {
  const { publishedCoordinators, festivalInfo } = useFestival();

  const scrollToDepartments = () => {
    const target = document.getElementById('departments');
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      id="contact"
      className="section-pad"
      aria-labelledby="contact-heading"
      style={{
        background: 'linear-gradient(180deg, #191b20 0%, #15171c 100%)',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
      }}
    >
      <div className="container">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: '1.25rem',
            marginBottom: '2rem',
          }}
        >
          <div>
            <p className="section-eyebrow">Help &amp; Support</p>
            <h2 id="contact-heading" className="section-title" style={{ marginBottom: '0.5rem' }}>
              Help &amp; Contact
            </h2>
            <p className="section-lead" style={{ margin: 0 }}>
              For event-specific questions, contact the respective department.
            </p>
          </div>

          <button type="button" className="btn-ghost" onClick={scrollToDepartments}>
            <Compass size={16} aria-hidden="true" />
            <span>Browse Department Festivals</span>
          </button>
        </div>

        {publishedCoordinators.length > 0 ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
              gap: '1.25rem',
            }}
          >
            {publishedCoordinators.map((person) => (
              <article
                key={person.id}
                style={{
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '14px',
                  padding: '1.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.6rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <UserCheck size={18} color="#e0912a" aria-hidden="true" />
                  <span
                    style={{
                      fontFamily: 'var(--font-heading)',
                      fontSize: '0.74rem',
                      letterSpacing: '0.12em',
                      textTransform: 'uppercase',
                      color: 'var(--gold-bright)',
                    }}
                  >
                    {person.role}
                  </span>
                </div>

                <h3 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 600, color: 'var(--ivory)' }}>
                  {person.name}
                </h3>

                {person.department && (
                  <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ivory-dim)' }}>
                    {person.department}
                  </p>
                )}

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.4rem',
                    marginTop: '0.35rem',
                    fontSize: '0.9rem',
                  }}
                >
                  {person.email && (
                    <a
                      href={`mailto:${person.email}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.45rem',
                        color: 'var(--ivory-muted)',
                        textDecoration: 'none',
                      }}
                    >
                      <Mail size={14} color="#e0912a" aria-hidden="true" />
                      <span>{person.email}</span>
                    </a>
                  )}
                  {person.phone && (
                    <a
                      href={`tel:${person.phone.replace(/[^+\d]/g, '')}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.45rem',
                        color: 'var(--ivory-muted)',
                        textDecoration: 'none',
                      }}
                    >
                      <Phone size={14} color="#e0912a" aria-hidden="true" />
                      <span>{person.phone}</span>
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div
            style={{
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '14px',
              padding: '1.5rem 1.75rem',
              color: 'var(--ivory-muted)',
              fontSize: '0.96rem',
              lineHeight: 1.6,
            }}
          >
            Approved central coordinator contacts for {festivalInfo.university_name} will be
            published here as organisers confirm them. For event rules, schedules, and registration
            support, please reach out directly through each department’s official festival website.
          </div>
        )}
      </div>
    </section>
  );
};
