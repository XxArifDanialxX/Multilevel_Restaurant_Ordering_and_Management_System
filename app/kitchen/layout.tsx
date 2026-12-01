import { AdminShell } from "@/components/shared/AdminShell";

export default function KitchenLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminShell>{children}</AdminShell>;
}
