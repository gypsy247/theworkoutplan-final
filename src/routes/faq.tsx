import { createFileRoute } from "@tanstack/react-router";
import { FaqSection } from "@/components/site/FaqSection";
import { faqSchema, jsonLd, pageHead } from "@/lib/site-seo";
import { getLiveContent } from "@/lib/live-content";

export const Route = createFileRoute("/faq")({
  head: () => ({
    ...pageHead("/faq", "FAQ | The Workout Plant — Williamsburg Private Training", "Answers about training at The Workout Plant: booking, cancellations, what to wear, nutrition coaching, and which trainer to choose."),
    scripts: [jsonLd(faqSchema(getLiveContent().site.faqs))],
  }),
  component: () => <FaqSection title="Personal Training FAQ" />,
});
