/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './{src,pages,components,app}/**/*.{ts,tsx,js,jsx,html}',
    '!./{src,pages,components,app}/**/*.{stories,spec}.{ts,tsx,js,jsx,html}',
    '../../libs/@vigilant-broccoli/calendar-event-bookmarklet/src/**/*.{tsx,ts,jsx,js,html}',
    '../../libs/@vigilant-broccoli/common-js/src/**/*.{tsx,ts,jsx,js,html}',
    '../../libs/@vigilant-broccoli/user-agent/src/**/*.{tsx,ts,jsx,js,html}',
    '../../libs/@vigilant-broccoli/common-node/src/**/*.{tsx,ts,jsx,js,html}',
    '../../libs/@vigilant-broccoli/docs-explorer/src/**/*.{tsx,ts,jsx,js,html}',
    '../../libs/@vigilant-broccoli/react-lib-calendar/src/**/*.{tsx,ts,jsx,js,html}',
    '../../libs/@vigilant-broccoli/entry-directory/src/**/*.{tsx,ts,jsx,js,html}',
    '../../libs/@vigilant-broccoli/react-lib-higher-level/src/**/*.{tsx,ts,jsx,js,html}',
    '../../libs/@vigilant-broccoli/react-lib-language-learning/src/**/*.{tsx,ts,jsx,js,html}',
    '../../libs/@vigilant-broccoli/sidebar/src/**/*.{tsx,ts,jsx,js,html}',
    '../../libs/@vigilant-broccoli/react-lib-quick-links/src/**/*.{tsx,ts,jsx,js,html}',
    '../../libs/@vigilant-broccoli/react-lib/src/**/*.{tsx,ts,jsx,js,html}',
    '../../libs/@vigilant-broccoli/react-lib-auth/src/**/*.{tsx,ts,jsx,js,html}',
    '../../libs/@vigilant-broccoli/react-lib-tasks/src/**/*.{tsx,ts,jsx,js,html}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      // The bottom sheet's slide; no tailwindcss-animate plugin is installed, so
      // react-lib's Dialog animate-in/animate-out classes are inert here. It
      // animates `translate`, not `transform`: the sheet pins its transform with
      // !important, which would override a transform animation.
      keyframes: {
        'sheet-in': {
          from: { translate: '0 100%' },
          to: { translate: '0 0' },
        },
        'sheet-out': {
          from: { translate: '0 0' },
          to: { translate: '0 100%' },
        },
      },
      animation: {
        'sheet-in': 'sheet-in 500ms cubic-bezier(0.32, 0.72, 0, 1)',
        // forwards holds the sheet off-screen until Radix unmounts it on
        // animationend, instead of flashing back for a frame.
        'sheet-out': 'sheet-out 350ms ease-in forwards',
      },
      colors: {
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
      },
    },
  },
  plugins: [require('@tailwindcss/typography')],
};
