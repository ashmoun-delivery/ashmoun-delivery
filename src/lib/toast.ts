import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { create } from "zustand";

export type Toast = {
  id: number;
  message: string;
  icon?: string;
  tone: "default" | "error";
  action?: { label: string; onPress: () => void };
};

type ToastState = { toast: Toast | null; cartBars: number };

export const useToastStore = create<ToastState>(() => ({ toast: null, cartBars: 0 }));

let lastId = 0;

/** Shows one toast, replacing any that is on screen. */
export function showToast({ tone = "default", ...toast }: Omit<Toast, "id" | "tone"> & { tone?: Toast["tone"] }) {
  lastId += 1;
  useToastStore.setState({ toast: { ...toast, id: lastId, tone } });
}

export function hideToast(id: number) {
  useToastStore.setState((state) => (state.toast?.id === id ? { toast: null } : state));
}

/** Lifts toasts above the floating cart bar while the calling screen is focused and `shown` is true. */
export function useCartBarClearance(shown: boolean) {
  useFocusEffect(
    useCallback(() => {
      if (!shown) return;
      useToastStore.setState((state) => ({ cartBars: state.cartBars + 1 }));
      return () => useToastStore.setState((state) => ({ cartBars: state.cartBars - 1 }));
    }, [shown]),
  );
}
