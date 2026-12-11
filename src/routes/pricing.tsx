import { createFileRoute } from "@tanstack/react-router";
import { PricingSection } from "@/components/site/PricingSection";
import { ServiceLinksSection } from "@/components/site/ServiceLinksSection";
import { jsonLd, offersSchema, pageHead } from "@/lib/site-seo";
import { getLiveContent } from "@/lib/live-content";

export const Route = createFileRoute("/pricing")({
  head: () => ({ scripts: [jsonLd(offersSchema(getLiveContent().site))], ...pageHead("/pricing", "1-on-1 Personal Training Pricing | The Workout Plant", "Transparent private training pricing in Williamsburg: 1-on-1 sessions with Head Coach Izzy, Trainer Analine or Jr. Trainer Dev, plus virtual coaching with Izzy. Zero contracts.") }),
  component: () => (
    <>
      <PricingSection title="Personal Training Prices in Williamsburg, Brooklyn" />
      <ServiceLinksSection />
    </>
  ),
});
