"use client";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Reveal } from "./magical/MagicMotion";
import { submitSiteForm } from "@/lib/submitSiteForm";
import { useSiteOrder } from "@/components/SiteOrderProvider";

export function HotelBooking({ title, imageUrl }: { title: string; imageUrl: string }) {
  const order = useSiteOrder();
  const [fields, setFields] = useState({ Arrival: "", Departure: "", Guests: "", Room: "" });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await submitSiteForm({
        blockType: "HotelBooking",
        payload: fields,
      });
      const waUrl = order?.buildWhatsAppUrl(
        `Room Availability Check:\nArrival: ${fields.Arrival || "TBD"}\nDeparture: ${fields.Departure || "TBD"}\nGuests: ${fields.Guests || "TBD"}\nRoom: ${fields.Room || "Any"}`
      );
      toast.success("Availability request received!", {
        description: "Our concierge will confirm room availability shortly.",
        ...(waUrl
          ? {
              action: {
                label: "Send on WhatsApp",
                onClick: () => window.open(waUrl, "_blank", "noopener,noreferrer"),
              },
            }
          : {}),
      });
      setFields({ Arrival: "", Departure: "", Guests: "", Room: "" });
    } catch {
      toast.error("Could not check availability. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="book" className="bg-white text-slate-950 px-6 py-28 lg:px-10">
      <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[.9fr_1.1fr]">
        <Reveal>
          <div className="aspect-[4/5] overflow-hidden rounded-[2.5rem]">
            <img
              src={imageUrl}
              alt="Hotel experience"
              className="h-full w-full object-cover transition duration-1000 hover:scale-105"
            />
          </div>
        </Reveal>
        <Reveal delay={120}>
          <p className="text-xs font-bold uppercase tracking-[.2em] text-slate-400">Your stay</p>
          <h2 className="mt-5 text-5xl font-medium tracking-[-.05em]">{title}</h2>
          <form onSubmit={handleSubmit}>
            <div className="mt-10 grid gap-3 sm:grid-cols-2">
              {(["Arrival", "Departure", "Guests", "Room"] as const).map((x) => (
                <label
                  key={x}
                  className="rounded-2xl border border-black/10 p-4 text-xs uppercase tracking-widest text-slate-400"
                >
                  {x}
                  <input
                    value={fields[x]}
                    onChange={(e) => setFields((prev) => ({ ...prev, [x]: e.target.value }))}
                    className="mt-3 block w-full bg-transparent text-sm font-medium text-slate-900 outline-none"
                    placeholder={`Select ${x.toLowerCase()}`}
                  />
                </label>
              ))}
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="mt-5 w-full rounded-full bg-slate-950 px-6 py-4 text-sm font-semibold text-white transition hover:-translate-y-1 disabled:opacity-60"
            >
              {submitting ? "Checking availability…" : "Check availability →"}
            </button>
          </form>
        </Reveal>
      </div>
    </section>
  );
}
