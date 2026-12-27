import type { Metadata } from "next";
import { HeroDayNight } from "@/components/HeroDayNight";
import { LandingPage } from "@/components/LandingPage";

// Temporal: para comparar los dos inicios. Se quita al elegir uno.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function Option() {
  return <LandingPage hero={<HeroDayNight />} />;
}
