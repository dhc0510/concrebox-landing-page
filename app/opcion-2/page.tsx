import type { Metadata } from "next";
import { HeroModules } from "@/components/HeroModules";
import { LandingPage } from "@/components/LandingPage";

// Temporal: para comparar los dos inicios. Se quita al elegir uno.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function Option() {
  return <LandingPage hero={<HeroModules />} />;
}
