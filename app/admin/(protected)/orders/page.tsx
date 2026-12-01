import { OwnerSection } from "@/components/admin/OwnerSection";
import { businessDateOffset } from "@/lib/business-day";
import { z } from "zod";
export default async function Page({searchParams}:{searchParams:Promise<{status?:string;source?:string;order?:string;from?:string}>}) {
  const query=await searchParams;
  const initialStatus=["pending_payment","paid","kitchen_processing","completed"].includes(query.status??"")?query.status:"";
  const initialSource=["takeaway","dinein"].includes(query.source??"")?query.source:"";
  const order=Number(query.order);
  const initialFrom=query.from && z.iso.date().safeParse(query.from).success && query.from<=businessDateOffset() ? query.from : undefined;
  return <OwnerSection section="orders" initialStatus={initialStatus} initialSource={initialSource} initialOrder={Number.isSafeInteger(order)&&order>0?order:undefined} initialFrom={initialFrom}/>;
}
