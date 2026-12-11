import { createFileRoute } from "@tanstack/react-router";
import { FaqSection } from "@/components/site/FaqSection";
import { faqSchema, jsonLd, pageHead } from "@/lib/site-seo";
import { getLiveContent } from "@/lib/live-content";

export const Route = createFileRoute("/faq")({
  head: () => ({
    ...pageHead("/faq", "FAQ | The Workout Plant — Williamsburg Private Training", "Answers about private training at The Workout Plant in Williamsburg, Brooklyn: your first session, booking, rescheduling and which trainer to choose."),
    scripts: [jsonLd(faqSchema(getLiveContent().site.faqs))],
  }),
  component: () => <FaqSection title="Personal Training FAQ" />,
});
