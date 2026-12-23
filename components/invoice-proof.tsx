"use client";
import { useState } from "react";
import { Download } from "lucide-react";
import { Invoice, money, totals, shortDate } from "@/lib/model";
import { downloadInvoice } from "@/lib/pdf";

export function InvoiceProof({ invoice }: { invoice: Invoice }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function exportProof() {
    setBusy(true);
    setError("");
    try {
      await downloadInvoice(invoice);
    } catch {
      setError("Couldn’t generate the PDF. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <figure className="proof">
      <div className="proof-desk">
        <article className="proof-sheet" aria-label="Sample invoice">
          <header>
            <span className="forma-mark" aria-hidden="true">
              F.
            </span>
            <b>{invoice.business.business_name}</b>
            <span>Invoice</span>
          </header>
          <div className="proof-number">{invoice.invoice_number}</div>
          <dl>
            <div>
              <dt>Billed to</dt>
              <dd>{invoice.client.name}</dd>
            </div>
            <div>
              <dt>Issued</dt>
              <dd>{shortDate(invoice.invoice_date)}</dd>
            </div>
          </dl>
          <div className="proof-items">
            <div>
              <small>Description</small>
              <small>Amount</small>
            </div>
            {invoice.items.map((item) => (
              <div key={item.description}>
                <span>{item.description}</span>
                <span>{money(item.quantity * item.unit_price)}</span>
              </div>
            ))}
          </div>
          <div className="proof-total">
            <span>Total USD</span>
            <strong>{money(totals(invoice).total)}</strong>
          </div>
          <div className="ink-stamp">Paid in full</div>
        </article>
      </div>
      <figcaption>
        <span>Forma Studio / Sample invoice</span>
        <button disabled={busy} onClick={exportProof}>
          <Download size={14} />
          {busy ? "Exporting…" : "Download PDF"}
        </button>
      </figcaption>
      {error && <p role="alert">{error}</p>}
    </figure>
  );
}
