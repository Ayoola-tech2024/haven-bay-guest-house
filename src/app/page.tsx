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
  Sparkles,
} from "lucide-react";
import {
  HOTEL_INFO,
  ROOMS,
  ROOM_CATEGORIES,
  FeedbackType,
  loadState,
  saveState,
  formatNaira,
} from "@/lib/store";

export default function HomePage() {
  const [guestName, setGuestName] = useState("");
  const [phone, setPhone] = useState("");
  const [roomName, setRoomName] = useState("");
  const [type, setType] = useState<FeedbackType>("rating");
  const [rating, setRating] = useState<string>("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!guestName.trim() || !phone.trim() || !roomName) return;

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
      setTimeout(() => setSubmitted(false), 5000);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col gap-5 px-4 py-8 sm:px-6 sm:py-12">
      {/* Header */}
      <header className="text-center animate-fade-in">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
          <Sparkles className="h-3.5 w-3.5" />
          Ado-Ekiti Hospitality
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Haven Bay <span className="text-emerald-400">Guest House</span>
        </h1>
        <p className="mt-2 text-sm text-emerald-100/75 sm:text-base">
          {HOTEL_INFO.tagline}
        </p>

        {/* Call Reception CTA Buttons */}
        <div className="mt-6 flex flex-col gap-3">
          {HOTEL_INFO.phones.map((p) => (
            <a
              key={p}
              href={`tel:${p.replace(/\s+/g, "")}`}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-lime-500 px-5 py-3.5 text-sm font-bold text-emerald-950 shadow-lg shadow-lime-500/20 transition hover:bg-lime-400 active:scale-[0.99]"
            >
              <Phone className="h-4 w-4" />
              Call Reception · {p}
            </a>
          ))}
        </div>
        <p className="mt-2.5 text-xs text-emerald-100/60">
          Need something urgently? Tap a number to call the receptionist.
        </p>
      </header>

      {/* About Us */}
      <section className="rounded-2xl border border-[#183a28] bg-[#0c1f15]/90 p-5 shadow-xl sm:p-6">
        <h2 className="text-lg font-bold text-white">About Us</h2>
        <p className="mt-2.5 text-sm leading-relaxed text-emerald-100/80">
          {HOTEL_INFO.description}
        </p>
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#183a28] bg-[#07130d]/70 p-3 text-sm text-emerald-200/90">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <span>{HOTEL_INFO.address}</span>
        </div>
      </section>

      {/* Our Rooms & Rates */}
      <section className="rounded-2xl border border-[#183a28] bg-[#0c1f15]/90 p-5 shadow-xl sm:p-6">
        <h2 className="text-lg font-bold text-white">Our Rooms &amp; Rates</h2>
        <div className="mt-4 divide-y divide-[#183a28]">
          {ROOM_CATEGORIES.map((cat) => (
            <div
              key={cat.name}
              className="flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
            >
              <div>
                <p className="font-semibold text-white">{cat.name}</p>
                <p className="mt-0.5 text-xs text-emerald-100/65">{cat.summary}</p>
              </div>
              <span className="shrink-0 font-mono text-base font-bold text-lime-400">
                {formatNaira(cat.rate)}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-4 space-y-1.5 rounded-xl border border-[#183a28] bg-[#07130d]/70 p-3 text-xs text-emerald-100/75">
          <div className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 text-emerald-400" />
            <span>{HOTEL_INFO.checkInNote}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 text-emerald-400" />
            <span>{HOTEL_INFO.checkOutNote}</span>
          </div>
        </div>
      </section>

      {/* What We Offer */}
      <section className="rounded-2xl border border-[#183a28] bg-[#0c1f15]/90 p-5 shadow-xl sm:p-6">
        <h2 className="text-lg font-bold text-white">What We Offer</h2>
        <ul className="mt-3.5 grid gap-3 sm:grid-cols-3">
          <li className="flex items-center gap-2.5 rounded-xl border border-[#183a28] bg-[#07130d]/70 p-3 text-sm text-emerald-100">
            <Zap className="h-4 w-4 shrink-0 text-amber-400" />
            <span>24 hrs electricity</span>
          </li>
          <li className="flex items-center gap-2.5 rounded-xl border border-[#183a28] bg-[#07130d]/70 p-3 text-sm text-emerald-100">
            <Shirt className="h-4 w-4 shrink-0 text-sky-400" />
            <span>Laundry included</span>
          </li>
          <li className="flex items-center gap-2.5 rounded-xl border border-[#183a28] bg-[#07130d]/70 p-3 text-sm text-emerald-100">
            <Wifi className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>Free WiFi</span>
          </li>
        </ul>
      </section>

      {/* Feedback & Requests */}
      <section
        id="feedback"
        className="rounded-2xl border border-[#183a28] bg-[#0c1f15]/90 p-5 shadow-xl sm:p-6"
      >
        <h2 className="text-lg font-bold text-white">Feedback &amp; Requests</h2>
        <p className="mt-1 text-xs text-emerald-100/65">
          Share your experience or request anything you need during your stay.
        </p>

        {submitted && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 p-3 text-sm text-emerald-200 animate-fade-in">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>Thank you! Your feedback has been sent to our team.</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-emerald-100/80">
              Your Name
            </label>
            <input
              type="text"
              required
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Full name"
              className="w-full rounded-xl border border-[#183a28] bg-[#050f0a] px-3.5 py-2.5 text-sm text-white placeholder-emerald-100/35 outline-none transition focus:border-emerald-400"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-emerald-100/80">
              Phone / WhatsApp Number
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="08012345678"
              className="w-full rounded-xl border border-[#183a28] bg-[#050f0a] px-3.5 py-2.5 text-sm text-white placeholder-emerald-100/35 outline-none transition focus:border-emerald-400"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-emerald-100/80">
              Which Room are you in?
            </label>
            <select
              required
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              className="w-full rounded-xl border border-[#183a28] bg-[#050f0a] px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-emerald-400"
            >
              <option value="">Select your room...</option>
              {ROOMS.map((r) => (
                <option key={r.id} value={r.name}>
                  {r.name} (Room {r.number} · {r.category})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-emerald-100/80">
              What would you like to do?
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as FeedbackType)}
              className="w-full rounded-xl border border-[#183a28] bg-[#050f0a] px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-emerald-400"
            >
              <option value="rating">Rate your stay</option>
              <option value="request">Request something</option>
              <option value="complaint">Make a complaint</option>
              <option value="comment">Leave a comment</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-emerald-100/80">
              Rating (Optional)
            </label>
            <select
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              className="w-full rounded-xl border border-[#183a28] bg-[#050f0a] px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-emerald-400"
            >
              <option value="">Optional</option>
              <option value="5">★★★★★ Excellent</option>
              <option value="4">★★★★☆ Very Good</option>
              <option value="3">★★★☆☆ Good</option>
              <option value="2">★★☆☆☆ Fair</option>
              <option value="1">★☆☆☆☆ Poor</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-emerald-100/80">
              Message / Details
            </label>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us more..."
              className="w-full rounded-xl border border-[#183a28] bg-[#050f0a] px-3.5 py-2.5 text-sm text-white placeholder-emerald-100/35 outline-none transition focus:border-emerald-400"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-lime-500 px-5 py-3 text-sm font-bold text-emerald-950 shadow-lg shadow-lime-500/20 transition hover:bg-lime-400 active:scale-[0.99]"
          >
            Send Feedback
          </button>
        </form>
      </section>

      {/* Footer / Staff Login */}
      <footer className="pb-6 pt-2 text-center">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-lime-400 transition hover:text-lime-300"
        >
          <ShieldCheck className="h-4 w-4" />
          Staff Login
        </Link>
        <p className="mt-2 text-xs text-emerald-100/40">
          © 2026 {HOTEL_INFO.name}
        </p>
      </footer>
    </main>
  );
}
