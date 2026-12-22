import { neon } from "@neondatabase/serverless";
import crypto from "crypto";
import fs from "fs";
import path from "path";

// Load DATABASE_URL from .env.local if not already in env
let dbUrl = process.env.DATABASE_URL;
if (!dbUrl) {
  const envPath = path.join(process.cwd(), ".env.local");
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, "utf8");
    const match = content.match(/^DATABASE_URL=["']?([^"'\r\n]+)["']?/m);
    if (match) dbUrl = match[1];
  }
}

if (!dbUrl) {
  console.error("Missing DATABASE_URL");
  process.exit(1);
}

const sql = neon(dbUrl);

function hashPassword(password) {
  return crypto.scryptSync(password, "haven_bay_guest_house_v1", 64).toString("hex");
}

async function main() {
  console.log("Creating schema in Neon...");

  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('receptionist', 'owner')),
      name TEXT NOT NULL,
      is_test BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS rooms (
      id TEXT PRIMARY KEY,
      number INTEGER UNIQUE NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL CHECK (category IN ('Premium', 'Standard', 'Short Let')),
      rate INTEGER NOT NULL
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      room_id TEXT NOT NULL REFERENCES rooms(id),
      room_name TEXT NOT NULL,
      room_number INTEGER NOT NULL,
      room_category TEXT NOT NULL,
      guest_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      guests INTEGER NOT NULL DEFAULT 1,
      amount INTEGER NOT NULL,
      check_in_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      check_out_at TIMESTAMPTZ
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY,
      description TEXT NOT NULL,
      amount INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
      requested_by TEXT NOT NULL DEFAULT 'Receptionist',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      decided_at TIMESTAMPTZ
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS feedback (
      id TEXT PRIMARY KEY,
      guest_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      room_name TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('rating', 'request', 'complaint', 'comment')),
      rating INTEGER,
      message TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  console.log("Seeding rooms...");
  const rooms = [
    ["room-1", 1, "Dublin", "Short Let", 5000],
    ["room-2", 2, "Cork", "Short Let", 5000],
    ["room-3", 3, "Waterford", "Premium", 30000],
    ["room-4", 4, "Sword", "Standard", 15000],
    ["room-5", 5, "Galway", "Short Let", 5000],
    ["room-6", 6, "Sligo", "Short Let", 5000],
    ["room-7", 7, "Wilton", "Short Let", 5000],
    ["room-8", 8, "Middleston", "Short Let", 5000],
    ["room-9", 9, "Blackpal", "Standard", 15000],
  ];

  for (const [id, num, name, cat, rate] of rooms) {
    await sql`
      INSERT INTO rooms (id, number, name, category, rate)
      VALUES (${id}, ${num}, ${name}, ${cat}, ${rate})
      ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, rate = EXCLUDED.rate;
    `;
  }

  console.log("Seeding users (production + test accounts for every role)...");
  const users = [
    ["usr-rec-prod", "havenbayguesthouse@gmail.com", "RECEIVE-2026", "receptionist", "Receptionist", false],
    ["usr-own-prod", "househavenguest@gmail.com", "Pearl2013", "owner", "Owner", false],
    ["usr-rec-test", "reception.test@havenbay.com", "TestReceive-2026", "receptionist", "Test Receptionist", true],
    ["usr-own-test", "owner.test@havenbay.com", "TestOwner-2026", "owner", "Test Owner", true],
  ];

  for (const [id, email, pw, role, name, isTest] of users) {
    const hash = hashPassword(pw);
    await sql`
      INSERT INTO users (id, email, password_hash, role, name, is_test)
      VALUES (${id}, ${email}, ${hash}, ${role}, ${name}, ${isTest})
      ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = EXCLUDED.role, name = EXCLUDED.name;
    `;
  }

  const [{ count: bookingCount }] = await sql`SELECT COUNT(*)::int AS count FROM bookings;`;
  if (bookingCount === 0) {
    console.log("Seeding initial bookings...");
    await sql`
      INSERT INTO bookings (id, room_id, room_name, room_number, room_category, guest_name, phone, guests, amount, check_in_at, check_out_at)
      VALUES
        ('bk-101', 'room-1', 'Dublin', 1, 'Short Let', 'Ojo Catherine', '08167185517', 1, 5000, NOW() - INTERVAL '5 hours', NULL),
        ('bk-100', 'room-3', 'Waterford', 3, 'Premium', 'Victor Nie', '08064798876', 1, 30000, NOW() - INTERVAL '24 hours', NOW() - INTERVAL '20 hours'),
        ('bk-099', 'room-1', 'Dublin', 1, 'Short Let', 'Adeyemon Temitayo', '08130682325', 1, 5000, NOW() - INTERVAL '48 hours', NOW() - INTERVAL '44 hours');
    `;
  }

  const [{ count: expenseCount }] = await sql`SELECT COUNT(*)::int AS count FROM expenses;`;
  if (expenseCount === 0) {
    console.log("Seeding initial expenses...");
    await sql`
      INSERT INTO expenses (id, description, amount, status, requested_by, created_at, decided_at)
      VALUES
        ('exp-1', 'Toiletries', 12001, 'pending', 'Receptionist', NOW() - INTERVAL '30 hours', NULL),
        ('exp-2', 'Cleaning supplies', 5000, 'pending', 'Receptionist', NOW() - INTERVAL '18 hours', NULL),
        ('exp-3', 'Kitchen', 1000, 'approved', 'Receptionist', NOW() - INTERVAL '6 hours', NOW() - INTERVAL '5 hours');
    `;
  }

  const [{ count: fbCount }] = await sql`SELECT COUNT(*)::int AS count FROM feedback;`;
  if (fbCount === 0) {
    console.log("Seeding initial feedback...");
    await sql`
      INSERT INTO feedback (id, guest_name, phone, room_name, type, rating, message, created_at)
      VALUES
        ('fb-1', 'Adeyemon Temitayo', '08130682325', 'Dublin', 'rating', 5, 'Very calm and neat room. Electricity was steady all night.', NOW() - INTERVAL '40 hours');
    `;
  }

  const counts = await sql`
    SELECT
      (SELECT COUNT(*)::int FROM users) AS users,
      (SELECT COUNT(*)::int FROM rooms) AS rooms,
      (SELECT COUNT(*)::int FROM bookings) AS bookings,
      (SELECT COUNT(*)::int FROM expenses) AS expenses,
      (SELECT COUNT(*)::int FROM feedback) AS feedback;
  `;
  console.log("Neon setup complete!", counts[0]);
}

main().catch((err) => {
  console.error("Setup failed:", err);
  process.exit(1);
});
