import { notFound } from "next/navigation";
import { Account } from "@/components/account";
export default async function Page({
  params,
}: {
  params: Promise<{ account: string }>;
}) {
  const { account } = await params;
  if (
    !["login", "signup", "forgot-password", "reset-password"].includes(account)
  )
    notFound();
  return <Account mode={account} />;
}
