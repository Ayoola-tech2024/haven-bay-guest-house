import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      guestName: string;
      phone: string;
      roomName: string;
      type: "rating" | "request" | "complaint" | "comment";
      rating: number | null;
      message: string;
    };

    const id = `fb-${Date.now()}`;
    const sql = getDb();
    const rows = await sql`
      INSERT INTO feedback (id, guest_name, phone, room_name, type, rating, message, created_at)
      VALUES (
        ${id},
        ${body.guestName.trim()},
        ${body.phone.trim()},
        ${body.roomName},
        ${body.type},
        ${body.rating ?? null},
        ${(body.message || "").trim()},
        NOW()
      )
      RETURNING
        id,
        guest_name AS "guestName",
        phone,
        room_name AS "roomName",
        type,
        rating,
        message,
        created_at AS "createdAt";
    `;

    return NextResponse.json({ feedback: rows[0] }, { status: 201 });
  } catch (err) {
    console.error("Feedback error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
