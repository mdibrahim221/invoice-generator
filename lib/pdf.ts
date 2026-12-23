import { Invoice, money, totals, status } from "./model";
export async function downloadInvoice(i: Invoice) {
  const [{ jsPDF }, { default: table }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const pdf = new jsPDF();
  const f = (n: number) => money(n, i.business.currency);
  const t = totals(i);
  let y = 20;
  function line(s: string, size = 11) {
    pdf.setFontSize(size);
    for (const l of pdf.splitTextToSize(s, 174)) {
      if (y > 277) {
        pdf.addPage();
        y = 20;
      }
      pdf.text(l, 18, y);
      y += size * 0.48 + 2;
    }
  }
  if (i.business.logo_url) {
    pdf.addImage(i.business.logo_url, 164, 13, 26, 16, undefined, "FAST");
  }
  line("INVOICE", 26);
  line(i.invoice_number + "   |   " + status(i));
  line("Issued " + i.invoice_date + "    Due " + i.due_date);
  line("From: " + i.business.business_name);
  line(i.business.email + "   " + i.business.business_address);
  line("Bill to: " + i.client.name);
  line(i.client.email + "   " + i.client.address);
  table(pdf, {
    startY: y + 3,
    head: [["Description", "Qty", "Rate", "Amount"]],
    body: i.items.map((x) => [
      x.description,
      x.quantity,
      f(x.unit_price),
      f(x.quantity * x.unit_price),
    ]),
    headStyles: { fillColor: [79, 70, 229] },
  });
  y =
    (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable
      .finalY + 12;
  line("Subtotal   " + f(t.subtotal));
  line("Tax (" + i.tax_rate + "%)   " + f(t.tax));
  line("Discount   " + f(i.discount));
  line("Total   " + f(t.total), 18);
  if (i.notes) line(i.notes);
  if (i.terms) line(i.terms);
  pdf.save(i.invoice_number + ".pdf");
}
