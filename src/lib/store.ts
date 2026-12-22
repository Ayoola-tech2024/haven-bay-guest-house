export type RoomCategory = "Premium" | "Standard" | "Short Let";

export interface Room {
  id: string;
  number: number;
  name: string;
  category: RoomCategory;
  rate: number;
}

export interface Booking {
  id: string;
  roomId: string;
  roomName: string;
  roomNumber: number;
  roomCategory: RoomCategory;
  guestName: string;
  phone: string;
  guests: number;
  amount: number;
  checkInAt: string;
  checkOutAt: string | null;
}

export type ExpenseStatus = "pending" | "approved" | "rejected";

export interface ExpenseRequest {
  id: string;
  description: string;
  amount: number;
  status: ExpenseStatus;
  requestedBy: string;
  createdAt: string;
  decidedAt?: string | null;
}

export type FeedbackType = "rating" | "request" | "complaint" | "comment";

export interface FeedbackItem {
  id: string;
  guestName: string;
  phone: string;
  roomName: string;
  type: FeedbackType;
  rating: number | null;
  message: string;
  createdAt: string;
}

export type StaffRole = "receptionist" | "owner";

export interface StaffUser {
  email: string;
  role: StaffRole;
  name: string;
}

export interface AppState {
  bookings: Booking[];
  expenses: ExpenseRequest[];
  feedback: FeedbackItem[];
}

export const HOTEL_INFO = {
  name: "Haven Bay Guest House",
  tagline: "A calm, comfortable place to rest",
  address: "Along Faglo road, Ado-Ekiti, Ekiti State, Nigeria",
  phones: ["0816 962 3087", "0912 596 6332"],
  description:
    "Welcome to Haven Bay Guest House, a calm and comfortable place to rest. We have nine rooms, in three packages to suit your stay and your budget: Short Let for a quick stay, Standard, and our Premium room, Waterford, for the best we offer. Enjoy 24 hours electricity, WiFi and laundry included during your stay. You can check in at any time, and our reception team is only a call away.",
  amenities: [
    "24 hours electricity",
    "Laundry included",
    "High-speed WiFi",
  ],
  checkInNote: "Check-in: any time",
  checkOutNote: "Check-out: 12 noon (a longer stay is charged for the full day)",
};

export const ROOMS: Room[] = [
  { id: "room-1", number: 1, name: "Dublin", category: "Short Let", rate: 5000 },
  { id: "room-2", number: 2, name: "Cork", category: "Short Let", rate: 5000 },
  { id: "room-3", number: 3, name: "Waterford", category: "Premium", rate: 30000 },
  { id: "room-4", number: 4, name: "Sword", category: "Standard", rate: 15000 },
  { id: "room-5", number: 5, name: "Galway", category: "Short Let", rate: 5000 },
  { id: "room-6", number: 6, name: "Sligo", category: "Short Let", rate: 5000 },
  { id: "room-7", number: 7, name: "Wilton", category: "Short Let", rate: 5000 },
  { id: "room-8", number: 8, name: "Middleston", category: "Short Let", rate: 5000 },
  { id: "room-9", number: 9, name: "Blackpal", category: "Standard", rate: 15000 },
];

export const ROOM_CATEGORIES: { name: RoomCategory; rate: number; summary: string }[] = [
  { name: "Premium", rate: 30000, summary: "Waterford" },
  { name: "Standard", rate: 15000, summary: "Sword, Blackpal" },
  {
    name: "Short Let",
    rate: 5000,
    summary: "Dublin, Cork, Galway, Sligo, Wilton, Middleston",
  },
];

export const STORAGE_KEY = "haven_bay_state_v1";
export const AUTH_KEY = "haven_bay_auth_v1";

export const SEED_STATE: AppState = {
  bookings: [
    {
      id: "bk-101",
      roomId: "room-1",
      roomName: "Dublin",
      roomNumber: 1,
      roomCategory: "Short Let",
      guestName: "Ojo Catherine",
      phone: "08167185517",
      guests: 1,
      amount: 5000,
      checkInAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
      checkOutAt: null,
    },
    {
      id: "bk-100",
      roomId: "room-3",
      roomName: "Waterford",
      roomNumber: 3,
      roomCategory: "Premium",
      guestName: "Victor Nie",
      phone: "08064798876",
      guests: 1,
      amount: 30000,
      checkInAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
      checkOutAt: new Date(Date.now() - 1000 * 60 * 60 * 20).toISOString(),
    },
    {
      id: "bk-099",
      roomId: "room-1",
      roomName: "Dublin",
      roomNumber: 1,
      roomCategory: "Short Let",
      guestName: "Adeyemon Temitayo",
      phone: "08130682325",
      guests: 1,
      amount: 5000,
      checkInAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
      checkOutAt: new Date(Date.now() - 1000 * 60 * 60 * 44).toISOString(),
    },
  ],
  expenses: [
    {
      id: "exp-1",
      description: "Toiletries",
      amount: 12001,
      status: "pending",
      requestedBy: "Receptionist",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 30).toISOString(),
    },
    {
      id: "exp-2",
      description: "Cleaning supplies",
      amount: 5000,
      status: "pending",
      requestedBy: "Receptionist",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(),
    },
    {
      id: "exp-3",
      description: "Kitchen",
      amount: 1000,
      status: "approved",
      requestedBy: "Receptionist",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
      decidedAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    },
  ],
  feedback: [
    {
      id: "fb-1",
      guestName: "Adeyemon Temitayo",
      phone: "08130682325",
      roomName: "Dublin",
      type: "rating",
      rating: 5,
      message: "Very calm and neat room. Electricity was steady all night.",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 40).toISOString(),
    },
  ],
};

export function loadState(): AppState {
  if (typeof window === "undefined") return SEED_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_STATE));
      return SEED_STATE;
    }
    return JSON.parse(raw) as AppState;
  } catch {
    return SEED_STATE;
  }
}

export function saveState(state: AppState): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString("en-NG")}`;
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function toWhatsAppNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 11) {
    return `234${digits.slice(1)}`;
  }
  return digits;
}

export function buildReceiptUrl(booking: Booking, thankYou = false): string {
  const wa = toWhatsAppNumber(booking.phone);
  const lines = [
    `*${HOTEL_INFO.name}*`,
    thankYou ? "Thank you for staying with us!" : "Digital Check-In Receipt",
    "────────────────",
    `Guest: ${booking.guestName}`,
    `Room: ${booking.roomName} (Room ${booking.roomNumber} · ${booking.roomCategory})`,
    `Guests: ${booking.guests}`,
    `Amount Paid: ${formatNaira(booking.amount)}`,
    `Check-In: ${formatDateTime(booking.checkInAt)}`,
    booking.checkOutAt ? `Check-Out: ${formatDateTime(booking.checkOutAt)}` : "Check-Out: 12 noon",
    "────────────────",
    HOTEL_INFO.address,
    `Reception: ${HOTEL_INFO.phones[0]}`,
  ];
  return `https://wa.me/${wa}?text=${encodeURIComponent(lines.join("\n"))}`;
}

export function buildReminderUrl(booking: Booking): string {
  const wa = toWhatsAppNumber(booking.phone);
  const msg = booking.checkOutAt
    ? `Hello ${booking.guestName}, thank you for choosing ${HOTEL_INFO.name}! We hope you enjoyed your stay in ${booking.roomName}. We'd love to welcome you back anytime.`
    : `Hello ${booking.guestName}, this is a friendly reminder from ${HOTEL_INFO.name} reception that check-out time for ${booking.roomName} is 12 noon. Let us know if you need any assistance!`;
  return `https://wa.me/${wa}?text=${encodeURIComponent(msg)}`;
}

const CREDENTIALS: { email: string; password: string; user: StaffUser }[] = [
  {
    email: "havenbayguesthouse@gmail.com",
    password: "RECEIVE-2026",
    user: {
      email: "havenbayguesthouse@gmail.com",
      role: "receptionist",
      name: "Receptionist",
    },
  },
  {
    email: "househavenguest@gmail.com",
    password: "Pearl2013",
    user: {
      email: "househavenguest@gmail.com",
      role: "owner",
      name: "Owner",
    },
  },
];

export function authenticate(email: string, password: string): StaffUser | null {
  const normalized = email.trim().toLowerCase();
  const match = CREDENTIALS.find(
    (c) => c.email.toLowerCase() === normalized && c.password === password
  );
  if (!match) return null;
  if (typeof window !== "undefined") {
    window.localStorage.setItem(AUTH_KEY, JSON.stringify(match.user));
  }
  return match.user;
}

export function getStoredUser(): StaffUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(AUTH_KEY);
    return raw ? (JSON.parse(raw) as StaffUser) : null;
  } catch {
    return null;
  }
}

export function logoutUser(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(AUTH_KEY);
}
