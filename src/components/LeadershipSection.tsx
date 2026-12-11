import React from 'react';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import './LeadershipSection.css';

interface LeadershipSectionProps {
  standalone?: boolean;
}

interface LeadershipProfile {
  id: string;
  patronTitle?: string;
  name: string;
  role: string;
  photo: string;
  photoPosition: string;
  bio: string;
}

const INSTITUTIONAL_LEADERSHIP: LeadershipProfile[] = [
  {
    id: 'krishna-rao',
    patronTitle: 'Chief Patron',
    name: 'Dr. P. Krishna Rao',
    role: 'Chancellor',
    photo: '/assets/leadership/Dr-P-Krishna-Rao-Chairman.webp',
    photoPosition: 'center 15%',
    bio: 'Dr. P. Krishna Rao serves as Chancellor and chief mentor of the Pragati group of educational institutions. His work focuses on academic quality, institutional development, and student welfare.',
  },
  {
    id: 'haranatha-babu',
    name: 'Mr. M. V. Haranatha Babu',
    role: 'Director (Management)',
    photo: '/assets/leadership/Mr-M-V-Haranatha-Babu-Director-Management.webp',
    photoPosition: 'center 15%',
    bio: 'Mr. M. V. Haranatha Babu supports institutional management and student development. He encourages curiosity, dialogue, and the exchange of ideas as part of the learning experience.',
  },
  {
    id: 'satish',
    name: 'Mr. M. Satish',
    role: 'Vice President',
    photo: '/assets/leadership/Mr-M-Satish-Vice-President.webp',
    photoPosition: 'center 15%',
    bio: 'Mr. M. Satish supports the growth of Pragati Educational Institutions and its student community. His message emphasises education that inspires, shared responsibility, and continued institutional progress.',
  },
  {
    id: 'satyanarayana',
    patronTitle: 'Patron',
    name: 'Dr. K. Satyanarayana',
    role: 'Registrar I/c',
    photo: '/assets/leadership/Dr-K-Satyanarayana-Director-Academics.webp',
    photoPosition: 'center 18%',
    bio: 'Dr. K. Satyanarayana brings teaching, industry, and academic leadership experience to his role. His background includes electrical and electronics engineering, with research interests in power electronic drives and control techniques.',
  },
  {
    id: 'naresh',
    patronTitle: 'Patron',
    name: 'Dr. G. Naresh',
    role: 'Principal',
    photo: '/assets/leadership/Dr-G-Naresh-Principal.webp',
    photoPosition: '56% 18%',
    bio: 'Dr. G. Naresh combines academic leadership with teaching and research in electrical and electronics engineering. His research interests include power systems, evolutionary computing, and energy management.',
  },
];

export const LeadershipSection: React.FC<LeadershipSectionProps> = ({ standalone = false }) => {
  return (
    <section
      id="leadership"
      className="leadership-section section-pad"
      aria-labelledby="leadership-heading"
      style={standalone ? { paddingTop: 'calc(var(--nav-height) + 2.5rem)', minHeight: 'calc(100vh - 180px)' } : undefined}
    >
      <div className="container">
        <div
          className="leadership-header"
          style={{
            maxWidth: 'none',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: '1.25rem',
          }}
        >
          <div style={{ maxWidth: '68ch' }}>
            {standalone && (
              <div style={{ marginBottom: '1.25rem' }}>
                <Link to="/" className="btn-ghost" style={{ padding: '0.45rem 0.95rem', fontSize: '0.82rem' }}>
                  <ArrowLeft size={15} aria-hidden="true" />
                  <span>Back to STRIDES 2K27</span>
                </Link>
              </div>
            )}
            <p className="section-eyebrow">Pragati Institutional Leadership</p>
            {standalone ? (
              <h1 id="leadership-heading" className="section-title">
                Institutional Leadership
              </h1>
            ) : (
              <h2 id="leadership-heading" className="section-title">
                Institutional Leadership
              </h2>
            )}
            <p className="section-lead" style={{ marginBottom: 0 }}>
              Academic and management leadership supporting Pragati’s student community and technical initiatives.
            </p>
          </div>

          {!standalone && (
            <Link to="/leadership" className="btn-ghost">
              <span>View Leadership Page</span>
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          )}
        </div>

        <div className="leadership-grid">
          {INSTITUTIONAL_LEADERSHIP.map((leader) => (
            <article key={leader.id} className="leader-card">
              <div className="leader-card__portrait">
                <img
                  src={leader.photo}
                  alt={`${leader.name}, ${leader.role}`}
                  width={365}
                  height={400}
                  loading="lazy"
                  decoding="async"
                  className="leader-card__img"
                  style={{ objectPosition: leader.photoPosition }}
                />
                <div className="leader-card__scrim" aria-hidden="true" />
              </div>

              <div className="leader-card__body">
                {leader.patronTitle && (
                  <span className="leader-card__patron">{leader.patronTitle}</span>
                )}
                <h3 className="leader-card__name">{leader.name}</h3>
                <span className="leader-card__role">{leader.role}</span>
                <p className="leader-card__bio">{leader.bio}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
