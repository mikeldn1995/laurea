import Link from 'next/link';
import { listInvoices } from '../../../lib/store';
import { createAction, editAction } from '../../actions';
import DeleteInvoice from '../../ui/delete-invoice';

const messages: Record<string, string> = {
  created: 'Invoice created.', updated: 'Invoice updated.', deleted: 'Invoice deleted.',
  missing: 'That invoice is no longer in the ledger.',
  invalid: 'Enter a customer name and an amount between £0.01 and £999,999.99, then choose a status.',
};
const pounds = (cents: number) => new Intl.NumberFormat('en-GB', {style: 'currency', currency: 'GBP'}).format(cents / 100);

function Fields({customer = '', amount = '', status = 'pending'}: {customer?: string; amount?: string; status?: string}) {
  return <>
    <label>Customer<input name="customer" defaultValue={customer} required maxLength={100} placeholder="e.g. Paper Moon Studio"/></label>
    <label>Amount (£)<input name="amount" defaultValue={amount} type="number" inputMode="decimal" required min="0.01" max="999999.99" step="0.01" placeholder="0.00"/></label>
    <label>Status<select name="status" defaultValue={status}><option value="pending">Pending</option><option value="paid">Paid</option></select></label>
  </>;
}

export default async function Invoices({searchParams}: {searchParams: Promise<{result?: string; q?: string; status?: string; new?: string}>}) {
  const [all, query] = await Promise.all([listInvoices(), searchParams]);
  const result = typeof query.result === 'string' ? query.result : '';
  const term = typeof query.q === 'string' ? query.q.trim().slice(0, 100) : '';
  const status = query.status === 'pending' || query.status === 'paid' ? query.status : '';
  const rows = all.filter(row => (!status || row.status === status) && (!term || row.customer.toLowerCase().includes(term.toLowerCase())));
  const create = query.new === '1';
  return <>
    <header className="page-head"><div><p className="eyebrow"><i/> 02 / Ledger</p><h1>Invoices</h1><p className="subtle">Manage the people, amounts and statuses in your ledger.</p></div>
      <Link className="button primary" href="/dashboard/invoices?new=1#invoice-customer"><span aria-hidden="true">＋</span> New invoice</Link>
    </header>
    {Object.prototype.hasOwnProperty.call(messages, result) && <p className={`notice ${result === 'missing' || result === 'invalid' ? 'problem' : 'success'}`} role={result === 'missing' || result === 'invalid' ? 'alert' : 'status'}>{messages[result]}</p>}
    {create && <section className="panel creator" id="invoice-customer"><div className="section-line"><div><p className="eyebrow">Ledger / Add record</p><h2>Create invoice</h2></div><Link href="/dashboard/invoices" className="quiet-link">Cancel</Link></div>
      <form className="grid-form" action={createAction}><Fields/><button className="primary">Create invoice</button></form>
    </section>}
    <section className="panel ledger">
      <header className="section-line ledger-head"><div><h2>Saved invoices</h2><p className="subtle">{rows.length} {rows.length === 1 ? 'invoice' : 'invoices'}{term || status ? ` shown of ${all.length}` : ''}</p></div></header>
      <form className="filters" action="/dashboard/invoices" method="get">
        <label>Search customers<input type="search" name="q" maxLength={100} placeholder="Find a customer…" defaultValue={term}/></label>
        <label>Filter by status<select name="status" defaultValue={status}><option value="">All statuses</option><option value="pending">Pending</option><option value="paid">Paid</option></select></label>
        <button className="secondary">Apply filters</button>
        {(term || status) && <Link href="/dashboard/invoices" className="quiet-link clear">Clear filters</Link>}
      </form>
      {all.length === 0 && <div className="empty"><span className="empty-icon" aria-hidden="true">▤</span><h3>No invoices yet.</h3><p className="subtle">Add your first fictional customer to start tracking payments.</p>
        {!create && <Link className="button secondary" href="/dashboard/invoices?new=1#invoice-customer">Create your first invoice</Link>}</div>}
      {all.length > 0 && rows.length === 0 && <div className="empty"><p>No invoices match those filters.</p><Link className="quiet-link" href="/dashboard/invoices">Clear filters</Link></div>}
      {rows.map(row => <article className="invoice" key={row.id}>
        <div className="invoice-main">
          <div className="invoice-name"><span className="eyebrow invoice-id">INV–{row.id.slice(-6).toUpperCase()}</span><h3>{row.customer}</h3></div>
          <span className={`chip ${row.status}`}>{row.status === 'paid' ? 'Paid' : 'Pending'}</span>
          <strong className="invoice-amount">{pounds(row.amount_cents)}</strong>
          <DeleteInvoice id={row.id} customer={row.customer}/>
        </div>
        <details className="invoice-edit"><summary>Edit invoice</summary>
          <form className="grid-form" action={editAction}><input type="hidden" name="id" value={row.id}/><Fields customer={row.customer} amount={(row.amount_cents / 100).toFixed(2)} status={row.status}/><button className="secondary">Save changes</button></form>
        </details>
      </article>)}
    </section>
  </>;
}
