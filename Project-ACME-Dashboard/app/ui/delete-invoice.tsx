'use client';

import { useRef } from 'react';
import { deleteAction } from '../actions';

export default function DeleteInvoice({id, customer}: {id: string; customer: string}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return <>
    <button className="text-button delete-trigger" type="button" aria-label={`Delete invoice for ${customer}`} onClick={() => dialog.current?.showModal()}>Delete</button>
    <dialog ref={dialog} aria-labelledby={`delete-${id}`}>
      <p className="eyebrow">Ledger / Remove record</p>
      <h3 id={`delete-${id}`}>Delete invoice?</h3>
      <p className="subtle">The invoice for <strong>{customer}</strong> will be permanently removed from the ledger.</p>
      <div className="dialog-actions">
        <form method="dialog"><button className="secondary" autoFocus>Keep invoice</button></form>
        <form action={deleteAction}><input type="hidden" name="id" value={id}/><button className="danger">Delete invoice</button></form>
      </div>
    </dialog>
  </>;
}
