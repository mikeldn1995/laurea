import Link from 'next/link';
import { invoiceTotals } from '../../lib/store';

const pounds = (cents: number) => new Intl.NumberFormat('en-GB', {style: 'currency', currency: 'GBP'}).format(cents / 100);

export default async function Dashboard() {
  const sums = await invoiceTotals();
  const issued = sums.paid + sums.pending;
  const paidShare = issued === 0 ? 0 : Math.round(100 * sums.paid / issued);
  return <>
    <header className="page-head"><div><p className="eyebrow"><i/> 01 / Overview</p><h1>Dashboard overview</h1><p className="subtle">A snapshot of the money moving through your ledger.</p></div>
      <Link className="button primary" href="/dashboard/invoices?new=1"><span aria-hidden="true">＋</span> New invoice</Link>
    </header>
    <div className="totals">
      <section className="panel metric outstanding"><span className="metric-cap">01 / Open</span><h2>Total pending</h2><p>{pounds(sums.pending)}</p><span>Still to collect</span></section>
      <section className="panel metric"><span className="metric-cap">02 / Received</span><h2>Total paid</h2><p>{pounds(sums.paid)}</p><span>Marked as paid</span></section>
      <section className="panel metric"><span className="metric-cap">03 / Ledger</span><h2>Invoices</h2><p>{sums.count}</p><span>{sums.count === 1 ? '1 record' : `${sums.count} records`} across both statuses</span></section>
    </div>
    <section className="panel balance">
      <div><p className="eyebrow">Payment mix</p><h2>{issued ? `${paidShare}% paid` : 'Nothing billed yet'}</h2><p className="subtle">{issued ? 'Share of total invoice value marked as paid.' : 'Create an invoice to start tracking what’s paid and what’s outstanding.'}</p></div>
      {issued > 0 && <div className="mix" aria-label={`Paid: ${paidShare} percent; pending: ${100 - paidShare} percent`} role="img"><span style={{width: `${paidShare}%`}}/></div>}
      <Link className="quiet-link" href="/dashboard/invoices">View invoice ledger <span aria-hidden="true">→</span></Link>
    </section>
  </>;
}
