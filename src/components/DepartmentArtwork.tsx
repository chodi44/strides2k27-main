import React from 'react';

interface DepartmentArtworkProps {
  id: string;
  accent: string;
}

/**
 * Generates restrained, discipline-specific technical vector artwork
 * as a neutral cover when an official department cover_image_url is not yet uploaded.
 */
export const DepartmentArtwork: React.FC<DepartmentArtworkProps> = ({ id, accent }) => {
  const key = id.toLowerCase();

  if (key.includes('edatum')) {
    // Data Science: scatter plot & regression curve
    return (
      <svg viewBox="0 0 360 180" className="dept-artwork-svg" aria-hidden="true">
        <path
          d="M20 145 Q 110 120, 180 82 T 340 32"
          fill="none"
          stroke={accent}
          strokeWidth="1.6"
          strokeOpacity="0.65"
        />
        {[
          [50, 132],
          [88, 118],
          [122, 126],
          [158, 92],
          [194, 78],
          [232, 68],
          [268, 52],
          [308, 42],
        ].map(([cx, cy], i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={i % 2 === 0 ? 4 : 3}
            fill={accent}
            fillOpacity="0.55"
          />
        ))}
      </svg>
    );
  }

  if (key.includes('artifact') || key.includes('ebhigna')) {
    // AI / ML: layered neural network nodes
    const layers = [
      [55, 100, 145],
      [40, 80, 120, 155],
      [65, 115],
    ];
    const xs = [90, 195, 295];
    return (
      <svg viewBox="0 0 360 180" className="dept-artwork-svg" aria-hidden="true">
        {layers[0].map((y1, i) =>
          layers[1].map((y2, j) => (
            <line
              key={`a-${i}-${j}`}
              x1={xs[0]}
              y1={y1}
              x2={xs[1]}
              y2={y2}
              stroke={accent}
              strokeOpacity="0.22"
              strokeWidth="1"
            />
          ))
        )}
        {layers[1].map((y1, i) =>
          layers[2].map((y2, j) => (
            <line
              key={`b-${i}-${j}`}
              x1={xs[1]}
              y1={y1}
              x2={xs[2]}
              y2={y2}
              stroke={accent}
              strokeOpacity="0.28"
              strokeWidth="1"
            />
          ))
        )}
        {layers.map((ys, li) =>
          ys.map((cy, ni) => (
            <circle
              key={`${li}-${ni}`}
              cx={xs[li]}
              cy={cy}
              r="4.5"
              fill="#0b0b10"
              stroke={accent}
              strokeWidth="1.5"
              strokeOpacity="0.7"
            />
          ))
        )}
      </svg>
    );
  }

  if (key.includes('elever')) {
    // Civil Engineering: structural truss bridge
    return (
      <svg viewBox="0 0 360 180" className="dept-artwork-svg" aria-hidden="true">
        <path
          d="M25 135 L335 135 M55 75 L305 75 M25 135 L55 75 L105 135 L155 75 L205 135 L255 75 L305 135 L335 135"
          fill="none"
          stroke={accent}
          strokeWidth="1.4"
          strokeOpacity="0.5"
        />
        <line x1="105" y1="75" x2="105" y2="135" stroke={accent} strokeOpacity="0.3" />
        <line x1="205" y1="75" x2="205" y2="135" stroke={accent} strokeOpacity="0.3" />
        <line x1="305" y1="75" x2="305" y2="135" stroke={accent} strokeOpacity="0.3" />
      </svg>
    );
  }

  if (key.includes('epicstrom')) {
    // Cyber Security: concentric hex shield
    return (
      <svg viewBox="0 0 360 180" className="dept-artwork-svg" aria-hidden="true">
        {[58, 40, 22].map((r, i) => (
          <polygon
            key={i}
            points={`230,${90 - r} ${230 + r * 0.86},${90 - r * 0.5} ${230 + r * 0.86},${90 + r * 0.5} 230,${90 + r} ${230 - r * 0.86},${90 + r * 0.5} ${230 - r * 0.86},${90 - r * 0.5}`}
            fill="none"
            stroke={accent}
            strokeWidth="1.3"
            strokeOpacity={0.25 + i * 0.2}
          />
        ))}
      </svg>
    );
  }

  if (key.includes('jive') || key.includes('exult')) {
    // ECE / EEE: dual harmonic waveforms
    return (
      <svg viewBox="0 0 360 180" className="dept-artwork-svg" aria-hidden="true">
        <path
          d="M0 90 Q 45 30, 90 90 T 180 90 T 270 90 T 360 90"
          fill="none"
          stroke={accent}
          strokeWidth="1.6"
          strokeOpacity="0.6"
        />
        <path
          d="M0 90 Q 45 140, 90 90 T 180 90 T 270 90 T 360 90"
          fill="none"
          stroke={accent}
          strokeWidth="1"
          strokeDasharray="4 4"
          strokeOpacity="0.4"
        />
      </svg>
    );
  }

  if (key.includes('erudite')) {
    // Mechanical: precision CAD rings & crosshairs
    return (
      <svg viewBox="0 0 360 180" className="dept-artwork-svg" aria-hidden="true">
        <circle cx="240" cy="90" r="52" fill="none" stroke={accent} strokeOpacity="0.4" strokeDasharray="6 4" />
        <circle cx="240" cy="90" r="32" fill="none" stroke={accent} strokeOpacity="0.6" strokeWidth="1.5" />
        <circle cx="240" cy="90" r="12" fill="none" stroke={accent} strokeOpacity="0.5" />
        <line x1="170" y1="90" x2="310" y2="90" stroke={accent} strokeOpacity="0.25" />
        <line x1="240" y1="20" x2="240" y2="160" stroke={accent} strokeOpacity="0.25" />
      </svg>
    );
  }

  // CSE / IT default: circuit bus traces
  return (
    <svg viewBox="0 0 360 180" className="dept-artwork-svg" aria-hidden="true">
      <path
        d="M30 48 H135 L165 78 H290 M30 92 H110 L145 126 H310 M185 36 V62 L215 92 H330"
        fill="none"
        stroke={accent}
        strokeWidth="1.4"
        strokeOpacity="0.48"
      />
      {[
        [135, 48],
        [290, 78],
        [145, 126],
        [310, 126],
        [215, 92],
      ].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="3.5" fill={accent} fillOpacity="0.65" />
      ))}
    </svg>
  );
};
