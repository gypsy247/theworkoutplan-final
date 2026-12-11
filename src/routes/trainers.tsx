import { createFileRoute } from "@tanstack/react-router";
import { TrainersSection } from "@/components/site/TrainersSection";
import { ServiceLinksSection } from "@/components/site/ServiceLinksSection";
import { jsonLd, pageHead, trainersSchema } from "@/lib/site-seo";
import { getLiveContent } from "@/lib/live-content";

export const Route = createFileRoute("/trainers")({
  head: () => ({ scripts: [jsonLd(trainersSchema(getLiveContent().site))], ...pageHead("/trainers", "Meet The Trainers | The Workout Plant — Williamsburg", "Meet Izzy, Analine and Dev, the private 1-on-1 personal trainers at The Workout Plant in Williamsburg, Brooklyn: strength, kickboxing and Pilates.") }),
  component: () => (
    <>
      <TrainersSection title="Meet Your Personal Trainers in Williamsburg, Brooklyn" />
      <ServiceLinksSection />
    </>
  ),
});
