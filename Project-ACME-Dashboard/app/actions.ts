'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createInvoice, removeInvoice, requireSession, signIn, signOut, updateInvoice } from '../lib/store';

function entry(form: FormData): {customer:string;cents:number;status:"paid"|"pending"} | null {
  const customer = String(form.get('customer') ?? '').trim();
  const amount = String(form.get('amount') ?? '');
  const status = form.get('status');
  if (!customer || customer.length > 100 || !/^\d{1,6}(\.\d{1,2})?$/.test(amount) || (status !== 'paid' && status !== 'pending')) return null;
  const [whole, fraction = ''] = amount.split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return cents > 0 && cents <= 99999999 ? {customer, cents, status} : null;
}
function invoiceId(form: FormData) {
  const value = String(form.get('id') ?? '');
  return /^[0-9a-f]{24}$/.test(value) ? value : null;
}
export async function loginAction(form: FormData) {
  const password = form.get('password');
  if (typeof password !== 'string' || password.length > 256 || !(await signIn(password))) redirect('/login?result=invalid');
  redirect('/dashboard');
}
export async function logoutAction() {
  await signOut();
  redirect('/login');
}
export async function createAction(form: FormData) {
  await requireSession();
  const data = entry(form);
  if (!data) redirect('/dashboard/invoices?result=invalid&new=1#invoice-customer');
  await createInvoice(data.customer, data.cents, data.status);
  revalidatePath('/dashboard');
  revalidatePath('/dashboard/invoices');
  redirect('/dashboard/invoices?result=created');
}
export async function editAction(form: FormData) {
  await requireSession();
  const data = entry(form), id = invoiceId(form);
  if (!data || !id) redirect('/dashboard/invoices?result=invalid');
  if (!(await updateInvoice(id,data.customer,data.cents,data.status))) redirect('/dashboard/invoices?result=missing');
  revalidatePath('/dashboard');
  revalidatePath('/dashboard/invoices');
  redirect('/dashboard/invoices?result=updated');
}
export async function deleteAction(form: FormData) {
  await requireSession();
  const id = invoiceId(form);
  if (!id || !(await removeInvoice(id))) redirect('/dashboard/invoices?result=missing');
  revalidatePath('/dashboard');
  revalidatePath('/dashboard/invoices');
  redirect('/dashboard/invoices?result=deleted');
}
