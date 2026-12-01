import { CustomerProvider } from "@/components/customer/CustomerContext";

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <CustomerProvider>
      <div className="customer-shell flex min-h-dvh flex-col bg-background">
        <main className="flex-1">{children}</main>
      </div>
    </CustomerProvider>
  );
}
