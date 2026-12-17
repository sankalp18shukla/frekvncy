import { notFound, redirect } from "next/navigation";
import { roadOnly, holdingPath } from "@/lib/launch";

export const dynamic = "force-dynamic";

export default function Unavailable() {
  if (roadOnly) redirect(holdingPath);
  notFound();
}
