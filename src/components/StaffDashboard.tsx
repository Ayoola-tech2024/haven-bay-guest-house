"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Search,
  LogOut,
  FileText,
  X,
  Check,
  Ban,
  MessageCircle,
  Users,
  BedDouble,
  Receipt,
  Star,
  TrendingUp,
  Wallet,
  Building2,
} from "lucide-react";
import {
  AppState,
  Booking,
  Room,
  RoomCategory,
  StaffRole,
  ROOMS,
  getStoredUser,
  logoutUser,
  formatNaira,
  formatDateTime,
  buildReceiptUrl,
  buildReminderUrl,
} from "@/lib/store";

type Tab = "rooms" | "customers" | "expenses" | "feedback";

interface Props {
  role: StaffRole;
}

export default function StaffDashboard({ role }: Props) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [state, setState] = useState<AppState>({
    bookings: [],
    expenses: [],
    feedback: [],
  });
  const [tab, setTab] = useState<Tab>("rooms");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"All" | RoomCategory>("All");

  // Check-in modal state
  const [checkInRoom, setCheckInRoom] = useState<Room | null>(null);
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestCount, setGuestCount] = useState("1");
  const [amount, setAmount] = useState("");

  // Check-out modal state
  const [checkOutBooking, setCheckOutBooking] = useState<Booking | null>(null);

  // Success receipt modal state
  const [receiptBooking, setReceiptBooking] = useState<Booking | null>(null);

  // Expense form state
  const [expDesc, setExpDesc] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expSuccess, setExpSuccess] = useState(false);

  useEffect(() => {
    const user = getStoredUser();
    if (!user) {
      router.replace("/login");
      return;
    }
    if (role === "owner" && user.role !== "owner") {
      router.replace("/reception");
      return;
    }
    fetch("/api/state")
      .then((r) => r.json())
      .then((data: AppState) => {
        if (data.bookings) setState(data);
      })
      .finally(() => setMounted(true));
  }, [role, router]);

  function handleLogout() {
    logoutUser();
    router.push("/login");
  }

  const activeByRoom = useMemo(() => {
    const map = new Map<string, Booking>();
    for (const b of state.bookings) {
      if (!b.checkOutAt) map.set(b.roomId, b);
    }
    return map;
  }, [state.bookings]);

  const filteredRooms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ROOMS.filter((r) => {
      if (categoryFilter !== "All" && r.category !== categoryFilter) return false;
      if (!q) return true;
      const active = activeByRoom.get(r.id);
      return (
        r.name.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        String(r.number).includes(q) ||
        (active?.guestName.toLowerCase().includes(q) ?? false)
      );
    });
  }, [search, categoryFilter, activeByRoom]);

  const kpis = useMemo(() => {
    const totalRevenue = state.bookings.reduce((sum, b) => sum + b.amount, 0);
    const occupiedCount = activeByRoom.size;
    const pendingExpenses = state.expenses
      .filter((e) => e.status === "pending")
      .reduce((sum, e) => sum + e.amount, 0);
    const approvedExpenses = state.expenses
      .filter((e) => e.status === "approved")
      .reduce((sum, e) => sum + e.amount, 0);
    return {
      totalRevenue,
      occupiedCount,
      pendingExpenses,
      approvedExpenses,
      netBalance: totalRevenue - approvedExpenses,
    };
  }, [state.bookings, state.expenses, activeByRoom]);

  function openCheckIn(room: Room) {
    setCheckInRoom(room);
    setGuestName("");
    setGuestPhone("");
    setGuestCount("1");
    setAmount(String(room.rate));
  }

  async function handleConfirmCheckIn(e: React.FormEvent) {
    e.preventDefault();
    if (!checkInRoom || !guestName.trim() || !guestPhone.trim()) return;

    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        roomId: checkInRoom.id,
        roomName: checkInRoom.name,
        roomNumber: checkInRoom.number,
        roomCategory: checkInRoom.category,
        guestName: guestName.trim(),
        phone: guestPhone.trim(),
        guests: Math.max(1, Number(guestCount) || 1),
        amount: Math.max(0, Number(amount) || checkInRoom.rate),
      }),
    });

    if (res.ok) {
      const { booking } = (await res.json()) as { booking: Booking };
      setState((prev) => ({
        ...prev,
        bookings: [booking, ...prev.bookings],
      }));
      setCheckInRoom(null);
      setReceiptBooking(booking);
    }
  }

  async function handleConfirmCheckOut() {
    if (!checkOutBooking) return;
    const res = await fetch(`/api/bookings/${checkOutBooking.id}/checkout`, {
      method: "POST",
    });
    if (res.ok) {
      const { booking } = (await res.json()) as { booking: Booking };
      setState((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) => (b.id === booking.id ? booking : b)),
      }));
      setCheckOutBooking(null);
    }
  }

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    const numericAmount = Number(expAmount);
    if (!expDesc.trim() || !numericAmount || numericAmount <= 0) return;

    const res = await fetch("/api/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        description: expDesc.trim(),
        amount: numericAmount,
        status: role === "owner" ? "approved" : "pending",
        requestedBy: role === "owner" ? "Owner" : "Receptionist",
      }),
    });

    if (res.ok) {
      const { expense } = await res.json();
      setState((prev) => ({
        ...prev,
        expenses: [expense, ...prev.expenses],
      }));
      setExpDesc("");
      setExpAmount("");
      setExpSuccess(true);
      setTimeout(() => setExpSuccess(false), 3500);
    }
  }

  async function handleExpenseDecision(id: string, status: "approved" | "rejected") {
    const res = await fetch(`/api/expenses/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const { expense } = await res.json();
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.map((ex) => (ex.id === id ? expense : ex)),
      }));
    }
  }

  if (!mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf9f6] text-sm text-slate-500">
        Loading workspace...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf9f6] pb-14 text-slate-900">
      {/* Corporate Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-amber-400"
            >
              <Building2 className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-sm font-bold leading-none text-slate-900 sm:text-base">
                Haven Bay Guest House
              </h1>
              <div className="mt-1 flex items-center gap-2">
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-700">
                  {role === "owner" ? "Owner Dashboard" : "Receptionist Portal"}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Live
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>

        {/* Clean Underline Tabs */}
        <div className="mx-auto flex max-w-6xl gap-6 overflow-x-auto px-4 sm:px-6">
          {(
            [
              { id: "rooms", label: "Rooms", icon: BedDouble },
              { id: "customers", label: "Customers", icon: Users },
              { id: "expenses", label: "Expenses", icon: Receipt },
              { id: "feedback", label: "Feedback", icon: Star },
            ] as { id: Tab; label: string; icon: React.ElementType }[]
          ).map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 py-3 text-xs font-semibold transition ${
                  active
                    ? "border-slate-900 text-slate-900"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? "text-amber-600" : ""}`} />
                {label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 pt-6 sm:px-6">
        {/* Owner Executive KPIs */}
        {role === "owner" && (
          <section className="grid grid-cols-2 gap-4 lg:grid-cols-4 animate-fade-in">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Total Revenue</span>
                <TrendingUp className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900">
                {formatNaira(kpis.totalRevenue)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Occupancy</span>
                <BedDouble className="h-4 w-4 text-slate-700" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900">
                {kpis.occupiedCount}
                <span className="text-sm font-medium text-slate-400">
                  {" "}
                  / {ROOMS.length}
                </span>
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Pending Expenses</span>
                <Receipt className="h-4 w-4 text-amber-600" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-amber-700">
                {formatNaira(kpis.pendingExpenses)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Net Balance</span>
                <Wallet className="h-4 w-4 text-slate-900" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-emerald-700">
                {formatNaira(kpis.netBalance)}
              </p>
            </div>
          </section>
        )}

        {/* ROOMS TAB */}
        {tab === "rooms" && (
          <section className="space-y-4 animate-fade-in">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Room Inventory</h2>
                <p className="text-xs text-slate-500">
                  Showing {filteredRooms.length} of {ROOMS.length} rooms
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search room, category or guest"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-slate-900"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {(["All", "Short Let", "Standard", "Premium"] as const).map((cat) => {
                const count =
                  cat === "All"
                    ? ROOMS.length
                    : ROOMS.filter((r) => r.category === cat).length;
                const active = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-slate-900 text-white"
                        : "border border-slate-200 bg-white text-slate-600 hover:border-slate-400"
                    }`}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredRooms.map((room) => {
                const active = activeByRoom.get(room.id);
                return (
                  <div
                    key={room.id}
                    className={`flex flex-col justify-between overflow-hidden rounded-xl border bg-white shadow-xs transition hover:shadow-sm ${
                      active ? "border-rose-200" : "border-slate-200"
                    }`}
                  >
                    <div
                      className={`h-1 w-full ${
                        active ? "bg-rose-500" : "bg-emerald-500"
                      }`}
                    />
                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-base font-bold text-slate-900">
                              {room.name}
                            </h3>
                            <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">
                              Room {room.number} · {room.category}
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              active
                                ? "bg-rose-50 text-rose-700"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {active ? "Occupied" : "Available"}
                          </span>
                        </div>

                        <p className="mt-2 font-mono text-sm font-bold text-slate-900">
                          {formatNaira(room.rate)}
                        </p>

                        {active && (
                          <div className="mt-3 rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs">
                            <p className="font-semibold text-slate-900">
                              {active.guestName}
                            </p>
                            <p className="mt-0.5 text-slate-600">
                              {active.phone} · {active.guests} guest(s)
                            </p>
                            <p className="mt-0.5 text-slate-500">
                              In: {formatDateTime(active.checkInAt)}
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="mt-4 flex gap-2">
                        {active ? (
                          <>
                            <a
                              href={buildReceiptUrl(active, false)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              Receipt
                            </a>
                            <button
                              onClick={() => setCheckOutBooking(active)}
                              className="flex-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                            >
                              Check Out
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => openCheckIn(room)}
                            className="w-full rounded-lg bg-slate-900 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                          >
                            Check In Guest
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* CUSTOMERS TAB */}
        {tab === "customers" && (
          <section className="space-y-4 animate-fade-in">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Guest Directory</h2>
              <p className="text-xs text-slate-500">
                Complete history of checked-in and past guests.
              </p>
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Guest Name</th>
                    <th className="px-4 py-3 font-semibold">Phone</th>
                    <th className="px-4 py-3 font-semibold">Room</th>
                    <th className="px-4 py-3 font-semibold">Guests</th>
                    <th className="px-4 py-3 font-semibold">Amount</th>
                    <th className="px-4 py-3 font-semibold">Check-In</th>
                    <th className="px-4 py-3 font-semibold">Check-Out</th>
                    <th className="px-4 py-3 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.bookings.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 font-semibold text-slate-900">
                        {b.guestName}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">{b.phone}</td>
                      <td className="px-4 py-3.5 text-slate-700">{b.roomName}</td>
                      <td className="px-4 py-3.5 text-slate-600">{b.guests}</td>
                      <td className="px-4 py-3.5 font-mono font-semibold text-slate-900">
                        {formatNaira(b.amount)}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {formatDateTime(b.checkInAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        {b.checkOutAt ? (
                          <span className="text-slate-600">
                            {formatDateTime(b.checkOutAt)}
                          </span>
                        ) : (
                          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                            Checked in
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <a
                          href={buildReminderUrl(b)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                          <MessageCircle className="h-3 w-3 text-emerald-600" />
                          WhatsApp
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* EXPENSES TAB */}
        {tab === "expenses" && (
          <section className="space-y-5 animate-fade-in">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Expenses &amp; Approvals
              </h2>
              <p className="text-xs text-slate-500">
                Submit operational expenses and track approval status.
              </p>
            </div>

            <form
              onSubmit={handleAddExpense}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <h3 className="text-sm font-bold text-slate-900">
                {role === "owner" ? "Record Expense" : "New Expense Request"}
              </h3>
              {expSuccess && (
                <p className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                  {role === "owner"
                    ? "Expense recorded successfully."
                    : "Expense request submitted to the Owner for approval."}
                </p>
              )}
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  value={expDesc}
                  onChange={(e) => setExpDesc(e.target.value)}
                  placeholder="e.g. Soap, toiletries, cleaning supplies..."
                  className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-slate-900"
                />
                <input
                  type="number"
                  required
                  min="1"
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  placeholder="Amount (₦)"
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-slate-900"
                />
              </div>
              <button
                type="submit"
                className="mt-3 rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800"
              >
                Submit Request
              </button>
            </form>

            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
              <table className="w-full min-w-[620px] text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Description</th>
                    <th className="px-4 py-3 font-semibold">Amount</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    {role === "owner" && (
                      <th className="px-4 py-3 text-right font-semibold">Decision</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.expenses.map((ex) => (
                    <tr key={ex.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 font-semibold text-slate-900">
                        {ex.description}
                      </td>
                      <td className="px-4 py-3.5 font-mono font-semibold text-slate-900">
                        {formatNaira(ex.amount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                            ex.status === "approved"
                              ? "bg-emerald-50 text-emerald-700"
                              : ex.status === "rejected"
                              ? "bg-rose-50 text-rose-700"
                              : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          {ex.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {formatDateTime(ex.createdAt)}
                      </td>
                      {role === "owner" && (
                        <td className="px-4 py-3.5 text-right">
                          {ex.status === "pending" ? (
                            <div className="inline-flex gap-1.5">
                              <button
                                onClick={() => handleExpenseDecision(ex.id, "approved")}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700"
                              >
                                <Check className="h-3 w-3" />
                                Approve
                              </button>
                              <button
                                onClick={() => handleExpenseDecision(ex.id, "rejected")}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                              >
                                <Ban className="h-3 w-3" />
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* FEEDBACK TAB */}
        {tab === "feedback" && (
          <section className="space-y-4 animate-fade-in">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Guest Feedback &amp; Requests
              </h2>
              <p className="text-xs text-slate-500">
                Reviews, requests, and comments submitted via the public portal.
              </p>
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Room</th>
                    <th className="px-4 py-3 font-semibold">Guest</th>
                    <th className="px-4 py-3 font-semibold">Type</th>
                    <th className="px-4 py-3 font-semibold">Rating</th>
                    <th className="px-4 py-3 font-semibold">Message</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.feedback.map((f) => (
                    <tr key={f.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 font-semibold text-slate-900">
                        {f.roomName}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-900">{f.guestName}</p>
                        <p className="text-slate-500">{f.phone}</p>
                      </td>
                      <td className="px-4 py-3.5 capitalize text-slate-700">
                        {f.type}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-amber-600">
                        {f.rating ? `${f.rating} ★` : "—"}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {f.message || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      {/* Check-In Modal */}
      {checkInRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Check In Guest</h3>
              <button
                onClick={() => setCheckInRoom(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="font-bold text-slate-900">{checkInRoom.name}</p>
              <p className="text-xs text-slate-600">
                Room {checkInRoom.number} · {checkInRoom.category}
              </p>
            </div>
            <form onSubmit={handleConfirmCheckIn} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Guest Full Name
                </label>
                <input
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Full name"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  WhatsApp / Phone Number
                </label>
                <input
                  type="tel"
                  required
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="08012345678"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Number of Guests
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={guestCount}
                    onChange={(e) => setGuestCount(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Amount (₦)
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm font-semibold text-slate-900 outline-none focus:border-slate-900"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full rounded-lg bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Confirm Check-In
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Check-Out Modal */}
      {checkOutBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Check Out Guest</h3>
              <button
                onClick={() => setCheckOutBooking(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-3 text-sm text-slate-700">
              Checking out{" "}
              <strong className="text-slate-900">
                {checkOutBooking.guestName}
              </strong>
              <br />
              <span className="text-xs text-slate-500">
                {checkOutBooking.phone} · {checkOutBooking.roomName}
              </span>
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <a
                href={buildReceiptUrl(checkOutBooking, true)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <FileText className="h-4 w-4 text-emerald-600" />
                Send Receipt + Thank You (WhatsApp)
              </a>
              <button
                onClick={handleConfirmCheckOut}
                className="w-full rounded-lg bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Confirm Check-Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Digital Receipt Prompt after Check-In */}
      {receiptBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl animate-fade-in">
            <h3 className="text-base font-bold text-slate-900">
              Guest Checked In Successfully
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              <strong className="text-slate-900">
                {receiptBooking.guestName}
              </strong>{" "}
              is now checked into{" "}
              <strong className="text-slate-900">
                {receiptBooking.roomName}
              </strong>
              . Send the digital receipt via WhatsApp now?
            </p>
            <div className="mt-5 flex gap-2.5">
              <button
                onClick={() => setReceiptBooking(null)}
                className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
              <a
                href={buildReceiptUrl(receiptBooking, false)}
                target="_blank"
                rel="noreferrer"
                onClick={() => setReceiptBooking(null)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />
                Send WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
