import { useState, useEffect } from 'react';

export default function SplashScreen({ onComplete }) {
  const [phase, setPhase] = useState(0); // 0: cube appears, 1: rolls, 2: expands, 3: text, 4: fade out

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 400),   // cube starts rolling
      setTimeout(() => setPhase(2), 1000),  // cube expands/morphs
      setTimeout(() => setPhase(3), 1400),  // text appears
      setTimeout(() => setPhase(4), 2000),  // fade out
      setTimeout(() => onComplete?.(), 2400), // done
    ];
    return () => timers.forEach(clearTimeout);
  }, [onComplete]);

  return (
    <div className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-gradient-to-br from-blue-50 via-white to-indigo-50 transition-opacity duration-500 ${phase >= 4 ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
      {/* Animated Cube */}
      <div className={`cube-container ${phase >= 1 ? 'rolling' : ''} ${phase >= 2 ? 'expanded' : ''}`}>
        <svg
          width="120"
          height="120"
          viewBox="0 0 120 120"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="splash-cube"
        >
          <defs>
            <linearGradient id="splash-blue" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0052cc" />
              <stop offset="100%" stopColor="#003d9b" />
            </linearGradient>
            <linearGradient id="splash-green" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#00c97a" />
              <stop offset="100%" stopColor="#006c47" />
            </linearGradient>
          </defs>

          {/* Top face */}
          <path d="M60 15 L100 38 L60 61 L20 38 Z" fill="url(#splash-blue)" opacity="0.9" />
          {/* Left face */}
          <path d="M20 38 L60 61 L60 105 L20 82 Z" fill="url(#splash-blue)" opacity="0.75" />
          {/* Right face */}
          <path d="M60 61 L100 38 L100 82 L60 105 Z" fill="url(#splash-green)" opacity="0.85" />

          {/* Medical cross on left face */}
          <g>
            <rect x="32" y="52" width="10" height="26" rx="2" fill="white" opacity="0.9" />
            <rect x="27" y="60" width="20" height="10" rx="2" fill="white" opacity="0.9" />
          </g>

          {/* Edges */}
          <path d="M60 15 L100 38 L60 61 L20 38 Z" stroke="white" strokeWidth="2" fill="none" opacity="0.4" />
          <path d="M20 38 L60 61 M60 61 L60 105" stroke="white" strokeWidth="2" fill="none" opacity="0.3" />
          <path d="M100 38 L60 61 M60 61 L60 105 M100 38 L100 82 L60 105" stroke="white" strokeWidth="2" fill="none" opacity="0.3" />
        </svg>

        {/* Particle effects during roll */}
        {phase >= 1 && phase < 3 && (
          <>
            <div className="particle particle-1" />
            <div className="particle particle-2" />
            <div className="particle particle-3" />
            <div className="particle particle-4" />
          </>
        )}
      </div>

      {/* Brand text */}
      <div className={`mt-8 transition-all duration-500 ${phase >= 3 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <h1 className="text-4xl font-bold">
          <span className="text-[#003d9b]">Med</span>
          <span className="text-[#006c47]">Cube</span>
        </h1>
        <p className="text-sm text-slate-400 text-center mt-2 tracking-wider">HEALTHCARE</p>
      </div>

      {/* Loading dots */}
      <div className={`mt-8 flex gap-1.5 transition-opacity duration-300 ${phase >= 3 && phase < 4 ? 'opacity-100' : 'opacity-0'}`}>
        <div className="w-2 h-2 rounded-full bg-[#003d9b] animate-bounce" style={{ animationDelay: '0ms' }} />
        <div className="w-2 h-2 rounded-full bg-[#0052cc] animate-bounce" style={{ animationDelay: '150ms' }} />
        <div className="w-2 h-2 rounded-full bg-[#006c47] animate-bounce" style={{ animationDelay: '300ms' }} />
      </div>

      <style>{`
        .cube-container {
          position: relative;
          perspective: 600px;
        }

        .splash-cube {
          animation: cubeAppear 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
          transform-origin: center center;
        }

        .cube-container.rolling .splash-cube {
          animation: cubeRoll 0.8s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards;
        }

        .cube-container.expanded .splash-cube {
          animation: cubeExpand 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }

        @keyframes cubeAppear {
          0% {
            opacity: 0;
            transform: scale(0.3) rotateY(180deg) rotateX(45deg);
          }
          100% {
            opacity: 1;
            transform: scale(1) rotateY(0deg) rotateX(0deg);
          }
        }

        @keyframes cubeRoll {
          0% {
            transform: scale(1) rotateY(0deg) rotateX(0deg) translateY(0);
          }
          25% {
            transform: scale(0.9) rotateY(90deg) rotateX(15deg) translateY(-20px);
          }
          50% {
            transform: scale(0.85) rotateY(180deg) rotateX(0deg) translateY(0);
          }
          75% {
            transform: scale(0.9) rotateY(270deg) rotateX(-15deg) translateY(-10px);
          }
          100% {
            transform: scale(1) rotateY(360deg) rotateX(0deg) translateY(0);
          }
        }

        @keyframes cubeExpand {
          0% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.2);
          }
          100% {
            transform: scale(1);
          }
        }

        /* Particles */
        .particle {
          position: absolute;
          width: 6px;
          height: 6px;
          border-radius: 50%;
          animation: particleFly 0.8s ease-out forwards;
        }

        .particle-1 {
          background: #003d9b;
          top: 50%;
          left: 50%;
          animation-delay: 0.1s;
        }
        .particle-2 {
          background: #006c47;
          top: 50%;
          left: 50%;
          animation-delay: 0.2s;
        }
        .particle-3 {
          background: #0052cc;
          top: 50%;
          left: 50%;
          animation-delay: 0.3s;
        }
        .particle-4 {
          background: #00c97a;
          top: 50%;
          left: 50%;
          animation-delay: 0.4s;
        }

        @keyframes particleFly {
          0% {
            transform: translate(-50%, -50%) scale(1);
            opacity: 1;
          }
          100% {
            transform: translate(
              calc(-50% + var(--tx, 40px)),
              calc(-50% + var(--ty, -40px))
            ) scale(0);
            opacity: 0;
          }
        }

        .particle-1 { --tx: -50px; --ty: -30px; }
        .particle-2 { --tx: 50px; --ty: -40px; }
        .particle-3 { --tx: -40px; --ty: 40px; }
        .particle-4 { --tx: 45px; --ty: 35px; }
      `}</style>
    </div>
  );
}
