import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      roomId: string;
      roomName: string;
      roomNumber: number;
      roomCategory: string;
      guestName: string;
      phone: string;
      guests: number;
      amount: number;
    };

    const id = `bk-${Date.now()}`;
    const sql = getDb();
    const rows = await sql`
      INSERT INTO bookings (
        id, room_id, room_name, room_number, room_category,
        guest_name, phone, guests, amount, check_in_at, check_out_at
      )
      VALUES (
        ${id}, ${body.roomId}, ${body.roomName}, ${body.roomNumber}, ${body.roomCategory},
        ${body.guestName.trim()}, ${body.phone.trim()}, ${Math.max(1, Number(body.guests) || 1)},
        ${Math.max(0, Number(body.amount) || 0)}, NOW(), NULL
      )
      RETURNING
        id,
        room_id AS "roomId",
        room_name AS "roomName",
        room_number AS "roomNumber",
        room_category AS "roomCategory",
        guest_name AS "guestName",
        phone,
        guests,
        amount,
        check_in_at AS "checkInAt",
        check_out_at AS "checkOutAt";
    `;

    return NextResponse.json({ booking: rows[0] }, { status: 201 });
  } catch (err) {
    console.error("Create booking error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
