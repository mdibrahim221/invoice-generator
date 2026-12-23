"use client";
import { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { Client, Data, Profile } from "@/lib/model";
import { Field } from "./invoice";
import { Button } from "./ui/button";
export function Clients({
  data,
  save,
  del,
}: {
  data: Data;
  save: (c: Client) => Promise<boolean>;
  del: (c: Client) => void;
}) {
  const [q, setQ] = useState(""),
    [edit, setEdit] = useState<Client | null>(null),
    [busy, setBusy] = useState(false);
  const rows = data.clients.filter((c) =>
    (c.name + c.email).toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <div className="panel">
      <div className="row">
        <input
          aria-label="Search clients"
          placeholder="Search clients…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <Button
          onClick={() =>
            setEdit({
              id: crypto.randomUUID(),
              name: "",
              email: "",
              phone: "",
              address: "",
            })
          }
        >
          <Plus size={16} />
          Add client
        </Button>
      </div>
      {edit && (
        <form
          className="subform"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            if (await save(edit)) setEdit(null);
            setBusy(false);
          }}
        >
          <h3>Client details</h3>
          <div className="form-grid">
            {(["name", "email", "phone", "address"] as const).map((k) => (
              <Field label={k} key={k}>
                <input
                  required={k === "name" || k === "email"}
                  type={k === "email" ? "email" : "text"}
                  value={edit[k]}
                  onChange={(e) => setEdit({ ...edit, [k]: e.target.value })}
                />
              </Field>
            ))}
          </div>
          <div className="actions">
            <Button disabled={busy}>Save client</Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setEdit(null)}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {["Client", "Email", "Phone", "Invoices", "Actions"].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td>{c.email}</td>
                <td>{c.phone || "—"}</td>
                <td>
                  {data.invoices.filter((i) => i.client_id === c.id).length}
                </td>
                <td>
                  <button
                    aria-label={"Edit " + c.name}
                    onClick={() => setEdit(c)}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    aria-label={"Delete " + c.name}
                    onClick={() => del(c)}
                  >
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p>No matching clients. Add a client to start.</p>}
      </div>
    </div>
  );
}
export function Settings({
  profile,
  save,
  notify,
}: {
  profile: Profile;
  save: (p: Profile) => Promise<boolean>;
  notify: (s: string) => void;
}) {
  const [p, setP] = useState(profile),
    [busy, setBusy] = useState(false);
  return (
    <form
      className="panel settings"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        await save(p);
        setBusy(false);
      }}
    >
      <h3>Business profile</h3>
      <div className="form-grid">
        {(
          [
            "full_name",
            "business_name",
            "email",
            "business_address",
            "prefix",
            "tax_rate",
            "terms",
          ] as const
        ).map((k, j) => (
          <Field
            label={
              [
                "Full name",
                "Business name",
                "Business email",
                "Business address",
                "Invoice prefix",
                "Default tax (%)",
                "Payment terms",
              ][j]
            }
            key={k}
          >
            <input
              required={[
                "full_name",
                "business_name",
                "email",
                "prefix",
              ].includes(k)}
              type={
                k === "email" ? "email" : k === "tax_rate" ? "number" : "text"
              }
              min="0"
              max="100"
              step=".01"
              value={p[k]}
              onChange={(e) =>
                setP({
                  ...p,
                  [k]:
                    k === "tax_rate" ? Number(e.target.value) : e.target.value,
                })
              }
            />
          </Field>
        ))}
        <Field label="Default currency">
          <select
            value={p.currency}
            onChange={(e) => setP({ ...p, currency: e.target.value })}
          >
            {["USD", "EUR", "GBP", "CAD", "AUD", "INR"].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Business logo (PNG or JPEG, up to 500 KB)">
        <input
          type="file"
          accept="image/png,image/jpeg"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            if (
              f.size > 500000 ||
              !["image/png", "image/jpeg"].includes(f.type)
            ) {
              notify("Choose a PNG or JPEG under 500 KB.");
              return;
            }
            const reader = new FileReader();
            reader.onload = () =>
              setP((v) => ({ ...v, logo_url: String(reader.result) }));
            reader.readAsDataURL(f);
          }}
        />
      </Field>
      {p.logo_url && (
        <img className="receipt-logo" src={p.logo_url} alt="Business logo" />
      )}
      <Button disabled={busy}>Save changes</Button>
    </form>
  );
}
