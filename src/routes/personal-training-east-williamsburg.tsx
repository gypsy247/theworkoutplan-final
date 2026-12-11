import { createFileRoute } from "@tanstack/react-router";
import { ServicePage, serviceHead } from "@/components/site/ServicePage";

export const Route = createFileRoute("/personal-training-east-williamsburg")({
  head: () => serviceHead("eastWilliamsburg"),
  component: () => <ServicePage page="eastWilliamsburg" />,
});
