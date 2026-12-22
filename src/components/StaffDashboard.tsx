"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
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
} from "lucide-react";
import {
  AppState,
  Booking,
  Room,
  RoomCategory,
  StaffRole,
  ROOMS,
  loadState,
  saveState,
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

  function updateState(next: AppState) {
    setState(next);
    saveState(next);
  }

  function handleLogout() {
    logoutUser();
    router.push("/login");
  }

  // Map active (still checked in) bookings by roomId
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
      <div className="flex min-h-screen items-center justify-center text-sm text-emerald-200/70">
        Loading portal...
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-12">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#183a28] bg-[#07130d]/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5">
          <div>
            <h1 className="text-lg font-extrabold text-white sm:text-xl">
              Haven Bay <span className="text-emerald-400">Guest House</span>
            </h1>
            <p className="text-[11px] font-medium uppercase tracking-wider text-emerald-300/80">
              {role === "owner" ? "Owner Dashboard" : "Receptionist Portal"}
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#183a28] bg-[#0c1f15] px-3 py-2 text-xs font-semibold text-emerald-100 transition hover:border-red-500/40 hover:text-red-300"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-5xl gap-2 overflow-x-auto px-4 pb-3">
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
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  active
                    ? "bg-lime-500 text-emerald-950 shadow shadow-lime-500/20"
                    : "border border-[#183a28] bg-[#0c1f15] text-emerald-100/80 hover:border-emerald-500/40"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 pt-6">
        {/* Owner KPI Overview */}
        {role === "owner" && (
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 animate-fade-in">
            <div className="rounded-2xl border border-[#183a28] bg-[#0c1f15]/90 p-4">
              <div className="flex items-center justify-between text-xs text-emerald-100/65">
                <span>Total Revenue</span>
                <TrendingUp className="h-4 w-4 text-lime-400" />
              </div>
              <p className="mt-2 font-mono text-xl font-bold text-white">
                {formatNaira(kpis.totalRevenue)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#183a28] bg-[#0c1f15]/90 p-4">
              <div className="flex items-center justify-between text-xs text-emerald-100/65">
                <span>Occupancy</span>
                <BedDouble className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="mt-2 font-mono text-xl font-bold text-white">
                {kpis.occupiedCount} / {ROOMS.length}
              </p>
            </div>
            <div className="rounded-2xl border border-[#183a28] bg-[#0c1f15]/90 p-4">
              <div className="flex items-center justify-between text-xs text-emerald-100/65">
                <span>Pending Expenses</span>
                <Receipt className="h-4 w-4 text-amber-400" />
              </div>
              <p className="mt-2 font-mono text-xl font-bold text-amber-300">
                {formatNaira(kpis.pendingExpenses)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#183a28] bg-[#0c1f15]/90 p-4">
              <div className="flex items-center justify-between text-xs text-emerald-100/65">
                <span>Net Balance</span>
                <Wallet className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="mt-2 font-mono text-xl font-bold text-lime-400">
                {formatNaira(kpis.netBalance)}
              </p>
            </div>
          </section>
        )}

        {/* ROOMS TAB */}
        {tab === "rooms" && (
          <section className="space-y-4 animate-fade-in">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-xl font-bold text-white">Rooms</h2>
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-100/40" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search room, category or guest"
                  className="w-full rounded-xl border border-[#183a28] bg-[#050f0a] py-2 pl-9 pr-3 text-sm text-white placeholder-emerald-100/40 outline-none focus:border-emerald-400"
                />
              </div>
            </div>

            {/* Category filter pills */}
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
                        ? "bg-lime-500 text-emerald-950"
                        : "border border-[#183a28] bg-[#0c1f15] text-emerald-100/80 hover:border-emerald-500/40"
                    }`}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-emerald-100/55">
              Showing {filteredRooms.length} of {ROOMS.length} rooms
            </p>

            {/* Room cards */}
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredRooms.map((room) => {
                const active = activeByRoom.get(room.id);
                return (
                  <div
                    key={room.id}
                    className={`flex flex-col justify-between rounded-2xl border p-4 shadow-lg transition ${
                      active
                        ? "border-red-500/50 bg-[#170f10]/90"
                        : "border-[#183a28] bg-[#0c1f15]/90"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-lg font-bold text-white">{room.name}</h3>
                          <p className="text-[11px] font-medium uppercase tracking-wide text-emerald-100/60">
                            Room {room.number} · {room.category} · {formatNaira(room.rate)}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            active
                              ? "bg-red-500/20 text-red-300"
                              : "bg-emerald-500/20 text-emerald-300"
                          }`}
                        >
                          {active ? "Occupied" : "Available"}
                        </span>
                      </div>

                      {active && (
                        <div className="mt-3 rounded-xl border border-red-500/20 bg-black/25 p-3 text-xs">
                          <p className="font-bold text-white">{active.guestName}</p>
                          <p className="mt-0.5 text-emerald-100/70">
                            {active.phone} · {active.guests} guest(s)
                          </p>
                          <p className="mt-0.5 text-emerald-100/50">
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
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#183a28] bg-[#07130d] px-3 py-2 text-xs font-semibold text-white transition hover:border-emerald-500/50"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            Receipt
                          </a>
                          <button
                            onClick={() => setCheckOutBooking(active)}
                            className="flex-1 rounded-xl bg-lime-500 px-3 py-2 text-xs font-bold text-emerald-950 transition hover:bg-lime-400"
                          >
                            Check Out
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => openCheckIn(room)}
                          className="w-full rounded-xl border border-[#183a28] bg-[#07130d] px-3 py-2.5 text-xs font-bold text-white transition hover:border-lime-400 hover:bg-lime-500 hover:text-emerald-950"
                        >
                          Check In Guest
                        </button>
                      )}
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
            <h2 className="text-xl font-bold text-white">All Customers</h2>
            <div className="overflow-x-auto rounded-2xl border border-[#183a28] bg-[#0c1f15]/90">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead className="border-b border-[#183a28] bg-[#07130d]/70 uppercase tracking-wide text-emerald-100/60">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Room</th>
                    <th className="px-4 py-3">Guests</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Check-In</th>
                    <th className="px-4 py-3">Check-Out</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#183a28]">
                  {state.bookings.map((b) => (
                    <tr key={b.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 font-semibold text-white">
                        {b.guestName}
                      </td>
                      <td className="px-4 py-3 text-emerald-100/80">{b.phone}</td>
                      <td className="px-4 py-3 text-emerald-100/80">{b.roomName}</td>
                      <td className="px-4 py-3 text-emerald-100/80">{b.guests}</td>
                      <td className="px-4 py-3 font-mono font-semibold text-lime-400">
                        {formatNaira(b.amount)}
                      </td>
                      <td className="px-4 py-3 text-emerald-100/70">
                        {formatDateTime(b.checkInAt)}
                      </td>
                      <td className="px-4 py-3">
                        {b.checkOutAt ? (
                          <span className="text-emerald-100/70">
                            {formatDateTime(b.checkOutAt)}
                          </span>
                        ) : (
                          <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                            Still in
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <a
                          href={buildReminderUrl(b)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-[#183a28] bg-[#07130d] px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:border-emerald-400"
                        >
                          <MessageCircle className="h-3 w-3 text-emerald-400" />
                          Remind
                        </a>
                      </td>
                    </tr>
                  ))}
                  {state.bookings.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-emerald-100/50">
                        No guest records yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* EXPENSES TAB */}
        {tab === "expenses" && (
          <section className="space-y-5 animate-fade-in">
            <h2 className="text-xl font-bold text-white">Expense Requests</h2>

            <form
              onSubmit={handleAddExpense}
              className="rounded-2xl border border-[#183a28] bg-[#0c1f15]/90 p-5"
            >
              <h3 className="text-sm font-bold text-white">
                {role === "owner" ? "Record Expense" : "New Request"}
              </h3>
              {expSuccess && (
                <p className="mt-2 rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200">
                  {role === "owner"
                    ? "Expense recorded."
                    : "Expense request submitted to Owner."}
                </p>
              )}
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  value={expDesc}
                  onChange={(e) => setExpDesc(e.target.value)}
                  placeholder="e.g. Soap, toiletries, cleaning supplies..."
                  className="sm:col-span-2 rounded-xl border border-[#183a28] bg-[#050f0a] px-3.5 py-2.5 text-sm text-white placeholder-emerald-100/35 outline-none focus:border-emerald-400"
                />
                <input
                  type="number"
                  required
                  min="1"
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  placeholder="Amount (₦)"
                  className="rounded-xl border border-[#183a28] bg-[#050f0a] px-3.5 py-2.5 text-sm text-white placeholder-emerald-100/35 outline-none focus:border-emerald-400"
                />
              </div>
              <button
                type="submit"
                className="mt-3 rounded-xl bg-lime-500 px-5 py-2.5 text-xs font-bold text-emerald-950 transition hover:bg-lime-400"
              >
                Submit Request
              </button>
            </form>

            <div className="overflow-x-auto rounded-2xl border border-[#183a28] bg-[#0c1f15]/90">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead className="border-b border-[#183a28] bg-[#07130d]/70 uppercase tracking-wide text-emerald-100/60">
                  <tr>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                    {role === "owner" && (
                      <th className="px-4 py-3 text-right">Decision</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#183a28]">
                  {state.expenses.map((ex) => (
                    <tr key={ex.id}>
                      <td className="px-4 py-3 font-semibold text-white">
                        {ex.description}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-lime-400">
                        {formatNaira(ex.amount)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                            ex.status === "approved"
                              ? "bg-emerald-500/20 text-emerald-300"
                              : ex.status === "rejected"
                              ? "bg-red-500/20 text-red-300"
                              : "bg-amber-500/20 text-amber-300"
                          }`}
                        >
                          {ex.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-emerald-100/70">
                        {formatDateTime(ex.createdAt)}
                      </td>
                      {role === "owner" && (
                        <td className="px-4 py-3 text-right">
                          {ex.status === "pending" ? (
                            <div className="inline-flex gap-1.5">
                              <button
                                onClick={() => handleExpenseDecision(ex.id, "approved")}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/30"
                              >
                                <Check className="h-3 w-3" />
                                Approve
                              </button>
                              <button
                                onClick={() => handleExpenseDecision(ex.id, "rejected")}
                                className="inline-flex items-center gap-1 rounded-lg bg-red-500/20 px-2.5 py-1 text-[11px] font-bold text-red-300 hover:bg-red-500/30"
                              >
                                <Ban className="h-3 w-3" />
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="text-emerald-100/40">—</span>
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
            <h2 className="text-xl font-bold text-white">Guest Feedback &amp; Requests</h2>
            <div className="overflow-x-auto rounded-2xl border border-[#183a28] bg-[#0c1f15]/90">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="border-b border-[#183a28] bg-[#07130d]/70 uppercase tracking-wide text-emerald-100/60">
                  <tr>
                    <th className="px-4 py-3">Room</th>
                    <th className="px-4 py-3">Guest</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Rating</th>
                    <th className="px-4 py-3">Message</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#183a28]">
                  {state.feedback.map((f) => (
                    <tr key={f.id}>
                      <td className="px-4 py-3 font-semibold text-white">{f.roomName}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-white">{f.guestName}</p>
                        <p className="text-emerald-100/60">{f.phone}</p>
                      </td>
                      <td className="px-4 py-3 capitalize text-emerald-100/80">
                        {f.type}
                      </td>
                      <td className="px-4 py-3 font-semibold text-amber-300">
                        {f.rating ? `${f.rating}★` : "—"}
                      </td>
                      <td className="px-4 py-3 text-emerald-100/80">
                        {f.message || "—"}
                      </td>
                    </tr>
                  ))}
                  {state.feedback.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-emerald-100/50">
                        No guest feedback yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      {/* Check-In Modal */}
      {checkInRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#183a28] bg-[#0c1f15] p-6 shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Check In Guest</h3>
              <button
                onClick={() => setCheckInRoom(null)}
                className="rounded-lg p-1 text-emerald-100/60 hover:bg-white/5 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-3 rounded-xl border border-[#183a28] bg-[#07130d] p-3">
              <p className="font-bold text-white">{checkInRoom.name}</p>
              <p className="text-xs text-emerald-100/65">
                Room {checkInRoom.number} · {checkInRoom.category}
              </p>
            </div>
            <form onSubmit={handleConfirmCheckIn} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs text-emerald-100/75">
                  Guest Full Name
                </label>
                <input
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Full name"
                  className="w-full rounded-xl border border-[#183a28] bg-[#050f0a] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-emerald-100/75">
                  WhatsApp / Phone Number
                </label>
                <input
                  type="tel"
                  required
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="08012345678"
                  className="w-full rounded-xl border border-[#183a28] bg-[#050f0a] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-400"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-emerald-100/75">
                    Number of Guests
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={guestCount}
                    onChange={(e) => setGuestCount(e.target.value)}
                    className="w-full rounded-xl border border-[#183a28] bg-[#050f0a] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-emerald-100/75">
                    Amount to Collect (₦)
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full rounded-xl border border-[#183a28] bg-[#050f0a] px-3.5 py-2.5 text-sm font-mono text-lime-400 outline-none focus:border-emerald-400"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-lime-500 px-4 py-3 text-sm font-bold text-emerald-950 transition hover:bg-lime-400"
              >
                Confirm Check-In
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Check-Out Modal */}
      {checkOutBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#183a28] bg-[#0c1f15] p-6 shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Check Out Guest</h3>
              <button
                onClick={() => setCheckOutBooking(null)}
                className="rounded-lg p-1 text-emerald-100/60 hover:bg-white/5 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-3 text-sm text-emerald-100/80">
              Checking out <strong className="text-white">{checkOutBooking.guestName}</strong>
              <br />
              <span className="text-xs text-emerald-100/60">
                {checkOutBooking.phone} · {checkOutBooking.roomName}
              </span>
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <a
                href={buildReceiptUrl(checkOutBooking, true)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#183a28] bg-[#07130d] px-4 py-3 text-xs font-semibold text-white transition hover:border-emerald-400"
              >
                <FileText className="h-4 w-4 text-emerald-400" />
                Send Receipt + Thank You (WhatsApp)
              </a>
              <button
                onClick={handleConfirmCheckOut}
                className="w-full rounded-xl bg-lime-500 px-4 py-3 text-sm font-bold text-emerald-950 transition hover:bg-lime-400"
              >
                Confirm Check-Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Digital Receipt Prompt after Check-In */}
      {receiptBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-emerald-500/40 bg-[#0c1f15] p-6 shadow-2xl animate-fade-in">
            <h3 className="text-lg font-bold text-white">Guest Checked In!</h3>
            <p className="mt-2 text-sm text-emerald-100/80">
              <strong className="text-white">{receiptBooking.guestName}</strong> is now
              checked into <strong className="text-emerald-300">{receiptBooking.roomName}</strong>.
              Send digital receipt via WhatsApp now?
            </p>
            <div className="mt-5 flex gap-2.5">
              <button
                onClick={() => setReceiptBooking(null)}
                className="flex-1 rounded-xl border border-[#183a28] bg-[#07130d] px-4 py-2.5 text-xs font-semibold text-emerald-100 hover:text-white"
              >
                Close
              </button>
              <a
                href={buildReceiptUrl(receiptBooking, false)}
                target="_blank"
                rel="noreferrer"
                onClick={() => setReceiptBooking(null)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-lime-500 px-4 py-2.5 text-xs font-bold text-emerald-950 hover:bg-lime-400"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Send WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
