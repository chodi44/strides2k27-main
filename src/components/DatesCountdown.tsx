import React, { useEffect, useState } from 'react';
import { Calendar, CalendarPlus, Clock, ExternalLink, MapPin, Navigation } from 'lucide-react';
import { useFestival } from '../context/FestivalContext';
import { isValidHttpUrl } from '../lib/validators';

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
      className="section-pad"
      aria-labelledby="dates-heading"
      style={{
        background: 'radial-gradient(circle at 50% 0%, rgba(212, 175, 55, 0.08), transparent 60%), var(--bg-obsidian)',
        borderTop: '1px solid rgba(212, 175, 55, 0.14)',
      }}
    >
      <div className="container">
        <p className="section-eyebrow">Schedule &amp; Venue</p>
        <h2 id="dates-heading" className="section-title">
          Dates, Inauguration &amp; Location
        </h2>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '1.25rem',
            marginTop: '2.25rem',
          }}
        >
          <div
            style={{
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '14px',
              padding: '1.75rem',
            }}
          >
            <Calendar size={22} color="#e0912a" aria-hidden="true" />
            <h3
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '0.85rem',
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: 'var(--ivory-dim)',
                margin: '1rem 0 0.4rem',
              }}
            >
              Festival Dates
            </h3>
            <p style={{ fontSize: '1.35rem', fontWeight: 600, margin: 0, color: 'var(--ivory)' }}>
              {festivalInfo.dates_label}
            </p>
          </div>

          <div
            style={{
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '14px',
              padding: '1.75rem',
            }}
          >
            <Clock size={22} color="#e0912a" aria-hidden="true" />
            <h3
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '0.85rem',
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: 'var(--ivory-dim)',
                margin: '1rem 0 0.4rem',
              }}
            >
              Planned Inauguration
            </h3>
            <p style={{ fontSize: '1.15rem', fontWeight: 600, margin: '0 0 0.85rem', color: 'var(--ivory)' }}>
              8 January 2027, 9:00 AM IST
            </p>
            <button
              type="button"
              className="btn-ghost"
              onClick={handleDownloadIcs}
              style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }}
            >
              <CalendarPlus size={15} aria-hidden="true" />
              <span>Add to Calendar</span>
            </button>
          </div>

          <div
            style={{
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '14px',
              padding: '1.75rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '0.85rem',
            }}
          >
            <div>
              <MapPin size={22} color="#e0912a" aria-hidden="true" />
              <h3
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: '0.85rem',
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  color: 'var(--ivory-dim)',
                  margin: '1rem 0 0.4rem',
                }}
              >
                Getting to Campus
              </h3>
              <p style={{ fontSize: '1.02rem', fontWeight: 500, margin: 0, color: 'var(--ivory)' }}>
                {festivalInfo.university_name}, {festivalInfo.location}
              </p>
              {festivalInfo.entrance_parking_notes?.trim() ? (
                <p
                  style={{
                    fontSize: '0.88rem',
                    lineHeight: 1.5,
                    color: 'var(--ivory-muted)',
                    margin: '0.65rem 0 0',
                  }}
                >
                  <Navigation
                    size={13}
                    aria-hidden="true"
                    style={{ verticalAlign: '-2px', marginRight: '0.35rem', color: '#e0912a' }}
                  />
                  {festivalInfo.entrance_parking_notes.trim()}
                </p>
              ) : (
                <p
                  style={{
                    fontSize: '0.84rem',
                    lineHeight: 1.45,
                    color: 'var(--ivory-dim)',
                    margin: '0.55rem 0 0',
                  }}
                >
                  Gate entry &amp; parking instructions will appear here once confirmed by organisers.
                </p>
              )}
            </div>

            <div>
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
                className="btn-ghost"
                style={{ padding: '0.5rem 1rem', fontSize: '0.8rem', display: 'inline-flex' }}
              >
                <MapPin size={14} aria-hidden="true" />
                <span>Open in Maps</span>
                <span className="sr-only"> (opens in a new window)</span>
                <ExternalLink size={13} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        <div
          aria-live="polite"
          style={{
            marginTop: '2rem',
            background: 'linear-gradient(135deg, rgba(212, 175, 55, 0.08), rgba(13, 13, 18, 0.95))',
            border: '1px solid var(--border-strong)',
            borderRadius: '16px',
            padding: 'clamp(1.5rem, 3vw, 2.5rem)',
            textAlign: 'center',
          }}
        >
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
              <p
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: '0.82rem',
                  letterSpacing: '0.2em',
                  textTransform: 'uppercase',
                  color: 'var(--amber-accent)',
                  margin: '0 0 1.25rem',
                }}
              >
                Countdown to Inauguration (IST)
              </p>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, minmax(64px, 140px))',
                  justifyContent: 'center',
                  gap: 'clamp(0.6rem, 2vw, 1.5rem)',
                }}
              >
                {[
                  { label: 'Days', value: String(countdown.days) },
                  { label: 'Hours', value: pad2(countdown.hours) },
                  { label: 'Minutes', value: pad2(countdown.minutes) },
                  { label: 'Seconds', value: pad2(countdown.seconds) },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    style={{
                      background: 'rgba(25, 27, 32, 0.9)',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      borderRadius: '12px',
                      padding: '1rem 0.5rem',
                    }}
                  >
                    <div
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontSize: 'clamp(1.75rem, 4vw, 2.9rem)',
                        fontWeight: 700,
                        color: 'var(--gold-bright)',
                        lineHeight: 1.05,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {unit.value}
                    </div>
                    <div
                      style={{
                        fontFamily: 'var(--font-heading)',
                        fontSize: '0.75rem',
                        letterSpacing: '0.14em',
                        textTransform: 'uppercase',
                        color: 'var(--ivory-dim)',
                        marginTop: '0.4rem',
                      }}
                    >
                      {unit.label}
                    </div>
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
