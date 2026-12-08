import { createFileRoute } from "@tanstack/react-router";
import { ServicePage, serviceHead } from "@/components/site/ServicePage";

export const Route = createFileRoute("/private-gym-williamsburg")({
  head: () => serviceHead("privateGym"),
  component: () => <ServicePage page="privateGym" />,
});
