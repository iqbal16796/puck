"use client";
import React, { useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { submitSiteForm } from "@/lib/submitSiteForm";
import { useSiteOrder } from "@/components/SiteOrderProvider";

export type CustomOrderFormProps = {
  title: string;
  description: string;
};

export const CustomOrderForm = ({ title, description }: CustomOrderFormProps) => {
  const order = useSiteOrder();
  const [name, setName] = useState("");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() && !details.trim()) return;
    setSubmitting(true);
    try {
      await submitSiteForm({
        blockType: "CustomOrderForm",
        name: name.trim(),
        payload: { request: details.trim() },
      });
      const waUrl = order?.buildWhatsAppUrl(
        `Custom Order Request from ${name.trim() || "Guest"}:\n${details.trim()}`
      );
      toast.success("Request sent!", {
        description: `Thanks ${name || "friend"} — we'll reply within a day.`,
        ...(waUrl
          ? {
              action: {
                label: "Send on WhatsApp",
                onClick: () => window.open(waUrl, "_blank", "noopener,noreferrer"),
              },
            }
          : {}),
      });
      setName("");
      setDetails("");
    } catch {
      toast.error("Could not send request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="order" className="py-32 bg-stone-950 w-full flex justify-center px-6 relative overflow-hidden">
      {/* Auroras */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden mix-blend-screen opacity-20 z-0">
        <div className="aurora aurora-1 absolute top-0 left-1/4 h-[50vw] w-[50vw] rounded-full bg-amber-500/30 blur-[120px] animate-drift" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8 }}
        className="max-w-2xl w-full bg-stone-900/40 backdrop-blur-xl border border-stone-800/50 shadow-[0_0_50px_rgba(0,0,0,0.5)] rounded-3xl p-8 md:p-12 relative z-10"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-transparent rounded-3xl pointer-events-none" />

        <div className="relative z-10">
          <h2 className="text-4xl font-serif text-amber-50 mb-4 flex items-center gap-4">
            <span className="w-8 h-px bg-amber-500/50 inline-block"></span>
            {title}
          </h2>
          <p className="text-amber-100/60 mb-12 font-serif text-lg leading-loose">{description}</p>

          <form className="flex flex-col gap-10 font-sans" onSubmit={handleSubmit}>
            <div className="flex flex-col relative group">
              <label className="text-sm tracking-widest uppercase text-amber-500/80 mb-2 font-bold group-focus-within:text-amber-400 transition-colors">Your Name</label>
              <input 
                type="text" 
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-stone-950/50 border border-stone-800 rounded-xl focus:border-amber-500/50 outline-none text-xl text-amber-50 px-4 py-3 transition-all focus:shadow-[0_0_15px_rgba(245,158,11,0.2)]"
              />
            </div>
            
            <div className="flex flex-col relative group">
              <label className="text-sm tracking-widest uppercase text-amber-500/80 mb-2 font-bold group-focus-within:text-amber-400 transition-colors">What would you like us to bake?</label>
              <textarea 
                rows={4}
                required
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                className="w-full bg-stone-950/50 border border-stone-800 rounded-xl focus:border-amber-500/50 outline-none text-xl text-amber-50 px-4 py-3 transition-all resize-none focus:shadow-[0_0_15px_rgba(245,158,11,0.2)]"
              />
            </div>

            <motion.button
              type="submit"
              disabled={submitting}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="mt-4 w-full bg-amber-600 hover:bg-amber-500 text-stone-950 px-8 py-4 font-bold uppercase tracking-widest rounded-xl shadow-[0_0_20px_rgba(217,119,6,0.3)] transition-all disabled:opacity-60"
            >
              {submitting ? "Sending..." : "Send Request"}
            </motion.button>
          </form>
        </div>
      </motion.div>
    </section>
  );
};
