import { createFileRoute } from "@tanstack/react-router";
import { HeroSection } from "@/components/site/HeroSection";
import { VideoShowcase } from "@/components/site/VideoShowcase";
import { FacilityBanner } from "@/components/site/FacilityBanner";
import { ReviewsSection } from "@/components/site/ReviewsSection";
import { ThePlanSection } from "@/components/site/ThePlanSection";
import { TrainersSection } from "@/components/site/TrainersSection";
import { PricingSection } from "@/components/site/PricingSection";
import { ResourcesSection } from "@/components/site/ResourcesSection";
import { FaqSection } from "@/components/site/FaqSection";
import { ServiceLinksSection } from "@/components/site/ServiceLinksSection";
import { gymSchema, jsonLd, pageHead } from "@/lib/site-seo";
import { getLiveContent } from "@/lib/live-content";

export const Route = createFileRoute("/")({
  head: () => {
    const head = pageHead("/", "Personal Trainer in Williamsburg, Brooklyn | The Workout Plant", "Located in Williamsburg, Brooklyn, The Workout Plant offers 1-on-1 strength training, kickboxing and plant-based nutrition coaching with Trainer Izzy Jacobus at 139 Frost St.");
    return {
      ...head,
      // ChatGPT business profile ownership check; homepage only.
      meta: [...head.meta, { name: "business-profile-verification", content: "WQVGJCmw3l_zyJ5ackMMR-raVCfrB4S9hUOMRU_YZag" }],
      scripts: [jsonLd(gymSchema(getLiveContent().site))],
    };
  },
  component: Index,
});

function Index() {
  return (
    <>
      <HeroSection />
      <VideoShowcase />
      <ReviewsSection />
      <ThePlanSection />
      <FacilityBanner />
      <TrainersSection />
      <PricingSection />
      <ServiceLinksSection />
      <ResourcesSection />
      <FaqSection />
    </>
  );
}
