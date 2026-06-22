/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Primary brand palette
        brand: {
          50: '#e6f4ff',
          100: '#b3e0ff',
          200: '#80ccff',
          300: '#4db8ff',
          400: '#1aa3ff',
          500: '#0088e6',
          600: '#006bb3',
          700: '#004e80',
          800: '#00314d',
          900: '#00141a',
        },
        // Accent palette
        accent: {
          cyan: '#00d4ff',
          purple: '#8b5cf6',
          magenta: '#ec4899',
          teal: '#14b8a6',
          lime: '#84cc16',
          amber: '#f59e0b',
          rose: '#f43f5e',
        },
        // Semantic colors
        success: {
          DEFAULT: '#22c55e',
          light: '#86efac',
          dark: '#15803d',
        },
        warning: {
          DEFAULT: '#f59e0b',
          light: '#fcd34d',
          dark: '#b45309',
        },
        error: {
          DEFAULT: '#ef4444',
          light: '#fca5a5',
          dark: '#b91c1c',
        },
        // Surface colors
        surface: {
          DEFAULT: 'rgba(255,255,255,0.72)',
          dark: 'rgba(15,23,42,0.72)',
          elevated: 'rgba(255,255,255,0.85)',
          elevatedDark: 'rgba(15,23,42,0.85)',
        },
        // Glass colors
        glass: {
          light: 'rgba(255,255,255,0.25)',
          dark: 'rgba(15,23,42,0.45)',
          border: 'rgba(255,255,255,0.18)',
          borderDark: 'rgba(255,255,255,0.08)',
        },
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
        '5xl': '2.5rem',
        '6xl': '3rem',
      },
      boxShadow: {
        'soft': '0 4px 24px -4px rgba(0,0,0,0.08)',
        'soft-lg': '0 8px 40px -4px rgba(0,0,0,0.12)',
        'soft-xl': '0 16px 64px -8px rgba(0,0,0,0.16)',
        'glow': '0 0 40px -8px rgba(0,136,230,0.3)',
        'glow-purple': '0 0 40px -8px rgba(139,92,246,0.3)',
        'glow-cyan': '0 0 40px -8px rgba(0,212,255,0.3)',
        'glow-rose': '0 0 40px -8px rgba(244,63,94,0.3)',
        'inner-glow': 'inset 0 0 24px -4px rgba(255,255,255,0.15)',
        'card': '0 8px 32px rgba(0,0,0,0.08), 0 2px 8px rgba(0,0,0,0.04)',
        'card-hover': '0 16px 48px rgba(0,0,0,0.12), 0 4px 12px rgba(0,0,0,0.06)',
        'floating': '0 20px 60px -12px rgba(0,0,0,0.2)',
      },
      backdropBlur: {
        'xs': '2px',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      fontSize: {
        '2xs': '0.625rem',
        '3xs': '0.5rem',
      },
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
        '26': '6.5rem',
        '30': '7.5rem',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'pulse-fast': 'pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'bounce-slow': 'bounce 2s infinite',
        'float': 'float 3s ease-in-out infinite',
        'float-delayed': 'float 3s ease-in-out 1.5s infinite',
        'slide-up': 'slideUp 0.4s ease-out',
        'slide-down': 'slideDown 0.4s ease-out',
        'slide-in-right': 'slideInRight 0.3s ease-out',
        'fade-in': 'fadeIn 0.3s ease-out',
        'scale-in': 'scaleIn 0.3s ease-out',
        'spin-slow': 'spin 8s linear infinite',
        'gradient-x': 'gradientX 6s ease infinite',
        'shimmer': 'shimmer 2s linear infinite',
        'ripple': 'ripple 0.6s linear',
        'sos-pulse': 'sosPulse 2s ease-in-out infinite',
        'listening': 'listening 1.2s ease-in-out infinite',
        'confetti': 'confetti 1s ease-out forwards',
        'streak-flame': 'streakFlame 2s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideDown: {
          '0%': { opacity: '0', transform: 'translateY(-20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideInRight: {
          '0%': { opacity: '0', transform: 'translateX(20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.9)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        gradientX: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        ripple: {
          '0%': { transform: 'scale(0)', opacity: '1' },
          '100%': { transform: 'scale(4)', opacity: '0' },
        },
        sosPulse: {
          '0%, 100%': { transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(239,68,68,0.4)' },
          '50%': { transform: 'scale(1.05)', boxShadow: '0 0 0 20px rgba(239,68,68,0)' },
        },
        listening: {
          '0%, 100%': { transform: 'scaleY(0.3)' },
          '50%': { transform: 'scaleY(1)' },
        },
        confetti: {
          '0%': { transform: 'translateY(0) rotate(0deg)', opacity: '1' },
          '100%': { transform: 'translateY(-100px) rotate(720deg)', opacity: '0' },
        },
        streakFlame: {
          '0%, 100%': { opacity: '0.6', transform: 'scale(1)' },
          '50%': { opacity: '1', transform: 'scale(1.1)' },
        },
      },
      transitionTimingFunction: {
        'spring': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
        'smooth': 'cubic-bezier(0.4, 0, 0.2, 1)',
      },
    },
  },
  plugins: [
    function({ addUtilities, addComponents }) {
      addUtilities({
        '.text-balance': {
          'text-wrap': 'balance',
        },
        '.tap-highlight-transparent': {
          '-webkit-tap-highlight-color': 'transparent',
        },
        '.scrollbar-hide': {
          '-ms-overflow-style': 'none',
          'scrollbar-width': 'none',
          '&::-webkit-scrollbar': { display: 'none' },
        },
        '.glass': {
          background: 'rgba(255,255,255,0.25)',
          backdropFilter: 'blur(20px) saturate(180%)',
          WebkitBackdropFilter: 'blur(20px) saturate(180%)',
          border: '1px solid rgba(255,255,255,0.18)',
        },
        '.glass-dark': {
          background: 'rgba(15,23,42,0.45)',
          backdropFilter: 'blur(20px) saturate(180%)',
          WebkitBackdropFilter: 'blur(20px) saturate(180%)',
          border: '1px solid rgba(255,255,255,0.08)',
        },
        '.gradient-brand': {
          background: 'linear-gradient(135deg, #0088e6 0%, #8b5cf6 50%, #00d4ff 100%)',
        },
        '.gradient-hero': {
          background: 'linear-gradient(135deg, #0ea5e9 0%, #6366f1 40%, #a855f7 70%, #ec4899 100%)',
        },
        '.gradient-subtle': {
          background: 'linear-gradient(135deg, rgba(14,165,233,0.08) 0%, rgba(168,85,247,0.08) 100%)',
        },
        '.gradient-sos': {
          background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 50%, #b91c1c 100%)',
        },
        '.gradient-success': {
          background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
        },
        '.text-gradient': {
          background: 'linear-gradient(135deg, #0088e6 0%, #8b5cf6 50%, #00d4ff 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
        },
        '.card-press': {
          transition: 'transform 0.15s ease, box-shadow 0.15s ease',
          '&:active': {
            transform: 'scale(0.97)',
          },
        },
      });
      addComponents({
        '.btn-primary': {
          '@apply px-6 py-4 rounded-3xl font-semibold text-white transition-all duration-200': {},
          background: 'linear-gradient(135deg, #0088e6 0%, #6366f1 100%)',
          boxShadow: '0 4px 16px -4px rgba(0,136,230,0.4)',
          '&:hover': {
            boxShadow: '0 8px 24px -4px rgba(0,136,230,0.5)',
            transform: 'translateY(-1px)',
          },
          '&:active': {
            transform: 'scale(0.97)',
          },
        },
        '.btn-sos': {
          '@apply px-8 py-5 rounded-4xl font-bold text-white text-lg transition-all duration-200': {},
          background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
          boxShadow: '0 4px 24px -4px rgba(239,68,68,0.5)',
          '&:hover': {
            boxShadow: '0 8px 32px -4px rgba(239,68,68,0.6)',
            transform: 'translateY(-2px)',
          },
          '&:active': {
            transform: 'scale(0.95)',
          },
        },
        '.card-glass': {
          '@apply rounded-4xl p-6 transition-all duration-300': {},
          background: 'rgba(255,255,255,0.72)',
          backdropFilter: 'blur(20px) saturate(180%)',
          WebkitBackdropFilter: 'blur(20px) saturate(180%)',
          border: '1px solid rgba(255,255,255,0.3)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.08), 0 2px 8px rgba(0,0,0,0.04), inset 0 1px 0 rgba(255,255,255,0.4)',
          '&:hover': {
            boxShadow: '0 16px 48px rgba(0,0,0,0.12), 0 4px 12px rgba(0,0,0,0.06), inset 0 1px 0 rgba(255,255,255,0.5)',
            transform: 'translateY(-2px)',
          },
        },
        '.card-glass-dark': {
          '@apply rounded-4xl p-6 transition-all duration-300': {},
          background: 'rgba(15,23,42,0.72)',
          backdropFilter: 'blur(20px) saturate(180%)',
          WebkitBackdropFilter: 'blur(20px) saturate(180%)',
          border: '1px solid rgba(255,255,255,0.08)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.2), 0 2px 8px rgba(0,0,0,0.1), inset 0 1px 0 rgba(255,255,255,0.05)',
          '&:hover': {
            boxShadow: '0 16px 48px rgba(0,0,0,0.3), 0 4px 12px rgba(0,0,0,0.15), inset 0 1px 0 rgba(255,255,255,0.08)',
            transform: 'translateY(-2px)',
          },
        },
        '.input-glass': {
          '@apply rounded-3xl px-5 py-4 text-base outline-none transition-all duration-200': {},
          background: 'rgba(255,255,255,0.5)',
          border: '1px solid rgba(255,255,255,0.3)',
          backdropFilter: 'blur(10px)',
          '&:focus': {
            background: 'rgba(255,255,255,0.7)',
            borderColor: 'rgba(0,136,230,0.5)',
            boxShadow: '0 0 0 4px rgba(0,136,230,0.1)',
          },
        },
      });
    },
  ],
};
