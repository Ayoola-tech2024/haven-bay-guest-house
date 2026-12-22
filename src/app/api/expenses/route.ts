import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      description: string;
      amount: number;
      requestedBy?: string;
      status?: "pending" | "approved" | "rejected";
    };

    const id = `exp-${Date.now()}`;
    const status = body.status === "approved" ? "approved" : "pending";
    const sql = getDb();
    const rows = await sql`
      INSERT INTO expenses (id, description, amount, status, requested_by, created_at, decided_at)
      VALUES (
        ${id},
        ${body.description.trim()},
        ${Math.max(1, Number(body.amount) || 0)},
        ${status},
        ${body.requestedBy || "Receptionist"},
        NOW(),
        ${status === "approved" ? new Date().toISOString() : null}
      )
      RETURNING
        id,
        description,
        amount,
        status,
        requested_by AS "requestedBy",
        created_at AS "createdAt",
        decided_at AS "decidedAt";
    `;

    return NextResponse.json({ expense: rows[0] }, { status: 201 });
  } catch (err) {
    console.error("Create expense error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
