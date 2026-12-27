import { HeroDayNight } from "@/components/HeroDayNight";
import { LandingPage } from "@/components/LandingPage";

export default function Home() {
  return <LandingPage hero={<HeroDayNight />} />;
}
