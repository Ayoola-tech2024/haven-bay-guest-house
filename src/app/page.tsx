"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Phone,
  MapPin,
  Zap,
  Wifi,
  Shirt,
  Clock,
  CheckCircle2,
  ShieldCheck,
  Building2,
  BedDouble,
  ArrowRight,
  Star,
} from "lucide-react";
import {
  HOTEL_INFO,
  ROOMS,
  ROOM_CATEGORIES,
  FeedbackType,
  formatNaira,
} from "@/lib/store";

export default function HomePage() {
  const [guestName, setGuestName] = useState("");
  const [phone, setPhone] = useState("");
  const [roomName, setRoomName] = useState("");
  const [type, setType] = useState<FeedbackType>("rating");
  const [rating, setRating] = useState<string>("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!guestName.trim() || !phone.trim() || !roomName) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guestName: guestName.trim(),
          phone: phone.trim(),
          roomName,
          type,
          rating: rating ? Number(rating) : null,
          message: message.trim(),
        }),
      });

      if (res.ok) {
        setGuestName("");
        setPhone("");
        setRoomName("");
        setType("rating");
        setRating("");
        setMessage("");
        setSubmitted(true);
        setTimeout(() => setSubmitted(false), 6000);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#faf9f6] text-slate-900">
      {/* Corporate Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-amber-400">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold leading-none tracking-tight text-slate-900">
                Haven Bay
              </p>
              <p className="mt-0.5 text-[11px] font-medium uppercase tracking-widest text-slate-500">
                Guest House
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#rooms" className="transition hover:text-slate-900">
              Rooms &amp; Rates
            </a>
            <a href="#amenities" className="transition hover:text-slate-900">
              Amenities
            </a>
            <a href="#feedback" className="transition hover:text-slate-900">
              Guest Feedback
            </a>
          </nav>

          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-900 bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-amber-400" />
            Staff Portal
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-900 text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle at 80% 20%, #d97706 0%, transparent 45%), radial-gradient(circle at 15% 85%, #334155 0%, transparent 50%)",
          }}
        />
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-amber-200 backdrop-blur">
              <MapPin className="h-3.5 w-3.5" />
              {HOTEL_INFO.address}
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
              Refined comfort in the heart of{" "}
              <span className="text-amber-400">Ado-Ekiti.</span>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-slate-300 sm:text-lg">
              {HOTEL_INFO.description}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              {HOTEL_INFO.phones.map((p, idx) => (
                <a
                  key={p}
                  href={`tel:${p.replace(/\s+/g, "")}`}
                  className={
                    idx === 0
                      ? "inline-flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-3 text-sm font-semibold text-slate-950 shadow-sm transition hover:bg-amber-400"
                      : "inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
                  }
                >
                  <Phone className="h-4 w-4" />
                  Call Reception · {p}
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Highlights Strip */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-2 divide-y divide-slate-100 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          {[
            { label: "Total Rooms", value: "9 Private Rooms", icon: BedDouble },
            { label: "Power Supply", value: "24/7 Electricity", icon: Zap },
            { label: "Connectivity", value: "High-Speed WiFi", icon: Wifi },
            { label: "Guest Care", value: "Laundry Included", icon: Shirt },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="flex items-center gap-3 px-5 py-5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-800">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                  {label}
                </p>
                <p className="text-sm font-semibold text-slate-900">{value}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Rooms & Rates */}
      <section id="rooms" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-700">
              Accommodations
            </p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Our Rooms &amp; Rates
            </h2>
          </div>
          <div className="flex flex-wrap gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              {HOTEL_INFO.checkInNote}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              Check-out: 12 noon
            </span>
          </div>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {ROOM_CATEGORIES.map((cat) => {
            const isPremium = cat.name === "Premium";
            return (
              <div
                key={cat.name}
                className={`flex flex-col justify-between rounded-2xl border p-6 transition hover:shadow-md ${
                  isPremium
                    ? "border-amber-300 bg-white ring-1 ring-amber-200/60"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-slate-900">{cat.name}</h3>
                    {isPremium && (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                        Signature
                      </span>
                    )}
                  </div>
                  <p className="mt-3 font-mono text-3xl font-bold text-slate-900">
                    {formatNaira(cat.rate)}
                    <span className="font-sans text-xs font-medium text-slate-500">
                      {" "}
                      / stay
                    </span>
                  </p>
                  <p className="mt-3 text-sm text-slate-600">
                    <span className="font-medium text-slate-800">Rooms:</span>{" "}
                    {cat.summary}
                  </p>
                </div>

                <a
                  href={`tel:${HOTEL_INFO.phones[0].replace(/\s+/g, "")}`}
                  className={`mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition ${
                    isPremium
                      ? "bg-slate-900 text-white hover:bg-slate-800"
                      : "border border-slate-300 bg-white text-slate-900 hover:bg-slate-50"
                  }`}
                >
                  Reserve via Reception
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-xs text-slate-500">
          * {HOTEL_INFO.checkOutNote}.
        </p>
      </section>

      {/* Amenities & Feedback Split */}
      <section
        id="amenities"
        className="border-t border-slate-200 bg-white py-16"
      >
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-5">
          {/* Left column */}
          <div className="lg:col-span-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-700">
              Guest Experience
            </p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Everything you need for a restful stay
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Whether you are visiting Ado-Ekiti for business or a quiet getaway,
              Haven Bay Guest House offers dependable hospitality and attentive
              24-hour front desk support.
            </p>

            <ul className="mt-6 space-y-3">
              {[
                {
                  title: "24 Hours Electricity",
                  desc: "Uninterrupted power supply throughout your stay.",
                  icon: Zap,
                },
                {
                  title: "Laundry Included",
                  desc: "Complimentary care to keep you refreshed.",
                  icon: Shirt,
                },
                {
                  title: "High-Speed WiFi",
                  desc: "Reliable internet across all rooms and lounges.",
                  icon: Wifi,
                },
              ].map(({ title, desc, icon: Icon }) => (
                <li
                  key={title}
                  className="flex items-start gap-3 rounded-xl border border-slate-200 bg-[#faf9f6] p-4"
                >
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-amber-400">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{title}</p>
                    <p className="mt-0.5 text-xs text-slate-600">{desc}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Right column: Feedback Form */}
          <div
            id="feedback"
            className="rounded-2xl border border-slate-200 bg-[#faf9f6] p-6 shadow-sm sm:p-8 lg:col-span-3"
          >
            <div className="flex items-center gap-2 text-amber-700">
              <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Guest Feedback &amp; Requests
              </span>
            </div>
            <h3 className="mt-1 text-xl font-bold text-slate-900">
              Share your experience or request assistance
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              Your message goes directly to our reception and management team.
            </p>

            {submitted && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-800 animate-fade-in">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>Thank you! Your feedback has been received by our team.</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Full name"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Phone / WhatsApp Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="08012345678"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Room
                  </label>
                  <select
                    required
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
                  >
                    <option value="">Select room...</option>
                    {ROOMS.map((r) => (
                      <option key={r.id} value={r.name}>
                        {r.name} (Rm {r.number})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Request Type
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as FeedbackType)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
                  >
                    <option value="rating">Rate your stay</option>
                    <option value="request">Request something</option>
                    <option value="complaint">Make a complaint</option>
                    <option value="comment">Leave a comment</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Rating (Optional)
                  </label>
                  <select
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
                  >
                    <option value="">Optional</option>
                    <option value="5">5 ★ Excellent</option>
                    <option value="4">4 ★ Very Good</option>
                    <option value="3">3 ★ Good</option>
                    <option value="2">2 ★ Fair</option>
                    <option value="1">1 ★ Poor</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Message / Details
                </label>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us how we can make your stay even better..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                {submitting ? "Sending..." : "Send Feedback"}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Corporate Footer */}
      <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs sm:flex-row sm:px-6">
          <div className="text-center sm:text-left">
            <p className="font-semibold text-white">{HOTEL_INFO.name}</p>
            <p className="mt-0.5 text-slate-400">{HOTEL_INFO.address}</p>
          </div>
          <div className="flex items-center gap-5">
            <a
              href={`tel:${HOTEL_INFO.phones[0].replace(/\s+/g, "")}`}
              className="transition hover:text-white"
            >
              {HOTEL_INFO.phones[0]}
            </a>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 font-semibold text-amber-400 transition hover:text-amber-300"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Staff Portal
            </Link>
          </div>
        </div>
        <div className="border-t border-white/10 py-3 text-center text-[11px] text-slate-500">
          © 2026 {HOTEL_INFO.name}. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
