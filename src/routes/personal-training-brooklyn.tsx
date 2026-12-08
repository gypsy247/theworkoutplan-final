import { createFileRoute } from "@tanstack/react-router";
import { ServicePage, serviceHead } from "@/components/site/ServicePage";

export const Route = createFileRoute("/personal-training-brooklyn")({
  head: () => serviceHead("brooklyn"),
  component: () => <ServicePage page="brooklyn" />,
});
