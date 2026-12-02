import React, { useEffect, useState } from 'react';
import { Calendar, CalendarPlus, Clock, ExternalLink, MapPin, Navigation } from 'lucide-react';
import { useFestival } from '../context/FestivalContext';
import { isValidHttpUrl } from '../lib/validators';
import './DatesCountdown.css';

interface CountdownParts {
  expired: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function computeCountdown(targetIso: string): CountdownParts {
  const targetMs = new Date(targetIso).getTime();
  if (Number.isNaN(targetMs)) {
    return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const diffMs = targetMs - Date.now();
  if (diffMs <= 0) {
    return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { expired: false, days, hours, minutes, seconds };
}

function pad2(n: number): string {
  return String(Math.max(0, n)).padStart(2, '0');
}

export const DatesCountdown: React.FC = () => {
  const { festivalInfo } = useFestival();
  const [countdown, setCountdown] = useState<CountdownParts>(() =>
    computeCountdown(festivalInfo.inauguration_at)
  );

  const handleDownloadIcs = () => {
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Pragati University//STRIDES 2K27//EN',
      'BEGIN:VEVENT',
      'UID:strides-2k27-inauguration@pragati.edu',
      'DTSTAMP:20261130T000000Z',
      'DTSTART:20270108T033000Z', // 8 Jan 2027 09:00 AM IST (+05:30)
      'DTEND:20270109T123000Z',
      `SUMMARY:${festivalInfo.festival_name} — ${festivalInfo.university_name}`,
      `DESCRIPTION:${festivalInfo.tagline}. Planned inauguration on 8 January 2027, 9:00 AM IST.`,
      `LOCATION:${festivalInfo.university_name}, ${festivalInfo.location}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'strides-2k27.ics';
    a.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    setCountdown(computeCountdown(festivalInfo.inauguration_at));
    const id = window.setInterval(() => {
      setCountdown(computeCountdown(festivalInfo.inauguration_at));
    }, 1000);
    return () => window.clearInterval(id);
  }, [festivalInfo.inauguration_at]);

  return (
    <section
      id="dates"
      className="dates-section section-pad"
      aria-labelledby="dates-heading"
    >
      <div className="container dates-container">
        <div className="dates-header">
          <div>
            <p className="section-eyebrow">Schedule &amp; Venue</p>
            <h2 id="dates-heading" className="section-title" style={{ marginBottom: 0 }}>
              Dates, Inauguration &amp; Location
            </h2>
          </div>

          <div className="dates-header__pill">
            <span className="dates-live-dot" aria-hidden="true" />
            <span>Two Days · Pragati University Campus</span>
          </div>
        </div>

        <div className="dates-cards-grid">
          <article className="dossier-card">
            <div>
              <div className="dossier-card__top">
                <span className="dossier-card__icon-box" aria-hidden="true">
                  <Calendar size={20} />
                </span>
                <span className="dossier-card__code">01 · Schedule</span>
              </div>
              <h3 className="dossier-card__label">Festival Dates</h3>
              <p className="dossier-card__value">{festivalInfo.dates_label}</p>
              <p className="dossier-card__sub">
                Full-day technical symposia, hackathons, exhibitions, and department showcases.
              </p>
            </div>
            <div className="dossier-card__footer">
              <span className="dossier-card__tag">Official Dates</span>
            </div>
          </article>

          <article className="dossier-card">
            <div>
              <div className="dossier-card__top">
                <span className="dossier-card__icon-box" aria-hidden="true">
                  <Clock size={20} />
                </span>
                <span className="dossier-card__code">02 · Ceremony</span>
              </div>
              <h3 className="dossier-card__label">Planned Inauguration</h3>
              <p className="dossier-card__value">8 January 2027</p>
              <p className="dossier-card__sub">Commences 9:00 AM IST · Main Auditorium</p>
            </div>
            <div className="dossier-card__footer">
              <button
                type="button"
                className="btn-ghost dossier-action-btn"
                onClick={handleDownloadIcs}
              >
                <CalendarPlus size={15} aria-hidden="true" />
                <span>Add to Calendar</span>
              </button>
            </div>
          </article>

          <article className="dossier-card">
            <div>
              <div className="dossier-card__top">
                <span className="dossier-card__icon-box" aria-hidden="true">
                  <MapPin size={20} />
                </span>
                <span className="dossier-card__code">03 · Venue</span>
              </div>
              <h3 className="dossier-card__label">Getting to Campus</h3>
              <p className="dossier-card__value dossier-card__value--address">
                {festivalInfo.university_name}, {festivalInfo.location}
              </p>
              {festivalInfo.entrance_parking_notes?.trim() ? (
                <p className="dossier-card__sub">
                  <Navigation
                    size={13}
                    aria-hidden="true"
                    style={{ verticalAlign: '-2px', marginRight: '0.35rem', color: 'var(--gold-bright)' }}
                  />
                  {festivalInfo.entrance_parking_notes.trim()}
                </p>
              ) : (
                <p className="dossier-card__sub">
                  Gate entry &amp; parking instructions will appear here once confirmed by organisers.
                </p>
              )}
            </div>

            <div className="dossier-card__footer">
              <a
                href={
                  isValidHttpUrl(festivalInfo.maps_url)
                    ? festivalInfo.maps_url!
                    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        `${festivalInfo.university_name}, ${festivalInfo.location}`
                      )}`
                }
                target="_blank"
                rel="noopener noreferrer"
                title="Opens in a new window"
                className="btn-ghost dossier-action-btn"
              >
                <MapPin size={14} aria-hidden="true" />
                <span>Open in Maps</span>
                <span className="sr-only"> (opens in a new window)</span>
                <ExternalLink size={13} aria-hidden="true" />
              </a>
            </div>
          </article>
        </div>

        <div aria-live="polite" className="chronometer-panel">
          <span className="chronometer-corner chronometer-corner--tl" aria-hidden="true" />
          <span className="chronometer-corner chronometer-corner--tr" aria-hidden="true" />
          <span className="chronometer-corner chronometer-corner--bl" aria-hidden="true" />
          <span className="chronometer-corner chronometer-corner--br" aria-hidden="true" />

          {countdown.expired ? (
            <div>
              <p
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'clamp(1.25rem, 2.5vw, 1.85rem)',
                  color: 'var(--gold-bright)',
                  margin: '0 0 0.5rem',
                }}
              >
                {festivalInfo.festival_name} Inauguration Time Reached
              </p>
              <p style={{ margin: 0, color: 'var(--ivory-muted)' }}>
                Visit the participating department websites above for live schedules and updates.
              </p>
            </div>
          ) : (
            <div>
              <p className="chronometer-eyebrow">
                <span className="dates-live-dot" aria-hidden="true" />
                <span>Countdown to Inauguration (IST)</span>
              </p>
              <div className="chronometer-grid">
                {[
                  { label: 'Days', value: String(countdown.days) },
                  { label: 'Hours', value: pad2(countdown.hours) },
                  { label: 'Minutes', value: pad2(countdown.minutes) },
                  { label: 'Seconds', value: pad2(countdown.seconds) },
                ].map((unit) => (
                  <div key={unit.label} className="chronometer-tile">
                    <div className="chronometer-digit">{unit.value}</div>
                    <div className="chronometer-unit">{unit.label}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
