import { createFileRoute } from "@tanstack/react-router";
import { ServicePage, serviceHead } from "@/components/site/ServicePage";

export const Route = createFileRoute("/personal-training-greenpoint")({
  head: () => serviceHead("greenpoint"),
  component: () => <ServicePage page="greenpoint" />,
});
