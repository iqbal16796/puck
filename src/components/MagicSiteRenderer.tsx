"use client";

import React from "react";
import { MagicLayer } from "@/magic/MagicLayer";
import { MagicTheme, MagicIntensity } from "@/magic/types";
import { SiteOrderProvider } from "@/components/SiteOrderProvider";

const THEME_MAP: Record<string, MagicTheme> = {
  realestate: "luxury",
  hotel: "hotel",
  photography: "photography",
  interior: "interior",
  aiagency: "ai",
  salon: "luxury",
  bakery: "creative",
  plumber: "minimal",
  education: "creative",
  gym: "creative",
  lawyer: "minimal",
  restaurant: "hotel",
  portfolio: "photography",
  clothing: "creative",
  ayurvedic: "hotel",
  craft: "interior",
  wellness: "hotel",
  tech: "ai",
};

const INTENSITY_MAP: Record<string, MagicIntensity> = {
  lawyer: "minimal",
  plumber: "minimal",
  education: "elegant",
  gym: "elegant",
  clothing: "elegant",
  salon: "cinematic",
  bakery: "cinematic",
  restaurant: "cinematic",
  ayurvedic: "cinematic",
  wellness: "cinematic",
  realestate: "cinematic",
  hotel: "cinematic",
  interior: "cinematic",
  craft: "cinematic",
  photography: "immersive",
  portfolio: "immersive",
  aiagency: "immersive",
  tech: "elegant",
};

export function MagicSiteRenderer({
  templateId,
  children,
  overrideSettings,
  puckData,
  disableFloatingCart = false,
}: {
  templateId: string;
  children: React.ReactNode;
  overrideSettings?: any;
  puckData?: any;
  disableFloatingCart?: boolean;
}) {
  const theme = THEME_MAP[templateId] || "minimal";
  const intensity = INTENSITY_MAP[templateId] || "minimal";

  return (
    <SiteOrderProvider puckData={puckData} disableFloatingCart={disableFloatingCart}>
      <MagicLayer
        theme={theme}
        settings={{
          intensity,
          ...overrideSettings,
        }}
      >
        {children}
      </MagicLayer>
    </SiteOrderProvider>
  );
}
