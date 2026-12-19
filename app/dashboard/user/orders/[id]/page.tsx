"use client";

import { use } from "react";
import OrderDetailsView from "../../../../../components/order-details-view";

export default function OrderDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <OrderDetailsView id={id} workspace="buyer" />;
}
