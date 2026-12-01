"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { formatRM } from "@/lib/utils";
import { OwnerIcon } from "@/components/admin/OwnerMobileNav";
import { StaffManagement } from "@/components/admin/StaffManagement";
import { MenuImage } from "@/components/customer/MenuImage";
import { OverviewPanel, SalesPanel } from "@/components/admin/OwnerDashboardPanels";
import { OrdersPanel, MenuPanel } from "@/components/admin/OwnerManagementPanels";
import { businessDateOffset } from "@/lib/business-day";
import { subDisplayLabel } from "@/lib/menu-taxonomy";

type Row = Record<string, unknown>;
type Data = { attention?: Row; businessToday?: string; pagination?: { page: number; pageSize: number; total: number }; summary?: Row; previous?: Row; daily?: Row[]; hourly?: Row[]; top?: Row[]; recentOrders?: Row[]; operations?: Row; items?: Row[]; totals?: Row[]; categories?: Row[]; shifts?: Row[]; cashiers?: Row[]; from?: string; to?: string; cancelled?: number | null; refunded?: number | null };
const activityLabels: Record<string,string> = { menu_item_created:"Menu ditambah",menu_item_edited:"Menu dikemas kini",menu_item_archived:"Menu diarkibkan",menu_item_restored:"Menu dipulihkan",menu_availability_changed:"Ketersediaan menu diubah" };
const text=(value:unknown)=>String(value ?? "—");
const count=(value:unknown)=>Number(value ?? 0);
const money=(value:unknown)=>value===null||value===undefined?"—":formatRM(count(value));
const dateTime=(value:unknown)=>value?new Date(String(value)).toLocaleString("ms-MY",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kuala_Lumpur"}):"—";
const today=()=>businessDateOffset();
const dateOffset=(n:number)=>businessDateOffset(n);
function Card({label,value}: {label:string;value:string}) { const icon=label.includes("Pesanan")?"receipt":label.includes("Perbelanjaan")?"wallet":label.includes("Pekerja")||label.includes("Akses")?"users":label.includes("Stok")?"menu":"chart";return <div className="owner-glass owner-metric group min-w-0 rounded-2xl p-4 sm:p-5"><div className="flex items-start justify-between gap-2"><p className="text-[10px] font-extrabold uppercase leading-snug tracking-[0.13em] text-text-muted">{label}</p><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#f97316]/15 text-[#fdba74]"><OwnerIcon name={icon} size={18}/></span></div><p className="owner-amount mt-3 break-words text-[clamp(19px,5vw,29px)] font-black leading-none text-text">{value}</p></div>; }
function Bars({rows,label,value}: {rows:Row[];label:string;value:string}) { const max=Math.max(1,...rows.map((r)=>count(r[value])));return <div className="space-y-3">{rows.map((r,i)=><div key={i} className="grid grid-cols-[minmax(88px,2fr)_minmax(30px,3fr)_auto] items-center gap-2 text-xs"><span className="min-w-0 break-words text-text-muted">{text(r[label])}</span><div className="h-2 overflow-hidden rounded-full bg-white/[0.08]"><div className="h-full rounded-full bg-gradient-to-r from-[#fb923c] to-[#ea580c]" style={{width:`${count(r[value])/max*100}%`}}/></div><span className="tabular-nums">{value.includes("cents")?money(r[value]):text(r[value])}</span></div>)}</div>; }
function Section({title,children}: {title:string;children:React.ReactNode}) { return <section className="owner-glass mt-5 min-w-0 rounded-2xl p-4 sm:p-5 md:p-6"><div className="mb-5 flex items-center justify-between gap-3"><h2 className="text-[18px] font-black tracking-tight text-text md:text-xl">{title}</h2></div>{children}</section>; }
function MenuPerformancePanel({data}:{data:Data}) {
  const dishes: Row[]=(data.items??[]).slice(0,10).map(row=>({...row,category:subDisplayLabel(text(row.category))}));
  const categories: Row[]=(data.categories??[]).map(row=>({...row,category:subDisplayLabel(text(row.category))}));
  const maximum=Math.max(1,...dishes.map(row=>count(row.quantity)));
  const quantity=categories.reduce((sum,row)=>sum+count(row.quantity),0);
  return <>
    <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
      <Card label="Hidangan terlaris" value={dishes.length?text(dishes[0].name):"—"}/>
      <Card label="Kategori tertinggi" value={categories.length?text(categories[0].category):"—"}/>
      <Card label="Jumlah hidangan dijual" value={String(quantity)}/>
    </div>
    <Section title="10 Hidangan Terlaris">
      {dishes.length?<div className="space-y-4">{dishes.map((row,index)=><div key={`${text(row.name)}-${index}`} className="owner-row min-w-0 rounded-xl p-3">
        <div className="flex min-w-0 items-center gap-3">
          <MenuImage src={typeof row.image_url==="string"?row.image_url:null} alt={text(row.name)} sizes="64px" className="h-16 w-16 shrink-0 rounded-xl"/>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <p className="min-w-0 break-words text-sm font-bold"><span className="mr-2 text-[#fdba74]">{String(index+1).padStart(2,"0")}</span>{text(row.name)}</p>
              <strong className="owner-amount text-[#fdba74]">{money(row.revenue_cents)}</strong>
            </div>
            <p className="mt-1 text-xs text-text-muted">{text(row.category)} · {text(row.quantity)} dijual</p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.08]"><div className="h-full rounded-full bg-gradient-to-r from-[#fb923c] to-[#ea580c]" style={{width:`${count(row.quantity)/maximum*100}%`}}/></div>
          </div>
        </div>
      </div>)}</div>:<p className="text-sm text-text-muted">Belum ada hidangan terjual.</p>}
    </Section>
    <Section title="Jualan Mengikut Kategori">{categories.length?<Bars rows={categories} label="category" value="revenue_cents"/>:<p className="text-sm text-text-muted">Belum ada jualan kategori.</p>}</Section>
  </>;
}
const inputClass="owner-field min-h-[44px] w-full rounded-xl px-3 text-sm text-text focus-visible:ring-2 focus-visible:ring-primary md:text-base";
const buttonClass="owner-action min-h-[44px] rounded-xl px-4 text-sm font-bold transition-colors disabled:opacity-50";
function cents(value:string) { if(!/^\d+(\.\d{1,2})?$/.test(value)) return null;const [whole,fraction=""]=value.split(".");const amount=Number(BigInt(whole)*BigInt(100)+BigInt(fraction.padEnd(2,"0")));return Number.isSafeInteger(amount)&&amount>0&&amount<=2_147_483_647?amount:null; }
export function OwnerSection({section,initialStatus="",initialSource="",initialOrder,initialFrom}: {section:string;initialStatus?:string;initialSource?:string;initialOrder?:number;initialFrom?:string}) {
  const [from,setFrom]=useState(()=>initialFrom??today());const [to,setTo]=useState(today);const [rangePreset,setRangePreset]=useState(initialFrom?"":"today");const [page,setPage]=useState(0);const [q,setQ]=useState("");const [status,setStatus]=useState(initialStatus);const [source,setSource]=useState(initialSource);const [payment,setPayment]=useState("");const [notice,setNotice]=useState("");const [editExpense,setEditExpense]=useState<Row|null>(null);const [deleteExpense,setDeleteExpense]=useState<Row|null>(null);const [adjustShift,setAdjustShift]=useState<Row|null>(null);
  const url=useMemo(()=>from && to && from <= to ? `/api/admin/${section}?from=${from}&to=${to}&page=${page}&q=${encodeURIComponent(q)}&status=${encodeURIComponent(status)}&source=${source}&payment=${payment}` : null,[section,from,to,page,q,status,source,payment]);
  const {data:response,error,isLoading,mutate}=useSWR<Data>(url,async (key:string)=>{const res=await fetch(key,{cache:"no-store"});if(!res.ok){const body=await res.json().catch(()=>({}));throw new Error(typeof body.error==="string"?body.error:`HTTP ${res.status}`);}return res.json();},{refreshInterval:section==="overview"?30000:0});
  const data=from&&to&&from<=to&&!error?response:undefined;
  async function action(target:string,method:string,body:Row) { setNotice("");const res=await fetch(`/api/admin/${target}`,{method,headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}).catch(()=>null);if(!res){setNotice("Sambungan gagal. Cuba semula.");return null;}const result=await res.json().catch(()=>({}));if(!res.ok){setNotice(`Tindakan gagal (HTTP ${res.status}).`);return null;}await mutate();setNotice("Perubahan disimpan.");return result as Row; }
  function preset(kind:string){const d=today();let a=d,b=d;if(kind==="yesterday")a=b=dateOffset(1);if(kind==="week")a=dateOffset(6);if(kind==="month"){a=`${d.slice(0,7)}-01`;}if(kind==="previous"){const first=new Date(Date.UTC(Number(d.slice(0,4)),Number(d.slice(5,7))-2,1));a=first.toISOString().slice(0,10);b=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).toISOString().slice(0,10);}if(kind==="30")a=dateOffset(29);setFrom(a);setTo(b);setRangePreset(kind);setPage(0);}
  const items=data?.items??[];
  return <div className="min-w-0"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-text-muted">Hari perniagaan bermula 6:00 pagi · Asia/Kuala_Lumpur</p>{section==="overview"&&<span className="inline-flex items-center gap-2 text-xs font-medium text-text-muted"><span className="h-1.5 w-1.5 rounded-full bg-[#a3b18a]"/>Dikemas kini setiap 30 saat</span>}</div>
    {section!=="overview"&&section!=="menu"&&section!=="staff"&&<div className="owner-glass mt-6 flex flex-wrap gap-2 rounded-2xl p-3 sm:p-4"><div className="flex w-full gap-2 overflow-x-auto pb-1">{[["today","Hari ini"],["yesterday","Semalam"],["week","7 hari"],["30","30 hari"],["month","Bulan ini"],["previous","Bulan lepas"]].map(([key,label])=><button type="button" key={key} onClick={()=>preset(key)} aria-pressed={rangePreset===key} className={`min-h-[44px] shrink-0 rounded-xl px-3 text-xs font-bold transition-colors ${rangePreset===key?"owner-nav-active":"owner-field text-text-muted hover:bg-surface-raised"}`}>{label}</button>)}</div><label className="min-w-[130px] flex-1 text-xs font-semibold text-text-muted sm:flex-none">Dari<input type="date" value={from} onChange={e=>{setFrom(e.target.value);setRangePreset("");setPage(0);}} className={`${inputClass} mt-1`}/></label><label className="min-w-[130px] flex-1 text-xs font-semibold text-text-muted sm:flex-none">Hingga<input type="date" value={to} onChange={e=>{setTo(e.target.value);setRangePreset("");setPage(0);}} className={`${inputClass} mt-1`}/></label></div>}
    {notice&&<p role="status" className="mt-4 rounded-xl bg-green-light p-3 text-sm text-green">{notice}</p>}
    {(!from||!to||from>to)&&<p role="alert" className="mt-4 text-sm text-danger-fg">Pilih julat tarikh yang sah.</p>}
    {error&&<div role="alert" className="mt-6 rounded-xl border border-chip-danger-fg/15 bg-chip-danger-bg p-4 text-sm text-chip-danger-fg">{error instanceof Error&&error.message==="migration_required"?"Struktur pangkalan data belum dikemas kini. Jalankan npm run db:migrate, kemudian cuba semula.":error instanceof Error&&error.message==="database_unavailable"?"Pangkalan data tidak dapat dihubungi. Pastikan PostgreSQL berjalan.":"Gagal memuatkan data."} <button onClick={()=>mutate()} className="min-h-[44px] font-bold underline">Cuba semula</button></div>}{isLoading&&<div role="status" aria-label="Memuatkan data" className="mt-5 grid grid-cols-2 gap-3 motion-safe:animate-pulse lg:grid-cols-3">{Array.from({length:6},(_,index)=><div key={index} className="owner-glass h-28 rounded-2xl p-4"><div className="h-3 w-2/3 rounded-full bg-muted"/><div className="mt-5 h-6 w-1/2 rounded-full bg-muted"/></div>)}</div>}
    {data&&section==="overview"&&<OverviewPanel data={data}/>}
    {data&&section==="sales"&&<SalesPanel data={data} from={from} to={to} selectDates={(a,b)=>{setFrom(a);setTo(b);setRangePreset("");setPage(0);}}/>}
    {data&&section==="expenses"&&<><div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3"><Card label="Hari ini" value={money(data.summary?.today_cents)}/><Card label="7 hari" value={money(data.summary?.week_cents)}/><Card label="Bulan ini" value={money(data.summary?.month_cents)}/></div><ExpenseForm categories={data.categories??[]} save={body=>action("expenses","POST",body)}/><Section title="Jumlah mengikut kategori"><Bars rows={data.totals??[]} label="category" value="amount_cents"/></Section><Section title="Rekod perbelanjaan"><input value={q} onChange={e=>{setQ(e.target.value);setPage(0);}} placeholder="Cari perbelanjaan" className={inputClass}/><div className="mt-3 space-y-3">{items.map(r=><div key={text(r.id)} className="owner-row rounded-xl p-3"><p className="font-bold">{text(r.description)} · <span className="owner-amount">{money(r.amount_cents)}</span></p><p className="text-xs text-text-muted">{text(r.expense_date)} · {text(r.category)} · {text(r.payment_method)}</p><div className="mt-2 flex gap-2"><button className="owner-field min-h-[44px] rounded-xl px-3 text-sm font-bold text-green" onClick={()=>setEditExpense(r)}>Edit</button><button className="owner-danger min-h-[44px] rounded-xl px-3 text-sm font-bold text-danger-fg" onClick={()=>setDeleteExpense(r)}>Padam</button></div></div>)}</div><Pager page={page} setPage={setPage} count={items.length}/></Section></>}
    {data&&section==="orders"&&<OrdersPanel key={initialOrder??"list"} data={data} q={q} setQ={setQ} status={status} setStatus={setStatus} source={source} setSource={setSource} payment={payment} setPayment={setPayment} page={page} setPage={setPage} initialOrder={initialOrder}/>}
    {data&&section==="menu-performance"&&<MenuPerformancePanel data={data}/>}
    {data&&section==="menu"&&<MenuPanel data={data} action={action}/>}
    {data&&section==="staff"&&<>
      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card label="Pekerja aktif" value={String(items.filter(r=>r.is_active).length)}/>
        <Card label="Akses Cashier" value={String(items.filter(r=>r.is_active&&r.cashier_access).length)}/>
        <Card label="Akses Kitchen" value={String(items.filter(r=>r.is_active&&r.kitchen_access).length)}/>
        <Card label="Kedua-dua akses" value={String(items.filter(r=>r.is_active&&r.cashier_access&&r.kitchen_access).length)}/>
      </div>
      <StaffForm save={body=>action("staff","POST",body)}/>
      <Section title="Senarai pekerja"><StaffManagement items={items} onAction={action}/></Section>
    </>}
    {data&&section==="cashier"&&<><div className="mt-4 grid gap-2 sm:grid-cols-2"><select value={source} onChange={e=>{setSource(e.target.value);setPage(0);}} className={inputClass}><option value="">Semua cashier</option>{(data.cashiers??[]).map(r=><option key={text(r.id)} value={text(r.id)}>{text(r.name)} · {text(r.staff_code)}</option>)}</select><select value={payment} onChange={e=>{setPayment(e.target.value);setPage(0);}} className={inputClass}><option value="">Semua kaedah</option><option value="cash">Tunai</option><option value="qr">QR</option></select></div><div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4"><Card label="Jumlah bayaran" value={money(data.summary?.total_cents)}/><Card label="Tunai" value={money(data.summary?.cash_cents)}/><Card label="Cashless" value={money(data.summary?.cashless_cents)}/><Card label="Pesanan dibayar" value={text(data.summary?.paid_count)}/></div><Section title="Pembayaran"><div className="grid grid-cols-1 gap-3 md:grid-cols-2">{items.map(r=><div key={text(r.id)} className="owner-row rounded-xl p-4 text-sm"><div className="flex items-start justify-between gap-3"><Link href={`/admin/orders?order=${text(r.id)}`} className="font-extrabold text-[#fdba74] hover:underline">#{text(r.id)}</Link><p className="owner-amount font-extrabold tabular-nums">{money(r.total_cents)}</p></div><p className="mt-2 text-xs text-text-muted">{text(r.payment_method)==="cash"?"Tunai":text(r.payment_method)==="qr"?"QR":"—"} · {text(r.paid_at)}</p><p className="mt-2 text-xs text-text-muted">{text(r.cashier_name??"Tidak diketahui")} {r.staff_code?`(${text(r.staff_code)})`:""} {r.cashier_shift_id?"":"· Di luar syif"}</p></div>)}</div><Pager page={page} setPage={setPage} count={items.length}/></Section><Section title="Syif Cashier">{(data.shifts??[]).map(r=><div key={text(r.id)} className="owner-row mb-3 rounded-xl p-4 text-sm"><p className="font-bold">{text(r.name)} · {text(r.started_at)}</p><p className="tabular-nums">Float {money(r.opening_cents)} · Tunai {money(r.cash_cents)} · Pelarasan {money(r.adjustment_cents)}</p><p className="tabular-nums">Jangkaan {money(r.expected_cents)} · Kiraan {r.counted_cents===null?"Belum ditutup":money(r.counted_cents)} · Varians {r.variance_cents===null?"—":money(r.variance_cents)} · {r.variance_cents===null?"Belum ditutup":count(r.variance_cents)===0?"Seimbang":count(r.variance_cents)<0?"Kekurangan Tunai":"Lebihan Tunai"}</p><button className="owner-field min-h-[44px] rounded-xl px-3 text-green" onClick={()=>setAdjustShift(r)}>Tambah pelarasan tunai</button></div>)}</Section></>}
    {data&&section==="activity"&&<Section title="Log aktiviti"><input value={q} onChange={e=>{setQ(e.target.value);setPage(0);}} placeholder="Cari tindakan atau pekerja" className={inputClass}/>{items.map(r=><div key={text(r.id)} className="owner-row mt-3 rounded-xl p-4 text-sm"><p className="font-bold text-[#fdba74]">{activityLabels[text(r.action)]??text(r.action)}</p><p className="mt-1 text-xs text-text-muted">{dateTime(r.created_at)} · {text(r.staff_name??(r.actor_type==="owner"?"Pemilik":"Tidak diketahui"))} {r.staff_code?`(${text(r.staff_code)})`:""} · {r.entity_type==="order"&&r.entity_id?<Link href={`/admin/orders?order=${text(r.entity_id)}`} className="text-[#fdba74] hover:underline">Pesanan #{text(r.entity_id)}</Link>:`${text(r.entity_type)} #${text(r.entity_id)}`} {r.detail?`· ${text(r.detail)}`:""}</p></div>)}<Pager page={page} setPage={setPage} count={items.length}/></Section>}
    {deleteExpense&&<Dialog title="Padam Perbelanjaan" close={()=>setDeleteExpense(null)}><p className="text-sm text-text-muted">Padam rekod <strong className="text-text">{text(deleteExpense.description)}</strong>? Rekod ini akan disembunyikan daripada senarai dan tindakan direkodkan dalam log aktiviti.</p><div className="mt-5 flex gap-2"><button type="button" onClick={()=>setDeleteExpense(null)} className="owner-field min-h-11 flex-1 rounded-xl px-3 text-sm font-bold">Batal</button><button type="button" onClick={async()=>{const result=await action("expenses","DELETE",{id:count(deleteExpense.id)});if(result)setDeleteExpense(null);}} className="owner-danger min-h-11 flex-1 rounded-xl px-3 text-sm font-bold">Padam</button></div></Dialog>}
    {editExpense&&<ExpenseEditDialog item={editExpense} categories={data?.categories??[]} close={()=>setEditExpense(null)} save={body=>action("expenses","PATCH",body)}/>}
    {adjustShift&&<CashAdjustmentDialog shift={adjustShift} close={()=>setAdjustShift(null)} save={body=>action("cashier","POST",body)}/>}
  </div>;
}
function Dialog({title,close,children}: {title:string;close:()=>void;children:React.ReactNode}) { return <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-50 grid place-items-center overflow-y-auto owner-overlay p-4"><div className="owner-modal w-full max-w-md rounded-[24px] p-5 sm:p-6"><div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-xl font-extrabold">{title}</h2><button type="button" onClick={close} className="owner-field min-h-[44px] rounded-xl px-3 text-sm font-bold">Tutup</button></div>{children}</div></div>; }
function ExpenseEditDialog({item,categories,close,save}:{item:Row;categories:Row[];close:()=>void;save:(body:Row)=>Promise<Row|null>}) {
  const [amount,setAmount]=useState((count(item.amount_cents)/100).toFixed(2));
  const [invalid,setInvalid]=useState(false);
  return <Dialog title="Edit Perbelanjaan" close={close}><form className="grid gap-3" onSubmit={async event=>{event.preventDefault();const form=new FormData(event.currentTarget);const value=cents(amount);if(value===null){setInvalid(true);return;}const saved=await save({id:count(item.id),expenseDate:text(form.get("date")),categoryId:Number(form.get("category")),description:text(form.get("description")),amountCents:value,paymentMethod:text(form.get("method")),notes:text(form.get("notes"))});if(saved)close();}}><label className="text-sm font-bold">Tarikh<input name="date" type="date" defaultValue={text(item.expense_date)} required className={inputClass}/></label><label className="text-sm font-bold">Kategori<select name="category" defaultValue={text(item.category_id)} className={inputClass}>{categories.map(row=><option key={text(row.id)} value={text(row.id)}>{text(row.name)}</option>)}</select></label><label className="text-sm font-bold">Keterangan<input name="description" defaultValue={text(item.description)} required className={inputClass}/></label><label className="text-sm font-bold">Jumlah (RM)<input value={amount} onChange={event=>{setAmount(event.target.value);setInvalid(false);}} inputMode="decimal" required className={inputClass}/></label>{invalid&&<p role="alert" className="text-sm text-danger-fg">Masukkan jumlah yang sah.</p>}<label className="text-sm font-bold">Kaedah bayaran<select name="method" defaultValue={text(item.payment_method)} className={inputClass}><option value="cash">Tunai</option><option value="qr">QR</option><option value="bank">Bank</option></select></label><label className="text-sm font-bold">Nota<input name="notes" defaultValue={typeof item.notes==="string"?item.notes:""} className={inputClass}/></label><button className={buttonClass}>Simpan perubahan</button></form></Dialog>;
}
function CashAdjustmentDialog({shift,close,save}:{shift:Row;close:()=>void;save:(body:Row)=>Promise<Row|null>}) {
  const [amount,setAmount]=useState("");
  const [invalid,setInvalid]=useState(false);
  return <Dialog title="Pelarasan tunai" close={close}><form className="grid gap-3" onSubmit={async event=>{event.preventDefault();const form=new FormData(event.currentTarget);const value=cents(amount);if(value===null){setInvalid(true);return;}const saved=await save({shiftId:count(shift.id),kind:text(form.get("kind")),amountCents:value,reason:text(form.get("reason"))});if(saved)close();}}><p className="text-sm text-text-muted">Syif #{text(shift.id)} · {text(shift.name)}</p><label className="text-sm font-bold">Jenis<select name="kind" className={inputClass}><option value="addition">Penambahan tunai</option><option value="removal">Pengeluaran tunai</option><option value="payout">Bayaran tunai keluar</option></select></label><label className="text-sm font-bold">Amaun (RM)<input value={amount} onChange={event=>{setAmount(event.target.value);setInvalid(false);}} inputMode="decimal" required className={inputClass}/></label>{invalid&&<p role="alert" className="text-sm text-danger-fg">Masukkan amaun yang sah.</p>}<label className="text-sm font-bold">Sebab<input name="reason" required minLength={3} className={inputClass}/></label><button className={buttonClass}>Simpan pelarasan</button></form></Dialog>;
}
function Pager({page,setPage,count:total}: {page:number;setPage:(value:number)=>void;count:number}) {return <div className="mt-4 flex gap-2"><button disabled={page===0} onClick={()=>setPage(page-1)} className="owner-field min-h-[44px] rounded-xl px-3 disabled:opacity-40">Sebelum</button><button disabled={total<50} onClick={()=>setPage(page+1)} className="owner-field min-h-[44px] rounded-xl px-3 disabled:opacity-40">Seterusnya</button></div>;}
function ExpenseForm({categories,save}: {categories:Row[];save:(body:Row)=>Promise<Row|null>}) {
  const [amount,setAmount]=useState("");
  const [invalid,setInvalid]=useState(false);
  const [busy,setBusy]=useState(false);
  async function submit(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement=event.currentTarget;
    const form=new FormData(formElement);
    const value=cents(amount);
    if(value===null){setInvalid(true);return;}
    setBusy(true);
    try {
      const result=await save({expenseDate:text(form.get("date")),categoryId:Number(form.get("category")),description:text(form.get("description")),amountCents:value,paymentMethod:text(form.get("method")),notes:text(form.get("notes"))});
      if(result){formElement.reset();setAmount("");}
    } finally {setBusy(false);}
  }
  return <Section title="Tambah Perbelanjaan"><form onSubmit={submit} className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
    <label className="text-xs font-bold text-text-muted">Tarikh<input name="date" type="date" defaultValue={today()} required className={`${inputClass} mt-1.5`}/></label>
    <label className="text-xs font-bold text-text-muted">Kategori<select name="category" required className={`${inputClass} mt-1.5`}>{categories.map(row=><option key={text(row.id)} value={text(row.id)}>{text(row.name)}</option>)}</select></label>
    <label className="text-xs font-bold text-text-muted">Keterangan<input name="description" placeholder="Contoh: bekalan seafood" required className={`${inputClass} mt-1.5`}/></label>
    <label className="text-xs font-bold text-text-muted">Jumlah (RM)<input value={amount} onChange={event=>{setAmount(event.target.value);setInvalid(false);}} inputMode="decimal" placeholder="0.00" required className={`${inputClass} mt-1.5`}/>{invalid&&<span role="alert" className="mt-1 block text-xs text-danger-fg">Masukkan jumlah yang sah.</span>}</label>
    <label className="text-xs font-bold text-text-muted">Kaedah bayaran<select name="method" className={`${inputClass} mt-1.5`}><option value="cash">Tunai</option><option value="qr">QR</option><option value="bank">Bank</option></select></label>
    <label className="text-xs font-bold text-text-muted">Nota (pilihan)<input name="notes" placeholder="Maklumat tambahan" className={`${inputClass} mt-1.5`}/></label>
    <button disabled={busy} className={`${buttonClass} md:col-span-2 lg:col-span-3`}>{busy?"Menyimpan…":"Simpan perbelanjaan"}</button>
  </form></Section>;
}
function StaffForm({save}:{save:(body:Row)=>Promise<Row|null>}) {
  const [busy,setBusy]=useState(false);
  async function submit(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element=event.currentTarget;
    const form=new FormData(element);
    setBusy(true);
    try {const result=await save({name:text(form.get("name")),jobTitle:text(form.get("jobTitle")),phone:text(form.get("phone")),isActive:true});if(result)element.reset();}
    finally {setBusy(false);}
  }
  return <Section title="Tambah Pekerja"><form onSubmit={submit} className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
    <label className="text-xs font-bold text-text-muted">Nama penuh<input name="name" placeholder="Nama pekerja" required minLength={2} className={`${inputClass} mt-1.5`}/></label>
    <label className="text-xs font-bold text-text-muted">Jawatan<input name="jobTitle" placeholder="Contoh: Cashier" required minLength={2} className={`${inputClass} mt-1.5`}/></label>
    <label className="text-xs font-bold text-text-muted">Telefon (pilihan)<input name="phone" type="tel" className={`${inputClass} mt-1.5`}/></label>
    <button disabled={busy} className={`${buttonClass} md:col-span-2 lg:col-span-3`}>{busy?"Menyimpan…":"Tambah pekerja"}</button>
  </form></Section>;
}
