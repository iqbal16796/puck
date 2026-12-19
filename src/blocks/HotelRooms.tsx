"use client";
import { useState } from "react";
import { Reveal, Pill } from "./magical/MagicMotion";
import { ImageReveal } from "@/magic";
import { QuickInquiryModal } from "@/components/QuickInquiryModal";

export function HotelRooms({
  title,
  rooms,
}: {
  title: string;
  rooms: { name: string; detail: string; imageUrl: string }[];
}) {
  const [selectedRoom, setSelectedRoom] = useState<string | null>(null);

  return (
    <>
      <section id="rooms" className="bg-[#f0ede7] text-slate-950 px-6 py-28 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <Reveal>
            <Pill>Rooms &amp; suites</Pill>
            <h2 className="mt-6 max-w-3xl text-5xl font-medium tracking-[-.05em]">{title}</h2>
          </Reveal>
          <div className="mt-14 space-y-5">
            {rooms.map((r, i) => (
              <Reveal key={r.name} delay={i * 90}>
                <article className="group grid items-center gap-6 border-t border-black/10 py-7 md:grid-cols-[80px_1fr_1.1fr_auto]">
                  <span className="text-sm text-black/30">0{i + 1}</span>
                  <div>
                    <h3 className="text-2xl font-medium">{r.name}</h3>
                    {r.detail && <p className="mt-1 text-xs text-slate-500">{r.detail}</p>}
                  </div>
                  <div className="relative aspect-[16/7] overflow-hidden rounded-2xl">
                    <ImageReveal src={r.imageUrl} alt={r.name} className="h-full w-full" />
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedRoom(r.name)}
                    className="text-left text-sm font-semibold hover:underline"
                  >
                    Reserve →
                  </button>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      <QuickInquiryModal
        isOpen={Boolean(selectedRoom)}
        onClose={() => setSelectedRoom(null)}
        title="Reserve Suite"
        contextInfo={selectedRoom || undefined}
        submitLabel="Request Reservation"
        blockType="HotelRooms"
      />
    </>
  );
}
