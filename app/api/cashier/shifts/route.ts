import { NextResponse } from "next/server";
import { z } from "zod";
import { pool } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { parseBody } from "@/lib/validation";
export async function GET() {
  const auth=await requireRole("cashier");if(!auth.ok)return NextResponse.json({error:"unauthorized"},{status:auth.status});
  const result=await pool.query("SELECT id,started_at,opening_cents FROM cashier_shifts WHERE staff_id=$1 AND ended_at IS NULL ORDER BY id DESC LIMIT 1",[auth.session.staffId]);
  return NextResponse.json({shift:result.rows[0]??null});
}
export async function POST(req:Request) {
  const auth=await requireRole("cashier");if(!auth.ok)return NextResponse.json({error:"unauthorized"},{status:auth.status});
  const parsed=await parseBody(z.object({openingCents:z.number().int().min(0).max(2_147_483_647)}),req);if(!parsed.ok)return parsed.response;
  const client=await pool.connect();try{await client.query("BEGIN");
    const open=await client.query("SELECT id FROM cashier_shifts WHERE staff_id=$1 AND ended_at IS NULL FOR UPDATE",[auth.session.staffId]);
    if(open.rowCount){await client.query("ROLLBACK");return NextResponse.json({error:"shift_open"},{status:409});}
    const result=await client.query("INSERT INTO cashier_shifts(staff_id,opening_cents) VALUES($1,$2) RETURNING id",[auth.session.staffId,parsed.data.openingCents]);
    await client.query("INSERT INTO activity(actor_type,actor_id,action,entity_type,entity_id) VALUES('staff',$1,'shift_opened','shift',$2)",[auth.session.staffId,result.rows[0].id]);
    await client.query("COMMIT");return NextResponse.json({shift:result.rows[0]});
  }catch(error){await client.query("ROLLBACK");if((error as {code?:string}).code==="23505")return NextResponse.json({error:"shift_open"},{status:409});return NextResponse.json({error:"internal"},{status:500});}finally{client.release();}
}
export async function PATCH(req:Request) {
  const auth=await requireRole("cashier");if(!auth.ok)return NextResponse.json({error:"unauthorized"},{status:auth.status});
  const parsed=await parseBody(z.object({countedCents:z.number().int().min(0).max(2_147_483_647)}),req);if(!parsed.ok)return parsed.response;
  const client=await pool.connect();try{await client.query("BEGIN");
    const result=await client.query("UPDATE cashier_shifts SET ended_at=now(),counted_cents=$1 WHERE staff_id=$2 AND ended_at IS NULL RETURNING id",[parsed.data.countedCents,auth.session.staffId]);
    if(!result.rowCount){await client.query("ROLLBACK");return NextResponse.json({error:"no_open_shift"},{status:409});}
    await client.query("INSERT INTO activity(actor_type,actor_id,action,entity_type,entity_id) VALUES('staff',$1,'shift_closed','shift',$2)",[auth.session.staffId,result.rows[0].id]);
    await client.query("COMMIT");return NextResponse.json({shift:result.rows[0]});
  }catch{await client.query("ROLLBACK");return NextResponse.json({error:"internal"},{status:500});}finally{client.release();}
}
