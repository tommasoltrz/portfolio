import animate from "tailwindcss-animate";
import type { Config } from "tailwindcss";

export default {
    darkMode: ["class"],
    content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
  	extend: {
  		fontFamily: {
  			sans: ['var(--font-inter)', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
  			display: ['var(--font-inter)', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
  			'roboto-mono': ['var(--font-roboto-mono)', 'Roboto Mono', 'ui-monospace', 'monospace'],
  		},
  		// Small type scale in rem so it follows the user's font-size setting.
  		fontSize: {
        h3: ['1rem', { lineHeight: '1.40625rem', fontWeight: '550', letterSpacing: '-0.1px' }],
        intro: ['1rem', { lineHeight: '1.625' }],
        body: ['0.9375rem', { lineHeight: '1.6', fontWeight: '450' }],
  			meta: ['0.8125rem', { lineHeight: '1.6' }],
  			label: ['0.6875rem', { lineHeight: '1rem' }]
  		},
  		colors: {
  			background: 'hsl(var(--background))',
  			foreground: 'hsl(var(--foreground))',
  			card: {
  				DEFAULT: 'hsl(var(--card))',
  				foreground: 'hsl(var(--card-foreground))'
  			},
  			popover: {
  				DEFAULT: 'hsl(var(--popover))',
  				foreground: 'hsl(var(--popover-foreground))'
  			},
  			primary: {
  				DEFAULT: 'hsl(var(--primary))',
  				foreground: 'hsl(var(--primary-foreground))'
  			},
  			secondary: {
  				DEFAULT: 'hsl(var(--secondary))',
  				foreground: 'hsl(var(--secondary-foreground))'
  			},
  			muted: {
  				DEFAULT: 'hsl(var(--muted))',
  				foreground: 'hsl(var(--muted-foreground))'
  			},
  			accent: {
  				DEFAULT: 'hsl(var(--accent))',
  				foreground: 'hsl(var(--accent-foreground))'
  			},
  			destructive: {
  				DEFAULT: 'hsl(var(--destructive))',
  				foreground: 'hsl(var(--destructive-foreground))'
  			},
  			border: 'hsl(var(--border))',
        separator: 'hsl(var(--separator))',
  			input: 'hsl(var(--input))',
  			ring: 'hsl(var(--ring))',
  			chart: {
  				'1': 'hsl(var(--chart-1))',
  				'2': 'hsl(var(--chart-2))',
  				'3': 'hsl(var(--chart-3))',
  				'4': 'hsl(var(--chart-4))',
  				'5': 'hsl(var(--chart-5))'
  			}
  		},
  		borderRadius: {
  			lg: 'var(--radius)',
  			md: 'calc(var(--radius) - 2px)',
  			sm: 'calc(var(--radius) - 4px)'
  		},
  		// The 404 printer: the sheet feeds out in a few pushes while the printer
  		// rattles. Both run for the same 2.4s after the same delay.
  		// The feed is in the sheet's own SVG units: it is 193 tall. Every slice of
  		// the sheet reads this one value, so they can't drift apart by a pixel.
  		keyframes: {
  			'print-feed': {
  				'0%': { '--print-feed': '193px' },
  				'16%, 21%': { '--print-feed': '162px' },
  				'49%, 54%': { '--print-feed': '91px' },
  				'86%, 90%': { '--print-feed': '14px' },
  				'100%': { '--print-feed': '0px' },
  			},
  			'print-rattle': {
  				'25%': { transform: 'translate(0.4px, -0.3px)' },
  				'75%': { transform: 'translate(-0.4px, 0.3px)' },
  			},
  			'print-shadow': { '0%, 20%': { opacity: '0' } },
  		},
  		animation: {
  			'print-feed': 'print-feed 2.4s linear 500ms backwards',
  			'print-rattle': 'print-rattle 120ms linear 500ms 20',
  			'print-shadow': 'print-shadow 2.4s linear 500ms backwards',
  		}
  	}
  },
  plugins: [animate],
} satisfies Config;
