'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logoutAction } from '../actions';

export default function ConsoleNav() {
  const path = usePathname();
  return <nav className="console-nav" aria-label="Dashboard">
    <Link href="/dashboard" aria-current={path === '/dashboard' ? 'page' : undefined}>Overview</Link>
    <Link href="/dashboard/invoices" aria-current={path === '/dashboard/invoices' ? 'page' : undefined}>Invoices</Link>
    <form action={logoutAction}><button className="text-button">Sign out <span aria-hidden="true">↗</span></button></form>
  </nav>;
}
