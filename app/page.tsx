import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Plus } from "lucide-react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { InvoiceProof } from "@/components/invoice-proof";
import { sample, totals, money } from "@/lib/model";
import "./landing.css";

const features = [
  {
    title: "Prepare an invoice",
    text: "Add your rates, tax, and payment terms. Review the total before exporting a PDF.",
    href: "/dashboard/invoices/new",
  },
  {
    title: "Follow the money",
    text: "See which bills have cleared and which clients still owe you a payment.",
    href: "/dashboard/invoices",
  },
  {
    title: "Keep client records",
    text: "Save billing details once and reuse them on the next job.",
    href: "/dashboard/clients",
  },
];
export default function Landing() {
  const { invoices } = sample();
  const proof = {
    ...invoices[0],
    invoice_date: "2026-06-12",
    due_date: "2026-07-12",
    items: [
      { description: "Brand strategy", quantity: 1, unit_price: 1200 },
      { description: "Visual identity", quantity: 1, unit_price: 900 },
      { description: "Design assets", quantity: 1, unit_price: 350 },
    ],
  };
  const paid = invoices.filter((invoice) => invoice.status === "Paid");
  return (
    <>
      <header className="public-nav">
        <div className="container">
          <Brand />
          <nav>
            <a href="#features">Features</a>
            <a href="#pricing">Pricing</a>
            <Link href="/login">Log in</Link>
          </nav>
          <Button asChild>
            <Link href="/signup">
              Get Started <ArrowRight size={16} />
            </Link>
          </Button>
        </div>
      </header>
      <main>
        <section className="hero container">
          <div className="hero-copy">
            <h1>Create Professional Invoices in Seconds.</h1>
            <p>
              Bill for the work you’ve done. Track what clients owe, record
              payments, and keep a copy of every invoice.
            </p>
            <div className="actions">
              <Button asChild>
                <Link href="/dashboard">
                  Start Creating Invoices <ArrowRight size={17} />
                </Link>
              </Button>
              <Button asChild variant="outline">
                <a href="#features">Explore Features</a>
              </Button>
            </div>
            <p className="demo-note">Try the workspace without an account.</p>
          </div>
          <InvoiceProof invoice={proof} />
        </section>
        <section className="features" id="features">
          <div className="container">
            <h2>Inside the workspace</h2>
            <div className="feature-grid">
              {features.map((f) => (
                <article key={f.title}>
                  <h3>
                    <Link href={f.href}>
                      {f.title}
                      <ArrowUpRight size={18} />
                    </Link>
                  </h3>
                  <p>{f.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section className="container lower">
          <h2>Forma Studio’s ledger</h2>
          <div className="preview">
            <div className="preview-head">
              <b>Sample accounts</b>
              <Link href="/dashboard">
                Open demo <ArrowUpRight size={16} />
              </Link>
            </div>
            <div className="metrics">
              {[
                [
                  "Total revenue",
                  money(paid.reduce((sum, i) => sum + totals(i).total, 0)),
                ],
                ["Total invoices", invoices.length],
                ["Paid invoices", paid.length],
                ["Pending invoices", invoices.length - paid.length],
              ].map(([k, v]) => (
                <div key={k}>
                  <small>{k}</small>
                  <strong>{v}</strong>
                </div>
              ))}
            </div>
          </div>
          <h2>How it works</h2>
          <ol className="steps">
            <li>Add your business and client details.</li>
            <li>Enter line items and review the live total.</li>
            <li>Download your invoice and track its payment.</li>
          </ol>
        </section>
        <section id="pricing" className="features">
          <div className="container">
            <h2>Pricing</h2>
            <div className="plans">
              {["Free", "Pro"].map((n, k) => (
                <article key={n}>
                  <h3>{n}</h3>
                  <strong>
                    ${k ? 9 : 0}
                    <small> / month</small>
                  </strong>
                  <ul>
                    {(k
                      ? [
                          "Unlimited invoices",
                          "Premium invoice templates",
                          "Business logo customization",
                          "Advanced analytics",
                          "Priority support",
                        ]
                      : [
                          "5 invoices per month",
                          "Basic invoice templates",
                          "PDF downloads",
                          "Basic client management",
                        ]
                    ).map((t) => (
                      <li key={t}>
                        <Check size={16} />
                        {t}
                      </li>
                    ))}
                  </ul>
                  <Button asChild variant={k ? "primary" : "outline"}>
                    <Link href={"/signup?plan=" + n}>Choose {n}</Link>
                  </Button>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section className="container lower">
          <h2>From a freelancer’s desk</h2>
          <blockquote>
            “I can see which invoices still need a follow-up as soon as I open
            my workspace.”
            <footer>Alex Morgan, Forma Studio · Sample testimonial</footer>
          </blockquote>
          <h2>Frequently asked questions</h2>
          {[
            [
              "Can I try InvoicePro without an account?",
              "Yes. Start creating invoices in the sample workspace. Demo changes are saved in this browser.",
            ],
            [
              "How do I export an invoice?",
              "Open an invoice and select Download PDF. You can also export directly from its live preview.",
            ],
            [
              "Will I be charged for Pro?",
              "This college project demonstrates both pricing plans without collecting payments.",
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <Plus size={16} />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
      </main>
      <footer className="site-foot container">
        <Brand />
        <a href="#features">Features</a>
        <a href="#pricing">Pricing</a>
        <Link href="/dashboard">Dashboard</Link>
      </footer>
    </>
  );
}
