import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const sql = getDb();
    const rows = await sql`
      UPDATE bookings
      SET check_out_at = NOW()
      WHERE id = ${id}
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

    if (rows.length === 0) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    return NextResponse.json({ booking: rows[0] });
  } catch (err) {
    console.error("Checkout error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
