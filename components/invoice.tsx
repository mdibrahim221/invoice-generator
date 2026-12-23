"use client";
import { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2, Download } from "lucide-react";
import { Button } from "./ui/button";
import {
  Client,
  Data,
  Invoice,
  date,
  money,
  totals,
  status,
  shortDate,
} from "@/lib/model";
import { downloadInvoice } from "@/lib/pdf";
export function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
export function Receipt({ i }: { i: Invoice }) {
  const t = totals(i),
    f = (n: number) => money(n || 0, i.business.currency);
  return (
    <article className="receipt">
      <div className="row">
        <b>
          {i.business.logo_url && (
            <img src={i.business.logo_url} alt="" className="receipt-logo" />
          )}
          {i.business.business_name || "Your business"}
        </b>
        <span className={"pill " + status(i)}>{status(i)}</span>
      </div>
      <h2>Invoice</h2>
      <b>{i.invoice_number}</b>
      <p>
        {i.business.email}
        <br />
        {i.business.business_address}
      </p>
      <hr />
      <div className="row">
        <div>
          <small>Billed to</small>
          <b>{i.client.name || "Client name"}</b>
          <p>
            {i.client.email}
            <br />
            {i.client.address}
          </p>
        </div>
        <div>
          <small>Invoice date</small>
          {i.invoice_date}
          <small>Due date</small>
          {i.due_date}
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th>Description</th>
            <th>Qty</th>
            <th>Rate</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {i.items.map((x, k) => (
            <tr key={k}>
              <td>{x.description || "Item"}</td>
              <td>{x.quantity || 0}</td>
              <td>{f(x.unit_price)}</td>
              <td>{f(x.quantity * x.unit_price)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {[
        ["Subtotal", t.subtotal],
        ["Tax (" + (i.tax_rate || 0) + "%)", t.tax],
        ["Discount", i.discount],
        ["Grand total", t.total],
      ].map(([l, v]) => (
        <div className="total-line" key={l}>
          <span>{l}</span>
          <b>{f(Number(v))}</b>
        </div>
      ))}
      {i.notes && <p>{i.notes}</p>}
      {i.terms && <p>{i.terms}</p>}
    </article>
  );
}
const schema = z
  .object({
    invoice_date: z.string().min(1),
    due_date: z.string().min(1),
    business_name: z.string().trim().min(1),
    business_address: z.string(),
    business_email: z.email(),
    client_name: z.string().trim().min(1),
    client_email: z.email(),
    client_address: z.string(),
    items: z
      .array(
        z.object({
          description: z.string().trim().min(1),
          quantity: z.number().positive(),
          unit_price: z.number().nonnegative(),
        }),
      )
      .min(1),
    tax_rate: z.number().min(0).max(100),
    discount: z.number().nonnegative(),
    notes: z.string(),
    terms: z.string(),
  })
  .refine((v) => v.due_date >= v.invoice_date, {
    message: "Due date must follow the invoice date",
    path: ["due_date"],
  })
  .refine(
    (v) =>
      v.discount <=
      v.items.reduce((a, x) => a + x.quantity * x.unit_price, 0) *
        (1 + v.tax_rate / 100) +
        0.00001,
    { message: "Discount exceeds the invoice amount", path: ["discount"] },
  );
export function Editor({
  data,
  old,
  save,
  notify,
}: {
  data: Data;
  old?: Invoice;
  save: (i: Invoice) => Promise<void>;
  notify: (s: string) => void;
}) {
  const [id] = useState(() => old?.id || crypto.randomUUID()),
    [newClient] = useState(() => crypto.randomUUID());
  const b = old?.business || data.profile,
    c = old?.client;
  const due = new Date();
  due.setDate(due.getDate() + 30);
  const number =
    old?.invoice_number ||
    b.prefix +
      "-" +
      String(
        Math.max(
          0,
          ...data.invoices.map(
            (i) => Number(i.invoice_number.split("-").pop()) || 0,
          ),
        ) + 1,
      ).padStart(4, "0");
  const {
    register,
    control,
    watch,
    setValue,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      invoice_date: old?.invoice_date || date(),
      due_date: old?.due_date || date(due),
      business_name: b.business_name,
      business_email: b.email,
      business_address: b.business_address,
      client_name: c?.name || "",
      client_email: c?.email || "",
      client_address: c?.address || "",
      items: old?.items || [{ description: "", quantity: 1, unit_price: 0 }],
      tax_rate: old?.tax_rate ?? b.tax_rate,
      discount: old?.discount || 0,
      terms: old?.terms ?? b.terms,
      notes: old?.notes || "",
    },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const v = watch(),
    match = data.clients.find(
      (x) => x.email.toLowerCase() === v.client_email.toLowerCase(),
    );
  const client: Client = {
    id: match?.id || c?.id || newClient,
    name: v.client_name,
    email: v.client_email,
    address: v.client_address,
    phone: match?.phone || c?.phone || "",
  };
  const i: Invoice = {
    id,
    client,
    client_id: client.id,
    business: {
      ...b,
      business_name: v.business_name,
      email: v.business_email,
      business_address: v.business_address,
    },
    invoice_number: number,
    invoice_date: v.invoice_date,
    due_date: v.due_date,
    items: v.items,
    tax_rate: v.tax_rate,
    discount: v.discount,
    notes: v.notes,
    terms: v.terms,
    created_at: old?.created_at || new Date().toISOString(),
    status: old?.status || "Pending",
  };
  const err = () =>
    notify("Check required fields, amounts, email addresses and dates.");
  return (
    <div className="editor">
      <form className="panel" onSubmit={handleSubmit(() => save(i), err)}>
        <h3>Invoice details</h3>
        <p>{number}</p>
        <div className="form-grid">
          {(
            [
              ["invoice_date", "Invoice date", "date"],
              ["due_date", "Due date", "date"],
              ["business_name", "Business name", "text"],
              ["business_email", "Business email", "email"],
              ["business_address", "Business address", "text"],
            ] as const
          ).map(([key, label, type]) => (
            <Field key={key} label={label}>
              <input type={type} {...register(key)} />
            </Field>
          ))}
        </div>
        <h3>Bill to</h3>
        <Field label="Saved client">
          <select
            defaultValue={c?.id || ""}
            onChange={(e) => {
              const x = data.clients.find((n) => n.id === e.target.value);
              setValue("client_name", x?.name || "");
              setValue("client_email", x?.email || "");
              setValue("client_address", x?.address || "");
            }}
          >
            <option value="">Enter client details</option>
            {data.clients.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </Field>
        <div className="form-grid">
          {(
            [
              ["client_name", "Client name"],
              ["client_email", "Client email"],
              ["client_address", "Client address"],
            ] as const
          ).map(([k, label]) => (
            <Field key={k} label={label}>
              <input {...register(k)} />
            </Field>
          ))}
        </div>
        <h3>Invoice items</h3>
        {fields.map((x, k) => (
          <div className="item-row" key={x.id}>
            <Field label="Description">
              <input {...register(`items.${k}.description`)} />
            </Field>
            <Field label="Qty">
              <input
                type="number"
                step="any"
                {...register(`items.${k}.quantity`, { valueAsNumber: true })}
              />
            </Field>
            <Field label="Unit price">
              <input
                type="number"
                step=".01"
                {...register(`items.${k}.unit_price`, { valueAsNumber: true })}
              />
            </Field>
            <button
              type="button"
              aria-label="Remove item"
              disabled={fields.length === 1}
              onClick={() => remove(k)}
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            append({ description: "", quantity: 1, unit_price: 0 })
          }
        >
          <Plus size={15} />
          Add item
        </Button>
        <div className="form-grid">
          <Field label="Tax (%)">
            <input
              type="number"
              step=".01"
              {...register("tax_rate", { valueAsNumber: true })}
            />
          </Field>
          <Field label="Discount amount">
            <input
              type="number"
              step=".01"
              {...register("discount", { valueAsNumber: true })}
            />
          </Field>
        </div>
        <Field label="Notes">
          <textarea {...register("notes")} />
        </Field>
        <Field label="Payment terms">
          <textarea {...register("terms")} />
        </Field>
        <div className="actions">
          <Button disabled={isSubmitting}>Save Invoice</Button>
          <Button
            variant="outline"
            type="button"
            onClick={handleSubmit(async () => {
              try {
                await downloadInvoice(i);
                notify("PDF downloaded");
              } catch {
                notify("PDF export failed. Check the business logo.");
              }
            }, err)}
          >
            <Download size={16} />
            Download PDF
          </Button>
        </div>
      </form>
      <div>
        <h3 className="preview-label">Live preview</h3>
        <Receipt i={i} />
      </div>
    </div>
  );
}
