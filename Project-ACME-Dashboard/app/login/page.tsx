import Link from 'next/link';
import { redirect } from 'next/navigation';
import { loginAction } from '../actions';
import { isSignedIn } from '../../lib/store';
import AcmeLogo from '../ui/acme-logo';

export default async function Login({searchParams}: {searchParams: Promise<{result?: string}>}) {
  if (await isSignedIn()) redirect('/dashboard');
  const { result } = await searchParams;
  return <main className="shell public-shell">
    <header className="masthead"><AcmeLogo/><Link className="quiet-link" href="/">← Home</Link></header>
    <div className="sign-in">
      <section className="sign-side"><p className="eyebrow"><i/> Protected workspace</p><p className="display">The ledger<br/> <em>is yours.</em></p><p className="lede">Sign in to manage invoices, see what’s paid and keep track of what’s outstanding.</p></section>
      <section className="panel login-panel">
        <p className="eyebrow">01 / Access</p><h1>Demo sign-in</h1>
        <p className="subtle">Enter the password for this course demonstration.</p>
        {result === 'invalid' && <p className="notice problem" role="alert">Could not sign in. Check the demo password.</p>}
        <form action={loginAction} className="stack"><label>Demo password<input required name="password" type="password" autoComplete="current-password" maxLength={256}/></label><button className="primary">Sign in <span aria-hidden="true">→</span></button></form>
      </section>
    </div>
  </main>;
}
