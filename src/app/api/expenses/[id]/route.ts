import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { status } = (await req.json()) as { status: "approved" | "rejected" };
    if (status !== "approved" && status !== "rejected") {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    const sql = getDb();
    const rows = await sql`
      UPDATE expenses
      SET status = ${status}, decided_at = NOW()
      WHERE id = ${id}
      RETURNING
        id,
        description,
        amount,
        status,
        requested_by AS "requestedBy",
        created_at AS "createdAt",
        decided_at AS "decidedAt";
    `;

    if (rows.length === 0) {
      return NextResponse.json({ error: "Expense not found" }, { status: 404 });
    }

    return NextResponse.json({ expense: rows[0] });
  } catch (err) {
    console.error("Update expense error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
