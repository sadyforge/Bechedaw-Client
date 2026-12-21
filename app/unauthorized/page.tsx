import type { Metadata } from "next";
import UnauthorizedClient from "./unauthorized-client";

export const metadata: Metadata = { title: "Access Denied | Bechedaw.com" };

export default function UnauthorizedPage() {
  return <UnauthorizedClient />;
}
