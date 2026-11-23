import { NextResponse } from "next/server";
import type { EnquiryPayload } from "@/lib/enquiry";
import { submitToSeventeenHats } from "@/lib/seventeenHats";

// Enquiries taken by The Butler (butler.themodernmentalist.com) land in 17hats
// like the website's own form, so Edwin is notified the same way.

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > MAX_PER_WINDOW;
}

function clean(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }

  // Honeypot filled, or submitted impossibly fast: pretend it worked.
  if (clean(body.company, 200) || Number(body.elapsed) < 5000) {
    return NextResponse.json({ ok: true });
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (rateLimited(ip)) {
    return NextResponse.json({ error: "Too many enquiries, please try again shortly." }, { status: 429 });
  }

  const name = clean(body.name, 120);
  const email = clean(body.email, 200);
  const phone = clean(body.phone, 40);
  const date = clean(body.date, 10);
  const dateLabel = clean(body.dateLabel, 80);
  const occasion = clean(body.occasion, 120);
  const guests = clean(body.guests, 60);
  const location = clean(body.location, 200);
  const estimate = clean(body.estimate, 80);
  const notes = clean(body.notes, 1500);

  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !location) {
    return NextResponse.json({ error: "Please check the details." }, { status: 400 });
  }

  const message = [
    "Via The Butler (link in bio)",
    `Date: ${dateLabel || date}`,
    `Guests: ${guests || "Not given"}`,
    `Rough estimate The Butler gave: ${estimate || "Not discussed"}`,
    `Phone: ${phone || "Not given"}`,
    notes ? `Asked about: ${notes}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const payload: EnquiryPayload = {
    name,
    email,
    eventType: occasion || "Not given",
    phone: phone || "Not given",
    date,
    location,
    budget: "Not sure yet",
    heardFrom: "Instagram",
    message,
    company: "",
    elapsed: 0,
  };

  // Local testing never creates real leads unless SEVENTEEN_HATS_ENABLED=true.
  if (process.env.NODE_ENV !== "production" && process.env.SEVENTEEN_HATS_ENABLED !== "true") {
    console.log("[butler-enquiry] would have sent to 17hats:\n" + JSON.stringify(payload, null, 2));
    return NextResponse.json({ ok: true });
  }

  try {
    await submitToSeventeenHats(payload);
  } catch (err) {
    console.error("[butler-enquiry] 17hats failed:", err);
    return NextResponse.json({ error: "Couldn't send, please try again." }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
