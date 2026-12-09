"use client";

import { useEffect } from "react";
import { useMutation, useQuery } from "convex/react";
import { useConvexAuth } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useGuestOrders } from "@/lib/guest-orders";
import type { Id } from "@/convex/_generated/dataModel";

export function GuestOrderClaimer() {
  const { isAuthenticated } = useConvexAuth();
  const me = useQuery(api.users.me);
  const claimGuestOrders = useMutation(api.orders.claimGuestOrders);
  const guestOrders = useGuestOrders((state) => state.orders);
  const clearGuestOrders = useGuestOrders((state) => state.clear);

  useEffect(() => {
    // When user becomes authenticated and has guest orders, claim them
    if (me !== undefined && me !== null && guestOrders.length > 0) {
      const orderIds = guestOrders.map((o) => o._id as Id<"orders">);
      claimGuestOrders({ orderIds }).then(() => {
        clearGuestOrders();
      });
    }
  }, [me, guestOrders.length, claimGuestOrders, clearGuestOrders]);

  return null;
}