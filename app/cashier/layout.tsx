import { AdminShell } from "@/components/shared/AdminShell";

export default function CashierLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminShell>{children}</AdminShell>;
}
