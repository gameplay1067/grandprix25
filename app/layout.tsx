import type { Metadata, Viewport } from 'next';
import './globals.css';
import { LanguageProvider } from '../src/components/LanguageProvider';

export const metadata: Metadata = {
  title: 'GRANDPRIX 26',
  description: 'Arcade racing game desktop edition',
  applicationName: 'GRANDPRIX 26',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#050914',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
