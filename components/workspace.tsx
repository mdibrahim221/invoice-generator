"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  Users,
  Settings as Gear,
  Plus,
  Download,
  Pencil,
  Trash2,
  LogOut,
  ArrowRight,
  Menu,
  X,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Brand } from "./brand";
import { Button } from "./ui/button";
import { Clients, Settings } from "./management";
import { Editor, Receipt } from "./invoice";
import {
  Client,
  Data,
  Invoice,
  Profile,
  sample,
  totals,
  status,
  money,
  shortDate,
} from "@/lib/model";
import { db, readCloud, persist } from "@/lib/db";
import { downloadInvoice } from "@/lib/pdf";
const nav = [
  ["Overview", "", LayoutDashboard],
  ["Invoices", "invoices", FileText],
  ["Clients", "clients", Users],
  ["Settings", "settings", Gear],
] as const;
const base = "/dashboard",
  key = "invoicepro.demo.v1";
export function Workspace({ path }: { path: string[] }) {
  const router = useRouter(),
    [data, setData] = useState<Data | null>(null),
    [uid, setUid] = useState(""),
    [error, setError] = useState(""),
    [toast, setToast] = useState(""),
    [open, setOpen] = useState(false),
    [query, setQuery] = useState(""),
    [filter, setFilter] = useState("All"),
    [day, setDay] = useState(""),
    [confirm, setConfirm] = useState<{
      kind: "client" | "invoice";
      value: Client | Invoice;
    } | null>(null),
    [working, setWorking] = useState(false),
    [currency, setCurrency] = useState("");
  const section = path[0] || "",
    id = path[1],
    edit = path[2] === "edit";
  useEffect(() => {
    let live = true;
    async function load() {
      try {
        const r = db ? await db.auth.getSession() : null;
        if (r?.error) throw r.error;
        const u = r?.data.session?.user;
        const raw = u ? null : localStorage.getItem(key);
        const v = u
          ? await readCloud(
              u.id,
              u.email || "",
              u.user_metadata.full_name || "",
            )
          : raw
            ? (JSON.parse(raw) as Data)
            : sample();
        if (live) {
          setUid(u?.id || "");
          setData(v);
        }
      } catch (e) {
        if (live) setError((e as Error).message);
      }
    }
    void load();
    const sub = db?.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT" && live) location.assign("/login");
    });
    return () => {
      live = false;
      sub?.data.subscription.unsubscribe();
    };
  }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(""), 4500);
      return () => clearTimeout(t);
    }
  }, [toast]);
  async function change(
    kind: "invoice" | "client" | "profile",
    value: Invoice | Client | Profile,
    remove = false,
  ) {
    if (!data) return false;
    try {
      if (uid) await persist(uid, kind, value, remove);
      let next = { ...data };
      if (kind === "profile") next.profile = value as Profile;
      else if (kind === "client") {
        const c = value as Client;
        next.clients = next.clients.filter((x) => x.id !== c.id);
        if (!remove) next.clients.unshift(c);
        else
          next.invoices = next.invoices.map((i) =>
            i.client_id === c.id ? { ...i, client_id: "" } : i,
          );
      } else {
        const i = value as Invoice;
        next.invoices = next.invoices.filter((x) => x.id !== i.id);
        if (!remove) {
          next.invoices.unshift(i);
          if (i.client_id && !next.clients.some((x) => x.id === i.client_id))
            next.clients = [i.client, ...next.clients];
        }
      }
      if (!uid) localStorage.setItem(key, JSON.stringify(next));
      setData(next);
      setToast(remove ? "Deleted successfully." : "Changes saved.");
      return true;
    } catch (e) {
      setToast((e as Error).message);
      return false;
    }
  }
  async function pdf(i: Invoice) {
    try {
      await downloadInvoice(i);
      setToast("PDF downloaded.");
    } catch {
      setToast("PDF export failed. Check the invoice details.");
    }
  }
  const invoice = data?.invoices.find((i) => i.id === id);
  const title =
    section === "clients"
      ? "Clients"
      : section === "settings"
        ? "Settings"
        : section === "invoices"
          ? id === "new"
            ? "Create invoice"
            : edit
              ? "Edit invoice"
              : invoice?.invoice_number || "Invoices"
          : "Dashboard";
  function list(rows: Invoice[]) {
    return (
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {[
                "Invoice",
                "Client",
                "Issued",
                "Due date",
                "Amount",
                "Status",
                "Actions",
              ].map((s) => (
                <th key={s}>{s}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((i) => (
              <tr key={i.id}>
                <td>
                  <Link href={base + "/invoices/" + i.id}>
                    {i.invoice_number}
                  </Link>
                </td>
                <td>{i.client.name}</td>
                <td>{shortDate(i.invoice_date)}</td>
                <td>{shortDate(i.due_date)}</td>
                <td>{money(totals(i).total, i.business.currency)}</td>
                <td>
                  <span className={"pill " + status(i)}>{status(i)}</span>
                </td>
                <td>
                  <div className="table-actions">
                    <Link
                      aria-label={"Edit " + i.invoice_number}
                      href={base + "/invoices/" + i.id + "/edit"}
                    >
                      <Pencil size={15} />
                    </Link>
                    <button
                      aria-label={"Download " + i.invoice_number}
                      onClick={() => pdf(i)}
                    >
                      <Download size={15} />
                    </button>
                    <button
                      aria-label={"Delete " + i.invoice_number}
                      onClick={() => setConfirm({ kind: "invoice", value: i })}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p>No matching invoices.</p>}
      </div>
    );
  }
  const inv = data?.invoices || [],
    cur = currency || data?.profile.currency || "USD",
    paid = inv.filter(
      (i) => i.status === "Paid" && i.business.currency === cur,
    ),
    revenue = paid.reduce((n, i) => n + totals(i).total, 0),
    months = Array.from({ length: 6 }, (_, k) => {
      const now = new Date(),
        d = new Date(now.getFullYear(), now.getMonth() - 5 + k, 1);
      const prefix =
        d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
      return {
        month: d.toLocaleDateString("en-US", { month: "short" }),
        revenue: paid
          .filter((i) => i.invoice_date.startsWith(prefix))
          .reduce((n, i) => n + totals(i).total, 0),
      };
    });
  return (
    <div className="workspace">
      <aside className={open ? "side opened" : "side"}>
        <Brand />
        <button
          className="close-menu"
          onClick={() => setOpen(false)}
          aria-label="Close navigation"
        >
          <X />
        </button>
        <nav>
          {nav.map(([name, slug, Icon]) => (
            <Link
              className={section === slug ? "active" : ""}
              key={name}
              href={base + (slug ? "/" + slug : "")}
              onClick={() => setOpen(false)}
            >
              <Icon size={19} />
              {name}
            </Link>
          ))}
        </nav>
        <div className="side-foot">
          <small>{uid ? "Signed in" : "Sample workspace"}</small>
          <Link href="/">
            InvoicePro home <ArrowRight size={15} />
          </Link>
          {uid ? (
            <button
              onClick={async () => {
                const r = await db!.auth.signOut();
                if (r.error) setToast(r.error.message);
              }}
            >
              <LogOut size={15} />
              Log out
            </button>
          ) : (
            <Link href="/login">Log in</Link>
          )}
        </div>
      </aside>
      <div className="work-main">
        <header className="work-top">
          <button
            className="menu"
            aria-label="Open navigation"
            onClick={() => setOpen(true)}
          >
            <Menu />
          </button>
          <span>
            Workspace / <b>{title}</b>
          </span>
          <Link
            className="avatar"
            href={base + "/settings"}
            aria-label="Profile settings"
          >
            {(data?.profile.full_name || "User")
              .split(" ")
              .map((n) => n[0])
              .join("")
              .slice(0, 2)}
          </Link>
        </header>
        <main className="content">
          <div className="row page-title">
            <h1>{title}</h1>
            {(!section || (section === "invoices" && !id)) && (
              <Button asChild>
                <Link href={base + "/invoices/new"}>
                  <Plus size={16} />
                  Create invoice
                </Link>
              </Button>
            )}
          </div>
          {error ? (
            <p role="alert">
              {error} <button onClick={() => location.reload()}>Retry</button>
            </p>
          ) : !data ? (
            <div className="skeleton" aria-label="Loading workspace" />
          ) : section === "clients" ? (
            <Clients
              data={data}
              save={(c) => change("client", c)}
              del={(c) => setConfirm({ kind: "client", value: c })}
            />
          ) : section === "settings" ? (
            <Settings
              profile={data.profile}
              save={(p) => change("profile", p)}
              notify={setToast}
            />
          ) : section === "invoices" && (id === "new" || (edit && invoice)) ? (
            <Editor
              key={id}
              data={data}
              old={invoice}
              notify={setToast}
              save={async (i) => {
                if (await change("invoice", i))
                  router.push(base + "/invoices/" + i.id);
              }}
            />
          ) : section === "invoices" && id ? (
            invoice ? (
              <>
                <div className="actions detail-actions">
                  <Button onClick={() => pdf(invoice)}>
                    <Download size={16} />
                    Download PDF
                  </Button>
                  <Button variant="outline" asChild>
                    <Link href={base + "/invoices/" + id + "/edit"}>
                      Edit invoice
                    </Link>
                  </Button>
                  {invoice.status !== "Paid" && (
                    <Button
                      variant="outline"
                      onClick={() =>
                        change("invoice", { ...invoice, status: "Paid" })
                      }
                    >
                      Mark as Paid
                    </Button>
                  )}
                </div>
                <Receipt i={invoice} />
              </>
            ) : (
              <p>
                Invoice unavailable.{" "}
                <Link href={base + "/invoices"}>View all invoices</Link>
              </p>
            )
          ) : section === "invoices" ? (
            <div className="panel">
              <div className="filters">
                <input
                  aria-label="Search invoices"
                  placeholder="Search number or client…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <select
                  aria-label="Payment status"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                >
                  {["All", "Paid", "Pending", "Overdue"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <input
                  aria-label="Invoice date"
                  type="date"
                  value={day}
                  onChange={(e) => setDay(e.target.value)}
                />
              </div>
              {list(
                inv.filter(
                  (i) =>
                    (i.invoice_number + " " + i.client.name)
                      .toLowerCase()
                      .includes(query.toLowerCase()) &&
                    (filter === "All" || status(i) === filter) &&
                    (!day || i.invoice_date === day),
                ),
              )}
            </div>
          ) : (
            <>
              <div className="metrics">
                {[
                  ["Total revenue", money(revenue, cur)],
                  ["Total invoices", inv.length],
                  [
                    "Paid invoices",
                    inv.filter((i) => i.status === "Paid").length,
                  ],
                  [
                    "Pending invoices",
                    inv.filter((i) => i.status === "Pending").length,
                  ],
                ].map(([n, v]) => (
                  <div key={n}>
                    <small>{n}</small>
                    <strong>{v}</strong>
                  </div>
                ))}
              </div>
              <div className="panel">
                <div className="row">
                  <h3>Revenue overview</h3>
                  <select
                    aria-label="Revenue currency"
                    value={cur}
                    onChange={(e) => setCurrency(e.target.value)}
                  >
                    {Array.from(
                      new Set([
                        data.profile.currency,
                        ...inv.map((i) => i.business.currency),
                      ]),
                    ).map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <ResponsiveContainer width="100%" height={235}>
                  <AreaChart data={months}>
                    <CartesianGrid strokeDasharray="4 4" vertical={false} />
                    <XAxis dataKey="month" />
                    <YAxis width={50} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#4f46e5"
                      fill="#e6e3ff"
                      strokeWidth={3}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="panel">
                <div className="row">
                  <h3>Recent invoices</h3>
                  <Link href={base + "/invoices"}>View all</Link>
                </div>
                {list(inv.slice(0, 5))}
              </div>
              <div className="panel">
                <h3>Recent activity</h3>
                {inv
                  .slice()
                  .sort((a, b) => b.created_at.localeCompare(a.created_at))
                  .slice(0, 3)
                  .map((i) => (
                    <p key={i.id}>
                      Created{" "}
                      <Link href={base + "/invoices/" + i.id}>
                        {i.invoice_number}
                      </Link>{" "}
                      for {i.client.name} ·{" "}
                      {shortDate(i.created_at.slice(0, 10))}
                    </p>
                  ))}
                {!inv.length && <p>Create an invoice to see activity here.</p>}
              </div>
            </>
          )}
        </main>
      </div>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
      {confirm && (
        <div className="modal">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            className="panel"
          >
            <h3 id="confirm-title">Delete this {confirm.kind}?</h3>
            <p>
              {confirm.kind === "client"
                ? "Existing invoices keep their billing details."
                : "This permanently removes the invoice and its items."}
            </p>
            <div className="actions">
              <Button
                autoFocus
                variant="outline"
                onClick={() => setConfirm(null)}
              >
                Cancel
              </Button>
              <Button
                disabled={working}
                onClick={async () => {
                  setWorking(true);
                  if (await change(confirm.kind, confirm.value, true))
                    setConfirm(null);
                  setWorking(false);
                }}
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
