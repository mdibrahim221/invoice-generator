export type Client = {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
};
export type Profile = {
  full_name: string;
  business_name: string;
  email: string;
  business_address: string;
  logo_url: string;
  currency: string;
  tax_rate: number;
  terms: string;
  prefix: string;
};
export type Item = {
  description: string;
  quantity: number;
  unit_price: number;
};
export type Invoice = {
  id: string;
  invoice_number: string;
  invoice_date: string;
  due_date: string;
  client_id: string;
  client: Client;
  business: Profile;
  items: Item[];
  tax_rate: number;
  discount: number;
  notes: string;
  terms: string;
  status: "Paid" | "Pending";
  created_at: string;
};
export type Data = { profile: Profile; clients: Client[]; invoices: Invoice[] };
export const blank: Profile = {
  full_name: "",
  business_name: "",
  email: "",
  business_address: "",
  logo_url: "",
  currency: "USD",
  tax_rate: 0,
  terms: "Payment due within 30 days.",
  prefix: "INV",
};
export const date = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export const round = (n: number) =>
  Math.round((n + Number.EPSILON) * 100) / 100;
export function totals(i: Invoice) {
  const subtotal = round(
    i.items.reduce((v, x) => v + round(x.quantity * x.unit_price), 0),
  );
  const tax = round((subtotal * i.tax_rate) / 100);
  return {
    subtotal,
    tax,
    total: round(Math.max(0, subtotal + tax - i.discount)),
  };
}
export const status = (i: Invoice) =>
  i.status === "Pending" && i.due_date < date() ? "Overdue" : i.status;
export const money = (value: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency }).format(value);
export const shortDate = (v: string) =>
  new Date(v + "T12:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
export function sample(): Data {
  const profile = {
    ...blank,
    full_name: "Alex Morgan",
    business_name: "Forma Studio",
    email: "hello@forma.example",
    business_address: "Portland, OR",
  };
  const clients = [
    "Acme Studio",
    "Northstar Co.",
    "Layers Design",
    "Orbit Media",
  ].map((name, k) => ({
    id: "sample-" + k,
    name,
    email:
      "billing@" + ["acme", "northstar", "layers", "orbit"][k] + ".example",
    address: "New York, NY",
    phone: "",
  }));
  const invoices = Array.from({ length: 12 }, (_, k) => {
    const day = new Date();
    day.setDate(day.getDate() - k * 13);
    const due = new Date(day);
    due.setDate(due.getDate() + 30);
    return {
      id: "inv-" + k,
      invoice_number: "INV-" + String(48 - k).padStart(4, "0"),
      invoice_date: date(day),
      due_date: date(due),
      created_at: day.toISOString(),
      business: profile,
      client: clients[k % 4],
      client_id: clients[k % 4].id,
      items: [
        {
          description: [
            "Brand strategy",
            "Website design",
            "Design retainer",
            "Creative direction",
          ][k % 4],
          quantity: 1,
          unit_price: [2450, 1800, 3200, 950, 1600][k % 5],
        },
      ],
      tax_rate: 0,
      discount: 0,
      notes: "Thank you for your business.",
      terms: profile.terms,
      status: k % 4 === 1 ? ("Pending" as const) : ("Paid" as const),
    };
  });
  return { profile, clients, invoices };
}
