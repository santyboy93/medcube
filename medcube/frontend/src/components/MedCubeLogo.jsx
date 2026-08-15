export default function MedCubeLogo({ size = 40, animated = false, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${animated ? 'medcube-logo-animated' : ''} ${className}`}
      aria-label="MedCube logo"
    >
      <defs>
        <linearGradient id="mc-grad-blue" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0052cc" />
          <stop offset="100%" stopColor="#003d9b" />
        </linearGradient>
        <linearGradient id="mc-grad-green" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#00c97a" />
          <stop offset="100%" stopColor="#006c47" />
        </linearGradient>
      </defs>

      {/* Cube body - isometric view */}
      {/* Top face */}
      <path
        d="M60 15 L100 38 L60 61 L20 38 Z"
        fill="url(#mc-grad-blue)"
        opacity="0.9"
        className={animated ? 'face-top' : ''}
      />
      {/* Left face */}
      <path
        d="M20 38 L60 61 L60 105 L20 82 Z"
        fill="url(#mc-grad-blue)"
        opacity="0.75"
        className={animated ? 'face-left' : ''}
      />
      {/* Right face */}
      <path
        d="M60 61 L100 38 L100 82 L60 105 Z"
        fill="url(#mc-grad-green)"
        opacity="0.85"
        className={animated ? 'face-right' : ''}
      />

      {/* Medical cross on left face */}
      <g className={animated ? 'cross-group' : ''}>
        {/* Vertical bar */}
        <rect x="32" y="52" width="10" height="26" rx="2" fill="white" opacity="0.9" />
        {/* Horizontal bar */}
        <rect x="27" y="60" width="20" height="10" rx="2" fill="white" opacity="0.9" />
      </g>

      {/* Cube edges - top */}
      <path
        d="M60 15 L100 38 L60 61 L20 38 Z"
        stroke="white"
        strokeWidth="2"
        fill="none"
        opacity="0.4"
        className={animated ? 'edge-top' : ''}
      />
      {/* Cube edges - left */}
      <path
        d="M20 38 L60 61 M60 61 L60 105"
        stroke="white"
        strokeWidth="2"
        fill="none"
        opacity="0.3"
      />
      {/* Cube edges - right */}
      <path
        d="M100 38 L60 61 M60 61 L60 105 M100 38 L100 82 L60 105"
        stroke="white"
        strokeWidth="2"
        fill="none"
        opacity="0.3"
      />
    </svg>
  );
}
