import { NextResponse } from "next/server";
import { z } from "zod";
import { pool } from "@/lib/db";
import { requireOwner } from "@/lib/owner-auth";
import { businessDateOffset } from "@/lib/business-day";

export const dynamic = "force-dynamic";
const dateSchema = z.iso.date();
const businessDate = "((paid_at AT TIME ZONE 'Asia/Kuala_Lumpur') - interval '6 hours')::date";
const expenseDate = "expense_date::date";
const allowed = new Set(["overview", "sales", "expenses", "orders", "menu-performance", "menu", "cashier", "staff", "activity"]);
const orderFilters = z.object({
  q: z.string().trim().max(40),
  status: z.enum(["","pending_payment","paid","kitchen_processing","completed"]),
  source: z.enum(["","takeaway","dinein"]),
  payment: z.enum(["","paid","unpaid"]),
});

type Row = Record<string, unknown>;
async function rows(sql: string, params: unknown[] = []) { return (await pool.query<Row>(sql, params)).rows; }
function number(value: unknown) { return Number(value ?? 0); }
function period(url: URL) {
  const today = businessDateOffset();
  const from = url.searchParams.get("from") ?? today;
  const to = url.searchParams.get("to") ?? from;
  if (!dateSchema.safeParse(from).success || !dateSchema.safeParse(to).success || from > to) throw new Error("invalid_dates");
  return { from, to };
}
function page(url: URL) { return Math.min(1000, Math.max(0, Math.floor(Number(url.searchParams.get("page") ?? 0) || 0))); }

export async function GET(req: Request, { params }: { params: Promise<{ section: string }> }) {
  const auth = await requireOwner();
  if (!auth.owner) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { section } = await params;
  if (!allowed.has(section)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const url = new URL(req.url);
  let dates: { from: string; to: string };
  try { dates = period(url); } catch { return NextResponse.json({ error: "invalid_dates" }, { status: 400 }); }
  const { from, to } = dates;
  try {
    if (section === "overview" || section === "sales") {
      const businessToday = businessDateOffset();
      const metricFrom = section === "overview" ? businessToday : from;
      const metricTo = section === "overview" ? businessToday : to;
      const [summary] = await rows(`SELECT COALESCE(SUM(total_cents),0)::bigint AS sales_cents, COUNT(*)::int AS paid_count, COALESCE(ROUND(SUM(total_cents)::numeric / NULLIF(COUNT(*),0)),0)::bigint AS average_cents,
        COALESCE(SUM(total_cents) FILTER (WHERE payment_method='cash'),0)::bigint AS cash_cents, COALESCE(SUM(total_cents) FILTER (WHERE payment_method='qr'),0)::bigint AS cashless_cents
        FROM orders WHERE paid_at IS NOT NULL AND ${businessDate} BETWEEN $1::date AND $2::date`, [metricFrom, metricTo]);
      const [previous] = await rows(`SELECT COALESCE(SUM(total_cents),0)::bigint AS sales_cents, COUNT(*)::int AS paid_count FROM orders WHERE paid_at IS NOT NULL AND ${businessDate} BETWEEN ($1::date - ($2::date - $1::date + 1)) AND ($1::date - 1)`, [metricFrom, metricTo]);
      const chartFrom = section === "overview" ? businessDateOffset(59) : from;
      const chartTo = section === "overview" ? businessToday : to;
      const daily = await rows(`SELECT ${businessDate}::text AS day, SUM(total_cents)::bigint AS sales_cents, COUNT(*)::int AS paid_count FROM orders WHERE paid_at IS NOT NULL AND ${businessDate} BETWEEN $1::date AND $2::date GROUP BY 1 ORDER BY 1`, [chartFrom, chartTo]);
      const previousDaily = section === "sales" ? await rows(`SELECT ${businessDate}::text AS day, SUM(total_cents)::bigint AS sales_cents, COUNT(*)::int AS paid_count FROM orders WHERE paid_at IS NOT NULL AND ${businessDate} BETWEEN ($1::date - ($2::date - $1::date + 1)) AND ($1::date - 1) GROUP BY 1 ORDER BY 1`, [from, to]) : [];
      const hourly = section === "sales" && from === to ? await rows(`SELECT to_char(paid_at AT TIME ZONE 'Asia/Kuala_Lumpur','HH24') AS hour, SUM(total_cents)::bigint AS sales_cents, COUNT(*)::int AS paid_count FROM orders WHERE paid_at IS NOT NULL AND ${businessDate}=$1::date GROUP BY 1 ORDER BY 1`,[from]) : [];
      const orderHours = (section === "overview" || from === to) ? await rows(`SELECT to_char(created_at AT TIME ZONE 'Asia/Kuala_Lumpur','HH24') AS hour, COUNT(*)::int AS order_count FROM orders WHERE ((created_at AT TIME ZONE 'Asia/Kuala_Lumpur') - interval '6 hours')::date=$1::date GROUP BY 1 ORDER BY 1`, [section === "overview" ? businessToday : from]) : [];
      const categorySales = section === "overview" ? await rows(`SELECT COALESCE(c.name,'Tidak diketahui') AS category, SUM(oi.quantity)::int AS quantity, SUM(oi.quantity::bigint * oi.unit_price_cents)::bigint AS revenue_cents FROM order_items oi JOIN orders o ON o.id=oi.order_id LEFT JOIN categories c ON c.id=oi.category_id_snapshot WHERE o.paid_at IS NOT NULL AND ${businessDate.replaceAll("paid_at", "o.paid_at")}=$1::date GROUP BY c.name ORDER BY revenue_cents DESC`, [businessToday]) : [];
      const topItems = section === "overview" ? await rows(`SELECT oi.name_snapshot AS name, SUM(oi.quantity)::int AS quantity, SUM(oi.quantity::bigint * oi.unit_price_cents)::bigint AS revenue_cents FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE o.paid_at IS NOT NULL AND ${businessDate.replaceAll("paid_at", "o.paid_at")} BETWEEN $1::date AND $2::date GROUP BY oi.name_snapshot ORDER BY quantity DESC, revenue_cents DESC LIMIT 5`, [businessDateOffset(6), businessToday]) : [];
      const [spending] = section === "overview" ? await rows(`SELECT COALESCE(SUM(amount_cents),0)::bigint AS expense_cents FROM expenses WHERE deleted_at IS NULL AND ${expenseDate} BETWEEN $1::date AND $2::date`, [businessToday, businessToday]) : [{ expense_cents: 0 }];
      const [ops] = section === "overview" ? await rows(`SELECT COUNT(*) FILTER(WHERE status='pending_payment')::int AS pending, COUNT(*) FILTER(WHERE status='paid')::int AS paid, COUNT(*) FILTER(WHERE status='kitchen_processing')::int AS cooking, COUNT(*) FILTER(WHERE status='completed' AND ((completed_at AT TIME ZONE 'Asia/Kuala_Lumpur') - interval '6 hours')::date = $1::date)::int AS completed, COUNT(*) FILTER(WHERE is_takeaway AND ((created_at AT TIME ZONE 'Asia/Kuala_Lumpur') - interval '6 hours')::date = $1::date)::int AS takeaway, MIN(((created_at AT TIME ZONE 'Asia/Kuala_Lumpur') - interval '6 hours')::date) FILTER(WHERE status IN ('pending_payment','paid','kitchen_processing'))::text AS oldest_active_day FROM orders`, [businessToday]) : [{}];
      const [availability] = section === "overview" ? await rows("SELECT COUNT(*) FILTER(WHERE NOT is_available)::int AS sold_out FROM menu_items WHERE archived_at IS NULL") : [{}];
      const [attention] = section === "overview" ? await rows(`SELECT
        (SELECT COUNT(*)::int FROM orders WHERE status='pending_payment' AND created_at < now() - interval '30 minutes') AS overdue_payment,
        (SELECT COUNT(*)::int FROM orders WHERE status='kitchen_processing' AND paid_at < now() - interval '45 minutes') AS overdue_kitchen,
        (SELECT COUNT(*)::int FROM cashier_shifts WHERE ended_at IS NULL) AS open_shifts`) : [{}];
      const recentOrders = section === "overview" ? await rows("SELECT o.id,o.created_at,o.paid_at,o.total_cents,o.status,o.is_takeaway,t.table_number,o.payment_method,lines.item_summary FROM orders o LEFT JOIN tables t ON t.id=o.table_id LEFT JOIN LATERAL (SELECT string_agg(oi.quantity::text || '× ' || oi.name_snapshot, ', ' ORDER BY oi.id) AS item_summary FROM order_items oi WHERE oi.order_id=o.id) lines ON true ORDER BY o.created_at DESC,o.id DESC LIMIT 6") : [];
      return NextResponse.json({ summary: { salesCents: number(summary.sales_cents), paidCount: number(summary.paid_count), averageCents: number(summary.average_cents), cashCents: number(summary.cash_cents), cashlessCents: number(summary.cashless_cents), expenseCents: section === "overview" ? number(spending.expense_cents) : null }, previous: { salesCents: number(previous.sales_cents), paidCount: number(previous.paid_count) }, daily, previousDaily, hourly, orderHours, categorySales, topItems, recentOrders, operations: { ...ops, ...availability }, attention, cancelled: null, refunded: null, from: chartFrom, to: chartTo, businessToday });
    }
    if (section === "expenses") {
      const categories = await rows("SELECT id,name FROM expense_categories ORDER BY name");
      const search = `%${url.searchParams.get("q") ?? ""}%`;
      const items = await rows("SELECT e.*, c.name AS category FROM expenses e JOIN expense_categories c ON c.id=e.category_id WHERE e.deleted_at IS NULL AND e.expense_date::date BETWEEN $1::date AND $2::date AND (e.description ILIKE $3 OR c.name ILIKE $3) ORDER BY e.expense_date DESC,e.id DESC LIMIT 50 OFFSET $4", [from,to,search,page(url)*50]);
      const totals = await rows("SELECT c.name AS category, SUM(e.amount_cents)::bigint AS amount_cents FROM expenses e JOIN expense_categories c ON c.id=e.category_id WHERE e.deleted_at IS NULL AND e.expense_date::date BETWEEN $1::date AND $2::date GROUP BY c.name ORDER BY amount_cents DESC",[from,to]);
      const businessToday = businessDateOffset();
      const [summary] = await rows("SELECT COALESCE(SUM(amount_cents) FILTER(WHERE expense_date::date=$1::date),0)::bigint AS today_cents,COALESCE(SUM(amount_cents) FILTER(WHERE expense_date::date BETWEEN ($1::date - 6) AND $1::date),0)::bigint AS week_cents,COALESCE(SUM(amount_cents) FILTER(WHERE expense_date::date BETWEEN date_trunc('month',$1::date)::date AND $1::date),0)::bigint AS month_cents FROM expenses WHERE deleted_at IS NULL",[businessToday]);
      return NextResponse.json({ items,categories,totals,summary,from,to });
    }
    if (section === "orders") {
      const parsed = orderFilters.safeParse(Object.fromEntries(["q","status","source","payment"].map(key => [key,url.searchParams.get(key) ?? ""])));
      if (!parsed.success) return NextResponse.json({ error:"validation_error",issues:parsed.error.issues },{status:400});
      const { q,status,source,payment } = parsed.data;
      const orderDate = "((o.created_at AT TIME ZONE 'Asia/Kuala_Lumpur') - interval '6 hours')::date";
      const filter = `${orderDate} BETWEEN $1::date AND $2::date AND ($3='' OR o.id::text=$3 OR t.table_number::text=$3) AND ($4='' OR o.status::text=$4) AND ($5='' OR ($5='takeaway' AND o.is_takeaway) OR ($5='dinein' AND NOT o.is_takeaway)) AND ($6='' OR ($6='paid' AND o.paid_at IS NOT NULL) OR ($6='unpaid' AND o.paid_at IS NULL))`;
      const args = [from,to,q,status,source,payment];
      const joins = "FROM orders o LEFT JOIN tables t ON t.id=o.table_id LEFT JOIN staff s ON s.id=o.paid_by_staff_id";
      const itemJoins = `${joins} LEFT JOIN LATERAL (SELECT string_agg(oi.quantity::text || '× ' || oi.name_snapshot, ', ' ORDER BY oi.id) AS item_summary FROM order_items oi WHERE oi.order_id=o.id) lines ON true`;
      const items = await rows(`SELECT o.id,o.created_at,o.paid_at,o.completed_at,o.status,o.payment_method,o.total_cents,o.is_takeaway,t.table_number,s.name AS cashier_name,s.staff_code,lines.item_summary ${itemJoins} WHERE ${filter} ORDER BY o.created_at DESC,o.id DESC LIMIT 50 OFFSET $7`,[...args,page(url)*50]);
      const [total] = await rows(`SELECT COUNT(*)::int AS total ${joins} WHERE ${filter}`,args);
      const [summary] = await rows(`SELECT COUNT(*)::int AS all, COUNT(*) FILTER(WHERE status='pending_payment')::int AS pending, COUNT(*) FILTER(WHERE status='paid')::int AS paid, COUNT(*) FILTER(WHERE status='kitchen_processing')::int AS cooking, COUNT(*) FILTER(WHERE status='completed')::int AS completed FROM orders o WHERE ${orderDate} BETWEEN $1::date AND $2::date`,[from,to]);
      return NextResponse.json({ items,summary,pagination:{page:page(url),pageSize:50,total:number(total.total)},from,to });
    }
    if (section === "menu-performance") {
      const items = await rows(`SELECT COALESCE(m.name,MIN(oi.name_snapshot)) AS name,m.image_url,COALESCE(NULLIF(oi.sub_category_snapshot,''),'Tidak diketahui') AS category,SUM(oi.quantity)::int AS quantity,SUM(oi.quantity::bigint * oi.unit_price_cents)::bigint AS revenue_cents FROM order_items oi JOIN orders o ON o.id=oi.order_id LEFT JOIN menu_items m ON m.id=oi.menu_item_id WHERE o.paid_at IS NOT NULL AND ${businessDate.replaceAll("paid_at", "o.paid_at")} BETWEEN $1::date AND $2::date GROUP BY oi.menu_item_id,m.name,m.image_url,COALESCE(NULLIF(oi.sub_category_snapshot,''),'Tidak diketahui'),CASE WHEN m.id IS NULL THEN oi.name_snapshot ELSE NULL END ORDER BY quantity DESC LIMIT 100`,[from,to]);
      const categories = await rows(`SELECT COALESCE(NULLIF(oi.sub_category_snapshot,''),'Tidak diketahui') AS category, SUM(oi.quantity)::int AS quantity, SUM(oi.quantity::bigint * oi.unit_price_cents)::bigint AS revenue_cents FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE o.paid_at IS NOT NULL AND ${businessDate.replaceAll("paid_at", "o.paid_at")} BETWEEN $1::date AND $2::date GROUP BY 1 ORDER BY revenue_cents DESC`,[from,to]);
      return NextResponse.json({ items,categories,from,to });
    }
    if (section === "menu") return NextResponse.json({ items: await rows(`SELECT m.id,m.name,m.description,m.price_cents,m.image_url,m.is_available,m.archived_at,m.sub_category,c.name AS category,c.id AS category_id,COALESCE(sold.quantity,0)::int AS sold_7d FROM menu_items m JOIN categories c ON c.id=m.category_id LEFT JOIN (SELECT oi.menu_item_id,SUM(oi.quantity)::int AS quantity FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE o.paid_at IS NOT NULL AND ${businessDate.replaceAll("paid_at", "o.paid_at")} BETWEEN $1::date AND $2::date GROUP BY oi.menu_item_id) sold ON sold.menu_item_id=m.id ORDER BY m.archived_at NULLS FIRST,c.sort_order,m.sort_order,m.id`, [businessDateOffset(6), businessDateOffset()]), categories: await rows("SELECT id,name,slug FROM categories ORDER BY sort_order") });
    if (section === "cashier") {
      const cashierId=url.searchParams.get("source")??"";
      const method=url.searchParams.get("payment")??"";
      const filter=`o.paid_at IS NOT NULL AND ${businessDate.replaceAll("paid_at", "o.paid_at")} BETWEEN $1::date AND $2::date AND ($3='' OR o.paid_by_staff_id::text=$3) AND ($4='' OR o.payment_method=$4)`;
      const args=[from,to,cashierId,method];
      const items = await rows(`SELECT o.id,o.total_cents,o.payment_method,o.paid_at,o.cashier_shift_id,s.name AS cashier_name,s.staff_code FROM orders o LEFT JOIN staff s ON s.id=o.paid_by_staff_id WHERE ${filter} ORDER BY o.paid_at DESC LIMIT 50 OFFSET $5`,[...args,page(url)*50]);
      const [summary]=await rows(`SELECT COUNT(*)::int AS paid_count,COALESCE(SUM(o.total_cents),0)::bigint AS total_cents,COALESCE(SUM(o.total_cents) FILTER(WHERE o.payment_method='cash'),0)::bigint AS cash_cents,COALESCE(SUM(o.total_cents) FILTER(WHERE o.payment_method='qr'),0)::bigint AS cashless_cents FROM orders o WHERE ${filter}`,args);
      const cashiers=await rows("SELECT id,name,staff_code FROM staff ORDER BY name");
      const shifts = await rows(`SELECT sh.*,s.name,s.staff_code, COALESCE(pay.cash_cents,0)::bigint AS cash_cents, COALESCE(adj.adjustment_cents,0)::bigint AS adjustment_cents, (sh.opening_cents + COALESCE(pay.cash_cents,0) + COALESCE(adj.adjustment_cents,0))::bigint AS expected_cents, CASE WHEN sh.counted_cents IS NULL THEN NULL ELSE (sh.counted_cents-sh.opening_cents-COALESCE(pay.cash_cents,0)-COALESCE(adj.adjustment_cents,0))::bigint END AS variance_cents FROM cashier_shifts sh JOIN staff s ON s.id=sh.staff_id LEFT JOIN LATERAL (SELECT SUM(total_cents) AS cash_cents FROM orders WHERE cashier_shift_id=sh.id AND payment_method='cash') pay ON true LEFT JOIN LATERAL (SELECT SUM(CASE WHEN kind='addition' THEN amount_cents ELSE -amount_cents END) AS adjustment_cents FROM cash_adjustments WHERE shift_id=sh.id) adj ON true WHERE ((sh.started_at AT TIME ZONE 'Asia/Kuala_Lumpur')-interval '6 hours')::date BETWEEN $1::date AND $2::date AND ($3='' OR sh.staff_id::text=$3) ORDER BY sh.id DESC LIMIT 50`,[from,to,cashierId]);
      return NextResponse.json({ items,shifts,summary,cashiers,from,to });
    }
    if (section === "staff") return NextResponse.json({ items: await rows("SELECT s.id,s.name,s.staff_code,s.job_title,s.phone,s.is_active,s.created_at,COALESCE(bool_or(p.system='cashier' AND p.revoked_at IS NULL AND p.pin_hash IS NOT NULL),false) AS cashier_access,COALESCE(bool_or(p.system='kitchen' AND p.revoked_at IS NULL AND p.pin_hash IS NOT NULL),false) AS kitchen_access FROM staff s LEFT JOIN staff_permissions p ON p.staff_id=s.id GROUP BY s.id ORDER BY s.id DESC") });
    const items = await rows("SELECT a.*,s.name AS staff_name,s.staff_code FROM activity a LEFT JOIN staff s ON a.actor_type='staff' AND s.id=a.actor_id WHERE (a.created_at AT TIME ZONE 'Asia/Kuala_Lumpur')::date BETWEEN $1::date AND $2::date AND ($4='' OR a.action ILIKE '%'||$4||'%' OR s.name ILIKE '%'||$4||'%' OR s.staff_code ILIKE '%'||$4||'%' OR a.detail ILIKE '%'||$4||'%') ORDER BY a.id DESC LIMIT 50 OFFSET $3",[from,to,page(url)*50,url.searchParams.get("q")??""]);
    return NextResponse.json({ items,from,to });
  } catch (error) {
    console.error(`Admin ${section} failed:`, error);
    const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
    if (code === "42703") return NextResponse.json({ error: "migration_required" }, { status: 503 });
    if (code === "ECONNREFUSED" || code === "ETIMEDOUT") return NextResponse.json({ error: "database_unavailable" }, { status: 503 });
    return NextResponse.json({ error: "internal" }, { status: 500 });
  }
}

import { randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
const expenseInput = z.object({ id: z.number().int().positive().optional(), expenseDate: dateSchema, categoryId: z.number().int().positive(), description: z.string().trim().min(1).max(180), amountCents: z.number().int().positive().max(2_147_483_647), paymentMethod: z.enum(["cash","qr","bank"]), notes: z.string().max(500).nullable().optional() });
const staffInput = z.object({ id: z.number().int().positive().optional(), name: z.string().trim().min(2).max(120), jobTitle: z.string().trim().min(2).max(80), phone: z.string().max(30).nullable().optional(), isActive: z.boolean().optional() });
const menuInput = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(2).max(160),
  categoryId: z.number().int().positive(),
  priceCents: z.number().int().positive().max(2_147_483_647),
  description: z.string().trim().max(500).nullable(),
  imageUrl: z.string().regex(/^\/(?:menu\/(?:uploads\/)?[A-Za-z0-9_-]+|api\/menu\/uploads\/[0-9a-f-]+)\.(?:jpg|jpeg|png|webp)$/).nullable(),
  subCategory: z.string().trim().max(80).nullable(),
  isAvailable: z.boolean(),
});
async function mutate(req: Request, section: string, method: string) {
  const auth = await requireOwner(req);
  if (!auth.owner) return NextResponse.json({ error: "unauthorized" }, { status: auth.status });
  const client = await pool.connect();
  let committed = false;
  try {
    let input: unknown;
    try { input = await req.json(); } catch { return NextResponse.json({ error: "invalid_json" }, { status: 400 }); }
    await client.query("BEGIN");
    let result: Row = {};
    let action = "";
    let entityId: number | null = null;
    let detail: string | null = null;
    if (section === "expenses") {
      if (method === "DELETE") {
        const parsed = z.object({ id: z.number().int().positive() }).safeParse(input);
        if (!parsed.success) return NextResponse.json({ error: "validation_error", issues: parsed.error.issues }, { status: 400 });
        const updated = await client.query<Row>("UPDATE expenses SET deleted_at=now() WHERE id=$1 AND deleted_at IS NULL RETURNING id", [parsed.data.id]);
        if (!updated.rowCount) { return NextResponse.json({ error: "not_found" }, { status: 404 }); }
        result = updated.rows[0]; action = "expense_deleted"; entityId = parsed.data.id;
      } else {
        const parsed = expenseInput.safeParse(input);
        if (!parsed.success) return NextResponse.json({ error: "validation_error", issues: parsed.error.issues }, { status: 400 });
        const d = parsed.data;
        const query = method === "POST" ? "INSERT INTO expenses(expense_date,category_id,description,amount_cents,payment_method,notes) VALUES($1,$2,$3,$4,$5,$6) RETURNING id" : "UPDATE expenses SET expense_date=$1,category_id=$2,description=$3,amount_cents=$4,payment_method=$5,notes=$6 WHERE id=$7 AND deleted_at IS NULL RETURNING id";
        const values: unknown[] = [d.expenseDate,d.categoryId,d.description,d.amountCents,d.paymentMethod,d.notes ?? null];
        if (method !== "POST") { if (!d.id) throw new Error("id_required"); values.push(d.id); }
        const updated = await client.query<Row>(query, values);
        if (!updated.rowCount) { return NextResponse.json({ error: "not_found" }, { status: 404 }); }
        result = updated.rows[0]; entityId = Number(result.id); action = method === "POST" ? "expense_created" : "expense_updated";
      }
    } else if (section === "menu") {
      if (method === "DELETE") {
        const parsed=z.object({id:z.number().int().positive()}).safeParse(input);
        if(!parsed.success)return NextResponse.json({error:"validation_error",issues:parsed.error.issues},{status:400});
        const updated=await client.query<Row>("UPDATE menu_items SET archived_at=now(),is_available=false,is_running_low=false WHERE id=$1 AND archived_at IS NULL RETURNING id,name",[parsed.data.id]);
        if(!updated.rowCount)return NextResponse.json({error:"not_found"},{status:404});
        result=updated.rows[0];entityId=parsed.data.id;action="menu_item_archived";detail=String(result.name);
      } else if (method === "PATCH" && typeof input==="object" && input!==null && "restore" in input) {
        const parsed=z.object({id:z.number().int().positive(),restore:z.literal(true)}).safeParse(input);
        if(!parsed.success)return NextResponse.json({error:"validation_error",issues:parsed.error.issues},{status:400});
        const updated=await client.query<Row>("UPDATE menu_items SET archived_at=NULL,is_available=false,is_running_low=false WHERE id=$1 AND archived_at IS NOT NULL RETURNING id,name",[parsed.data.id]);
        if(!updated.rowCount)return NextResponse.json({error:"not_found"},{status:404});
        result=updated.rows[0];entityId=parsed.data.id;action="menu_item_restored";detail=String(result.name);
      } else if (method === "PATCH" && typeof input==="object" && input!==null && "isAvailable" in input && !("name" in input)) {
        const parsed=z.object({id:z.number().int().positive(),isAvailable:z.boolean()}).safeParse(input);
        if(!parsed.success)return NextResponse.json({error:"validation_error",issues:parsed.error.issues},{status:400});
        const updated=await client.query<Row>("UPDATE menu_items SET is_available=$1,is_running_low=false WHERE id=$2 AND archived_at IS NULL RETURNING id,name,is_available",[parsed.data.isAvailable,parsed.data.id]);
        if(!updated.rowCount)return NextResponse.json({error:"not_found"},{status:404});
        result=updated.rows[0];entityId=parsed.data.id;action="menu_availability_changed";detail=`${String(result.name)}: ${parsed.data.isAvailable?"Tersedia":"Habis Stok"}`;
      } else {
        const parsed=menuInput.safeParse(input);
        if(!parsed.success)return NextResponse.json({error:"validation_error",issues:parsed.error.issues},{status:400});
        const d=parsed.data;
        const category=await client.query("SELECT id FROM categories WHERE id=$1",[d.categoryId]);
        if(!category.rowCount)return NextResponse.json({error:"invalid_category"},{status:400});
        if(method==="POST") {
          const created=await client.query<Row>("INSERT INTO menu_items(name,category_id,price_cents,description,image_url,sub_category,is_available,is_running_low,sort_order) VALUES($1,$2,$3,$4,$5,$6,$7,false,(SELECT COALESCE(MAX(sort_order),0)+1 FROM menu_items WHERE category_id=$2)) RETURNING id,name",[d.name,d.categoryId,d.priceCents,d.description,d.imageUrl,d.subCategory,d.isAvailable]);
          result=created.rows[0];action="menu_item_created";
        } else {
          if(!d.id)return NextResponse.json({error:"validation_error",issues:[{path:["id"],message:"ID diperlukan"}]},{status:400});
          const updated=await client.query<Row>("UPDATE menu_items SET name=$1,category_id=$2,price_cents=$3,description=$4,image_url=$5,sub_category=$6,is_available=$7,is_running_low=false WHERE id=$8 AND archived_at IS NULL RETURNING id,name",[d.name,d.categoryId,d.priceCents,d.description,d.imageUrl,d.subCategory,d.isAvailable,d.id]);
          if(!updated.rowCount)return NextResponse.json({error:"not_found"},{status:404});
          result=updated.rows[0];action="menu_item_edited";
        }
        entityId=Number(result.id);detail=String(result.name);
      }
    } else if (section === "staff" && method === "POST") {
      const parsed=staffInput.safeParse(input);
      if(!parsed.success)return NextResponse.json({error:"validation_error",issues:parsed.error.issues},{status:400});
      const d=parsed.data;
      const created=await client.query<Row>("INSERT INTO staff(name,job_title,phone,role,pin_hash,is_active) VALUES($1,$2,$3,NULL,NULL,$4) RETURNING id",[d.name,d.jobTitle,d.phone ?? null,d.isActive ?? true]);
      entityId=Number(created.rows[0].id);
      const code=`STF${String(entityId).padStart(3,"0")}`;
      await client.query("UPDATE staff SET staff_code=$1 WHERE id=$2",[code,entityId]);
      result={id:entityId,staffCode:code};action="staff_created";
    } else if (section === "staff" && method === "PATCH") {
      const parsed=staffInput.extend({id:z.number().int().positive()}).safeParse(input);
      if(!parsed.success)return NextResponse.json({error:"validation_error",issues:parsed.error.issues},{status:400});
      const d=parsed.data;
      const updated=await client.query<Row>("UPDATE staff SET name=$1,job_title=$2,phone=$3,is_active=$4,session_version=session_version+1 WHERE id=$5 RETURNING id",[d.name,d.jobTitle,d.phone ?? null,d.isActive ?? true,d.id]);
      if(!updated.rowCount){return NextResponse.json({error:"not_found"},{status:404});}
      if (d.isActive === false) await client.query("UPDATE staff_permissions SET pin_hash=NULL,revoked_at=now(),session_version=session_version+1 WHERE staff_id=$1",[d.id]);
      result=updated.rows[0];entityId=d.id;action=d.isActive===false?"staff_deactivated":"staff_updated";
    } else if (section === "staff" && method === "DELETE") {
      const parsed=z.object({id:z.number().int().positive()}).safeParse(input);
      if(!parsed.success)return NextResponse.json({error:"validation_error",issues:parsed.error.issues},{status:400});
      entityId=parsed.data.id;
      const updated=await client.query<Row>("UPDATE staff SET is_active=false,session_version=session_version+1 WHERE id=$1 RETURNING id",[entityId]);
      if(!updated.rowCount){return NextResponse.json({error:"not_found"},{status:404});}
      await client.query("UPDATE staff_permissions SET pin_hash=NULL,revoked_at=now(),session_version=session_version+1 WHERE staff_id=$1",[entityId]);
      result=updated.rows[0];action="staff_removed";
    } else if (section === "cashier" && method === "POST") {
      const parsed=z.object({shiftId:z.number().int().positive(),kind:z.enum(["addition","removal","payout"]),amountCents:z.number().int().positive().max(2_147_483_647),reason:z.string().trim().min(3).max(200)}).safeParse(input);
      if(!parsed.success)return NextResponse.json({error:"validation_error",issues:parsed.error.issues},{status:400});
      const d=parsed.data;
      const created=await client.query<Row>("INSERT INTO cash_adjustments(shift_id,kind,amount_cents,reason) VALUES($1,$2,$3,$4) RETURNING id",[d.shiftId,d.kind,d.amountCents,d.reason]);
      result=created.rows[0];entityId=Number(result.id);action="cash_adjustment_recorded";detail=`${d.kind}: ${d.reason}`;
    } else if (section === "staff-permissions" && method === "POST") {
      const parsed=z.object({staffId:z.number().int().positive(),system:z.enum(["cashier","kitchen"]),action:z.enum(["grant","regenerate","revoke"])}).safeParse(input);
      if(!parsed.success)return NextResponse.json({error:"validation_error",issues:parsed.error.issues},{status:400});
      const d=parsed.data;entityId=d.staffId;detail=d.system;
      const active=await client.query("SELECT 1 FROM staff WHERE id=$1 AND is_active=true FOR UPDATE",[d.staffId]);
      if(!active.rowCount){return NextResponse.json({error:"staff_inactive"},{status:409});}
      if(d.action==="revoke") {
        await client.query("UPDATE staff_permissions SET pin_hash=NULL,revoked_at=now(),session_version=session_version+1 WHERE staff_id=$1 AND system=$2",[d.staffId,d.system]);
        result={ok:true};action="permission_revoked";
      } else {
        const pin=String(randomInt(0,10000)).padStart(4,"0");
        const hash=await bcrypt.hash(pin,12);
        await client.query("INSERT INTO staff_permissions(staff_id,system,pin_hash,approved_at,approved_by,revoked_at) VALUES($1,$2,$3,now(),$4,NULL) ON CONFLICT(staff_id,system) DO UPDATE SET pin_hash=excluded.pin_hash,approved_at=now(),approved_by=excluded.approved_by,revoked_at=NULL,session_version=staff_permissions.session_version+1",[d.staffId,d.system,hash,auth.owner.id]);
        result={pin};action=d.action==="grant"?"permission_granted":"pin_regenerated";
      }
    } else { return NextResponse.json({error:"not_found"},{status:404}); }
    await client.query("INSERT INTO activity(actor_type,actor_id,action,entity_type,entity_id,detail) VALUES('owner',$1,$2,$3,$4,$5)",[auth.owner.id,action,section,entityId,detail]);
    await client.query("COMMIT");
    committed = true;
    return NextResponse.json(result);
  } catch(error){console.error("Admin mutation failed:",error);return NextResponse.json({error:"internal"},{status:500});}
  finally{if (!committed) await client.query("ROLLBACK").catch(() => {}); client.release();}
}
export async function POST(req:Request,context:{params:Promise<{section:string}>}){return mutate(req,(await context.params).section,"POST");}
export async function PATCH(req:Request,context:{params:Promise<{section:string}>}){return mutate(req,(await context.params).section,"PATCH");}
export async function DELETE(req:Request,context:{params:Promise<{section:string}>}){return mutate(req,(await context.params).section,"DELETE");}
