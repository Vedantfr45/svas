import type { Metadata, Viewport } from 'next';
import { Outfit } from 'next/font/google';
import './globals.css';

const outfit = Outfit({
  weight: ['200', '300', '400', '500', '600'],
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-outfit',
});

export const metadata: Metadata = {
  title: 'SVAS — Smog & Vāyu Advisory System',
  description:
    'SVAS (from Sanskrit śvāsa, "breath") — Evidence-based AI survival assistant for families in Indian cities navigating hazardous winter smog. Powered by Google Gemini and live Open-Meteo atmospheric forecasts.',
  keywords: ['smog', 'delhi aqi', 'air quality', 'cpcb naqi', 'pm2.5', 'gemini ai', 'corsi rosenthal box'],
};

export const viewport: Viewport = {
  themeColor: '#0e0f11',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`dark ${outfit.variable}`}>
      <body className="min-h-screen font-sans bg-[#0e0f11] text-zinc-100 antialiased selection:bg-white/20 selection:text-white">
        {children}
      </body>
    </html>
  );
}
