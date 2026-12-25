const accentRamp = Object.fromEntries([200, 300, 400, 500, 600, 700].map((n) => [n, 'rgb(var(--color-accent) / <alpha-value>)']));
const token = (name) => `rgb(var(--color-${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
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
        /* The main action: its own fill and label, apart from the selection colour. */
        action: token('action'),
        'action-hover': token('action-hover'),
        success: token('success'),
        warning: token('warning'),
        danger: token('danger'),
        info: token('info'),
        sky: accentRamp,
        // Old amber classes meant "the accent"; warnings use the `warning` token.
        amber: accentRamp,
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
      /* Shades that differ by theme; the values live in src/index.css. */
      backgroundColor: {
        slate: {
          600: 'rgb(var(--bg-slate-600) / <alpha-value>)',
          700: 'rgb(var(--bg-slate-700) / <alpha-value>)',
          800: 'rgb(var(--bg-slate-800) / <alpha-value>)',
          850: 'rgb(var(--bg-slate-850) / <alpha-value>)',
          900: 'rgb(var(--bg-slate-900) / <alpha-value>)',
          950: 'rgb(var(--bg-slate-950) / <alpha-value>)',
        },
        amber: {
          800: 'rgb(var(--bg-amber-800) / <alpha-value>)',
          900: 'rgb(var(--bg-amber-900) / <alpha-value>)',
          950: 'rgb(var(--bg-amber-950) / <alpha-value>)',
        },
        emerald: {
          800: 'rgb(var(--bg-emerald-800) / <alpha-value>)',
          900: 'rgb(var(--bg-emerald-900) / <alpha-value>)',
          950: 'rgb(var(--bg-emerald-950) / <alpha-value>)',
        },
        sky: {
          800: 'rgb(var(--bg-sky-800) / <alpha-value>)',
          900: 'rgb(var(--bg-sky-900) / <alpha-value>)',
          950: 'rgb(var(--bg-sky-950) / <alpha-value>)',
        },
        red: {
          800: 'rgb(var(--bg-red-800) / <alpha-value>)',
          900: 'rgb(var(--bg-red-900) / <alpha-value>)',
          950: 'rgb(var(--bg-red-950) / <alpha-value>)',
        },
        purple: {
          800: 'rgb(var(--bg-purple-800) / <alpha-value>)',
          900: 'rgb(var(--bg-purple-900) / <alpha-value>)',
          950: 'rgb(var(--bg-purple-950) / <alpha-value>)',
        },
      },
      gradientColorStops: {
        slate: {
          600: 'rgb(var(--bg-slate-600) / <alpha-value>)',
          700: 'rgb(var(--bg-slate-700) / <alpha-value>)',
          800: 'rgb(var(--bg-slate-800) / <alpha-value>)',
          850: 'rgb(var(--bg-slate-850) / <alpha-value>)',
          900: 'rgb(var(--bg-slate-900) / <alpha-value>)',
          950: 'rgb(var(--bg-slate-950) / <alpha-value>)',
        },
        amber: {
          800: 'rgb(var(--bg-amber-800) / <alpha-value>)',
          900: 'rgb(var(--bg-amber-900) / <alpha-value>)',
          950: 'rgb(var(--bg-amber-950) / <alpha-value>)',
        },
        emerald: {
          800: 'rgb(var(--bg-emerald-800) / <alpha-value>)',
          900: 'rgb(var(--bg-emerald-900) / <alpha-value>)',
          950: 'rgb(var(--bg-emerald-950) / <alpha-value>)',
        },
        sky: {
          800: 'rgb(var(--bg-sky-800) / <alpha-value>)',
          900: 'rgb(var(--bg-sky-900) / <alpha-value>)',
          950: 'rgb(var(--bg-sky-950) / <alpha-value>)',
        },
        red: {
          800: 'rgb(var(--bg-red-800) / <alpha-value>)',
          900: 'rgb(var(--bg-red-900) / <alpha-value>)',
          950: 'rgb(var(--bg-red-950) / <alpha-value>)',
        },
        purple: {
          800: 'rgb(var(--bg-purple-800) / <alpha-value>)',
          900: 'rgb(var(--bg-purple-900) / <alpha-value>)',
          950: 'rgb(var(--bg-purple-950) / <alpha-value>)',
        },
      },
      textColor: {
        white: 'rgb(var(--ink) / <alpha-value>)',
        slate: {
          100: 'rgb(var(--text-slate-100) / <alpha-value>)',
          200: 'rgb(var(--text-slate-200) / <alpha-value>)',
          300: 'rgb(var(--text-slate-300) / <alpha-value>)',
          400: 'rgb(var(--text-slate-400) / <alpha-value>)',
          500: 'rgb(var(--text-slate-500) / <alpha-value>)',
          700: 'rgb(var(--text-slate-700) / <alpha-value>)',
        },
        amber: {
          200: 'rgb(var(--text-amber-200) / <alpha-value>)',
          300: 'rgb(var(--text-amber-300) / <alpha-value>)',
          400: 'rgb(var(--text-amber-400) / <alpha-value>)',
          500: 'rgb(var(--text-amber-500) / <alpha-value>)',
        },
        emerald: {
          200: 'rgb(var(--text-emerald-200) / <alpha-value>)',
          300: 'rgb(var(--text-emerald-300) / <alpha-value>)',
          400: 'rgb(var(--text-emerald-400) / <alpha-value>)',
        },
        sky: {
          200: 'rgb(var(--text-sky-200) / <alpha-value>)',
          300: 'rgb(var(--text-sky-300) / <alpha-value>)',
          400: 'rgb(var(--text-sky-400) / <alpha-value>)',
        },
        cyan: {
          300: 'rgb(var(--text-cyan-300) / <alpha-value>)',
          400: 'rgb(var(--text-cyan-400) / <alpha-value>)',
        },
        red: {
          200: 'rgb(var(--text-red-200) / <alpha-value>)',
          300: 'rgb(var(--text-red-300) / <alpha-value>)',
          400: 'rgb(var(--text-red-400) / <alpha-value>)',
        },
        rose: {
          300: 'rgb(var(--text-rose-300) / <alpha-value>)',
          400: 'rgb(var(--text-rose-400) / <alpha-value>)',
        },
        purple: {
          300: 'rgb(var(--text-purple-300) / <alpha-value>)',
          400: 'rgb(var(--text-purple-400) / <alpha-value>)',
        },
        onaccent: 'rgb(var(--on-accent) / <alpha-value>)',
        onaction: 'rgb(var(--on-action) / <alpha-value>)',
        primary: token('text-primary'),
        secondary: token('text-secondary'),
        muted: token('text-muted'),
        danger: token('danger-text'),
        /* Text shades of the status colours; the fills keep the brighter --color-* values. */
        accent: 'rgb(var(--text-accent) / <alpha-value>)',
        success: 'rgb(var(--text-success) / <alpha-value>)',
        warning: 'rgb(var(--text-warning) / <alpha-value>)',
        info: 'rgb(var(--text-info) / <alpha-value>)',
        /* Label on an accent fill: dark ink in both themes. */
        bg: 'rgb(var(--on-accent) / <alpha-value>)',
      },
      /* Focus rings need 3:1 against the page. */
      outlineColor: { accent: 'rgb(var(--text-accent) / <alpha-value>)' },
      divideColor: {
        slate: {
          500: 'rgb(var(--border-slate-500) / <alpha-value>)',
          600: 'rgb(var(--border-slate-600) / <alpha-value>)',
          700: 'rgb(var(--border-slate-700) / <alpha-value>)',
          800: 'rgb(var(--border-slate-800) / <alpha-value>)',
          850: 'rgb(var(--border-slate-850) / <alpha-value>)',
          900: 'rgb(var(--border-slate-900) / <alpha-value>)',
          950: 'rgb(var(--border-slate-950) / <alpha-value>)',
        },
        amber: {
          800: 'rgb(var(--border-amber-800) / <alpha-value>)',
          900: 'rgb(var(--border-amber-900) / <alpha-value>)',
          950: 'rgb(var(--border-amber-950) / <alpha-value>)',
        },
        emerald: {
          800: 'rgb(var(--border-emerald-800) / <alpha-value>)',
          900: 'rgb(var(--border-emerald-900) / <alpha-value>)',
          950: 'rgb(var(--border-emerald-950) / <alpha-value>)',
        },
        sky: {
          800: 'rgb(var(--border-sky-800) / <alpha-value>)',
          900: 'rgb(var(--border-sky-900) / <alpha-value>)',
          950: 'rgb(var(--border-sky-950) / <alpha-value>)',
        },
        red: {
          800: 'rgb(var(--border-red-800) / <alpha-value>)',
          900: 'rgb(var(--border-red-900) / <alpha-value>)',
          950: 'rgb(var(--border-red-950) / <alpha-value>)',
        },
        purple: {
          800: 'rgb(var(--border-purple-800) / <alpha-value>)',
          900: 'rgb(var(--border-purple-900) / <alpha-value>)',
          950: 'rgb(var(--border-purple-950) / <alpha-value>)',
        },
      },
      borderColor: {
        slate: {
          500: 'rgb(var(--border-slate-500) / <alpha-value>)',
          600: 'rgb(var(--border-slate-600) / <alpha-value>)',
          700: 'rgb(var(--border-slate-700) / <alpha-value>)',
          800: 'rgb(var(--border-slate-800) / <alpha-value>)',
          850: 'rgb(var(--border-slate-850) / <alpha-value>)',
          900: 'rgb(var(--border-slate-900) / <alpha-value>)',
          950: 'rgb(var(--border-slate-950) / <alpha-value>)',
        },
        amber: {
          800: 'rgb(var(--border-amber-800) / <alpha-value>)',
          900: 'rgb(var(--border-amber-900) / <alpha-value>)',
          950: 'rgb(var(--border-amber-950) / <alpha-value>)',
        },
        emerald: {
          800: 'rgb(var(--border-emerald-800) / <alpha-value>)',
          900: 'rgb(var(--border-emerald-900) / <alpha-value>)',
          950: 'rgb(var(--border-emerald-950) / <alpha-value>)',
        },
        sky: {
          800: 'rgb(var(--border-sky-800) / <alpha-value>)',
          900: 'rgb(var(--border-sky-900) / <alpha-value>)',
          950: 'rgb(var(--border-sky-950) / <alpha-value>)',
        },
        red: {
          800: 'rgb(var(--border-red-800) / <alpha-value>)',
          900: 'rgb(var(--border-red-900) / <alpha-value>)',
          950: 'rgb(var(--border-red-950) / <alpha-value>)',
        },
        purple: {
          800: 'rgb(var(--border-purple-800) / <alpha-value>)',
          900: 'rgb(var(--border-purple-900) / <alpha-value>)',
          950: 'rgb(var(--border-purple-950) / <alpha-value>)',
        },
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
        sans: ['"Public Sans"', 'Hind Siliguri', 'Noto Sans Bengali', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      }
    },
  },
  plugins: [],
}
