import type { Metadata } from 'next';
import './reference.css';

export const metadata: Metadata = { title:'ACME | Course demo', description:'Course demo adapted from Next.js Learn' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
