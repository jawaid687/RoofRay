const token = (name) => `rgb(var(--color-${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: token('bg'),
        'surface-1': token('surface-1'),
        'surface-2': token('surface-2'),
        accent: token('accent'),
        success: token('success'),
        warning: token('warning'),
        danger: token('danger'),
        info: token('info'),
        solar: {
          50: '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
          800: '#92400e',
          900: '#78350f',
        },
        slate: {
          850: '#151f32',
          950: '#070b14',
        }
      },
      textColor: {
        primary: token('text-primary'),
        secondary: token('text-secondary'),
        muted: token('text-muted'),
        danger: token('danger-text'),
      },
      borderColor: {
        default: token('border'),
        strong: token('border-strong'),
        control: token('border-control'),
      },
      /* Type scale: 12 / 14 / 16 / 20 / 28 / 40. text-xs, -sm, -base, -xl already match the first four. */
      fontSize: {
        headline: ['1.75rem', { lineHeight: '2.25rem' }],
        display: ['2.5rem', { lineHeight: '3rem' }],
      },
      spacing: {
        header: 'var(--header-height)',
      },
      keyframes: {
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'tab-in': { from: { opacity: '0', transform: 'translateX(24px)' }, to: { opacity: '1', transform: 'none' } },
        'pulse-subtle': { '0%, 100%': { opacity: '1' }, '50%': { opacity: '0.82' } },
      },
      animation: {
        'fade-in': 'fade-in 180ms ease-out both',
        'tab-in': 'tab-in 280ms ease-out',
        'pulse-subtle': 'pulse-subtle 2.4s ease-in-out infinite',
      },
      fontFamily: {
        sans: ['Inter', 'Hind Siliguri', 'Noto Sans Bengali', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      }
    },
  },
  plugins: [],
}
