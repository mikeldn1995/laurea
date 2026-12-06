import Link from 'next/link';
import AcmeLogo from './ui/acme-logo';

export default function Home() {
  return <main className="shell public-shell">
    <header className="masthead"><AcmeLogo/><span className="edition">Course edition / 01</span></header>
    <div className="hero">
      <div className="hero-copy">
        <div className="eyebrow"><i/> Finance workspace</div>
        <h1 className="visually-hidden">ACME Financial Dashboard</h1>
        <p className="display">Know what’s<br/> <em>still owed.</em></p>
        <p className="lede">Create invoices, track payments and see what’s outstanding. One tidy console for the whole ledger.</p>
        <Link className="button primary" href="/login" aria-label="Go to demo sign-in">Open the console <span aria-hidden="true">↗</span></Link>
        <span className="hero-note">Course demo · sample data only</span>
      </div>
      <div className="sample" aria-label="Example of the invoice ledger">
        <div className="sample-top"><span><i/> Preview / Example ledger</span><span aria-hidden="true">•••</span></div>
        <div className="sample-main"><p className="eyebrow">Outstanding balance</p><strong>£1,280<span>.00</span></strong></div>
        <div className="sample-row"><span>01</span><b>Paper Moon Studio</b><span className="chip pending">Pending</span></div>
        <div className="sample-row"><span>02</span><b>Saturday Supply</b><span className="chip paid">Paid</span></div>
        <div className="sample-foot"><span aria-hidden="true">↳</span> Illustration, not your live ledger</div>
      </div>
    </div>
    <footer className="footnote"><span>ACME / BILLING CONSOLE</span><span>Built for the Next.js course project</span></footer>
  </main>;
}
