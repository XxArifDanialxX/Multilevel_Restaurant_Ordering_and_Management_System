import { redirect } from "next/navigation";
import { TableGate } from "@/components/customer/TableGate";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ table?: string }>;
}) {
  const { table } = await searchParams;
  if (table) {
    redirect(`/menu?table=${encodeURIComponent(table)}`);
  }

  return <TableGate continueToMenu />;
}
