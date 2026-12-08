import { createFileRoute } from "@tanstack/react-router";
import { PricingSection } from "@/components/site/PricingSection";
import { ServiceLinksSection } from "@/components/site/ServiceLinksSection";
import { pageHead } from "@/lib/site-seo";

export const Route = createFileRoute("/pricing")({
  head: () => pageHead("/pricing", "1-on-1 Personal Training Pricing | The Workout Plant", "Transparent private training pricing in Williamsburg: 1-on-1 sessions with Head Coach Izzy, Trainer Analine or Jr. Trainer Dev, plus virtual coaching with Izzy. Zero contracts."),
  component: () => (
    <>
      <PricingSection title="Personal Training Prices in Williamsburg, Brooklyn" />
      <ServiceLinksSection />
    </>
  ),
});
