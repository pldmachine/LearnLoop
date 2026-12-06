import 'highlight.js/styles/github-dark.css';
import './globals.css';
import Link from 'next/link';
import ActiveBanner from './ActiveBanner';
import HeaderTimer from './HeaderTimer';

export const metadata = { title: 'Nauka – iteracje', description: 'Projekty nauki technologii, iteracje i czas nauki tematów' };
export const dynamic = 'force-dynamic';

export default function RootLayout({ children }) {
  return (
    <html lang="pl">
      <body>
        <header className="top">
          <Link href="/" className="brand">📚 Nauka</Link>
          <ActiveBanner />
          <HeaderTimer />
          <Link href="/ustawienia" className="top-settings" title="Ustawienia aplikacji">⚙</Link>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
