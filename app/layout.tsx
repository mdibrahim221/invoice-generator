import "./globals.css";
export const metadata = {
  title: "InvoicePro — Smart Invoice Generator & Manager",
  description:
    "Create invoices, manage clients, and track payments in one workspace.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
