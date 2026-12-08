import { createFileRoute } from "@tanstack/react-router";
import { ServicePage, serviceHead } from "@/components/site/ServicePage";

export const Route = createFileRoute("/kickboxing-williamsburg")({
  head: () => serviceHead("kickboxing"),
  component: () => <ServicePage page="kickboxing" />,
});
