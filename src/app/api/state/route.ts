import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const sql = getDb();
    const [bookings, expenses, feedback] = await Promise.all([
      sql`
        SELECT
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
          check_out_at AS "checkOutAt"
        FROM bookings
        ORDER BY check_in_at DESC;
      `,
      sql`
        SELECT
          id,
          description,
          amount,
          status,
          requested_by AS "requestedBy",
          created_at AS "createdAt",
          decided_at AS "decidedAt"
        FROM expenses
        ORDER BY created_at DESC;
      `,
      sql`
        SELECT
          id,
          guest_name AS "guestName",
          phone,
          room_name AS "roomName",
          type,
          rating,
          message,
          created_at AS "createdAt"
        FROM feedback
        ORDER BY created_at DESC;
      `,
    ]);

    return NextResponse.json({ bookings, expenses, feedback });
  } catch (err) {
    console.error("State fetch error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
