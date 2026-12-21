import { redirect } from "next/navigation";

export default function SalesPage() {
  redirect("/dashboard/seller?section=sales");
}
