import { createClient } from "@supabase/supabase-js";
import { blank, Client, Data, Invoice, Profile, totals } from "./model";
export const db =
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ? createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      )
    : null;
export async function readCloud(
  uid: string,
  email: string,
  name: string,
): Promise<Data> {
  const [p, c, i] = await Promise.all([
    db!.from("profiles").select("*").eq("id", uid).maybeSingle(),
    db!
      .from("clients")
      .select("*")
      .eq("user_id", uid)
      .order("created_at", { ascending: false }),
    db!
      .from("invoices")
      .select("*,invoice_items(*)")
      .eq("user_id", uid)
      .order("created_at", { ascending: false }),
  ]);
  for (const r of [p, c, i]) if (r.error) throw r.error;
  return {
    profile: { ...blank, full_name: name, email, ...p.data },
    clients: c.data as Client[],
    invoices: (i.data || []).map((row) => ({
      ...row,
      items: row.invoice_items.sort(
        (a: { position: number }, b: { position: number }) =>
          a.position - b.position,
      ),
    })) as Invoice[],
  };
}
export async function persist(
  uid: string,
  kind: "client" | "invoice" | "profile",
  value: Client | Invoice | Profile,
  remove = false,
) {
  const table = { client: "clients", invoice: "invoices", profile: "profiles" }[
    kind
  ];
  let result;
  if (remove)
    result = await db!
      .from(table)
      .delete()
      .eq("id", (value as Client).id)
      .eq("user_id", uid);
  else if (kind === "invoice") {
    const i = value as Invoice;
    result = await db!.rpc("save_invoice", { doc: { ...i, ...totals(i) } });
  } else
    result = await db!
      .from(table)
      .upsert(
        kind === "profile" ? { ...value, id: uid } : { ...value, user_id: uid },
      );
  if (result.error) throw result.error;
}
