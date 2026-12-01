import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { getOwner } from "@/lib/owner-auth";
import { idParamSchema } from "@/lib/validation";
export async function GET(_req:Request,{params}:{params:Promise<{id:string}>}) {
  if(!await getOwner())return NextResponse.json({error:"unauthorized"},{status:401});
  const parsed=idParamSchema.safeParse((await params).id);
  if(!parsed.success)return NextResponse.json({error:"invalid_id"},{status:400});
  const order=await pool.query("SELECT o.*,t.table_number,s.name AS cashier_name,s.staff_code FROM orders o LEFT JOIN tables t ON t.id=o.table_id LEFT JOIN staff s ON s.id=o.paid_by_staff_id WHERE o.id=$1",[parsed.data]);
  if(!order.rowCount)return NextResponse.json({error:"not_found"},{status:404});
  const items=await pool.query("SELECT id,name_snapshot,quantity,unit_price_cents,item_status,done_at FROM order_items WHERE order_id=$1 ORDER BY id",[parsed.data]);
  const started=await pool.query("SELECT MIN(done_at) AS preparation_started_at FROM order_items WHERE order_id=$1",[parsed.data]);
  return NextResponse.json({order:{...order.rows[0],preparation_started_at:started.rows[0]?.preparation_started_at ?? null},items:items.rows},{headers:{"Cache-Control":"no-store"}});
}
