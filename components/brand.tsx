import Link from "next/link";
import { Layers2 } from "lucide-react";
export function Brand() {
  return (
    <Link className="brand" href="/">
      <span className="brand-icon">
        <Layers2 size={22} strokeWidth={2.6} />
      </span>
      InvoicePro
    </Link>
  );
}
