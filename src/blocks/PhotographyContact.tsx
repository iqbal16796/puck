"use client";
import { useState } from "react";
import { Reveal } from "./magical/MagicMotion";
import { Pill } from "./magical/MagicMotion";
import { QuickInquiryModal } from "@/components/QuickInquiryModal";

export function PhotographyContact({ title, description }: { title: string; description: string }) {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <section className="bg-white px-6 py-32 lg:px-10">
        <Reveal>
          <div className="mx-auto max-w-6xl rounded-[3rem] bg-[#151515] px-7 py-20 text-center text-white lg:px-20">
            <Pill dark>Let&apos;s make something</Pill>
            <h2 className="mx-auto mt-8 max-w-4xl text-[clamp(3.5rem,7vw,7rem)] font-medium leading-[.84] tracking-[-.06em]">
              {title}
            </h2>
            <p className="mx-auto mt-7 max-w-xl text-white/45">{description}</p>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="mt-9 inline-flex rounded-full bg-white px-7 py-4 text-sm font-semibold text-black transition hover:scale-105"
            >
              Start a project →
            </button>
          </div>
        </Reveal>
      </section>
      <QuickInquiryModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Start a Photography Project"
        subtitle="Tell us about your shoot date, location, and creative brief."
        submitLabel="Send Project Brief"
        blockType="PhotographyContact"
      />
    </>
  );
}
