import { requireSession } from '../../lib/store';
import AcmeLogo from '../ui/acme-logo';
import ConsoleNav from '../ui/console-nav';

export default async function DashboardLayout({children}: {children: React.ReactNode}) {
  await requireSession();
  return <main className="shell console-shell">
    <header className="masthead console-head"><AcmeLogo/><ConsoleNav/></header>
    <div className="console-content">{children}</div>
    <footer className="footnote"><span>ACME / BILLING CONSOLE</span><span>Course demo · synthetic invoices only</span></footer>
  </main>;
}
