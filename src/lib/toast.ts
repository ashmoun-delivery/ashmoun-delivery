import { useFocusEffect } from "expo-router";
import { useCallback, useId } from "react";
import { create } from "zustand";
import type { IconName } from "@/theme";

export type Toast = {
  id: number;
  message: string;
  icon?: IconName;
  tone: "default" | "error";
  action?: { label: string; onPress: () => void };
};

type ToastState = { toast: Toast | null; clearances: Record<string, number> };

export const useToastStore = create<ToastState>(() => ({ toast: null, clearances: {} }));

let lastId = 0;

/** Shows one toast, replacing any that is on screen. */
export function showToast({ tone = "default", ...toast }: Omit<Toast, "id" | "tone"> & { tone?: Toast["tone"] }) {
  lastId += 1;
  useToastStore.setState({ toast: { ...toast, id: lastId, tone } });
}

export function hideToast(id: number) {
  useToastStore.setState((state) => (state.toast?.id === id ? { toast: null } : state));
}

/**
 * Lifts toasts `height` px above the bottom safe area while the calling screen is focused, for
 * bottom chrome such as the cart bar or a form footer. 0 lifts nothing.
 */
export function useToastClearance(height: number) {
  const key = useId();
  useFocusEffect(
    useCallback(() => {
      if (height <= 0) return;
      useToastStore.setState((state) => ({ clearances: { ...state.clearances, [key]: height } }));
      return () =>
        useToastStore.setState((state) => {
          const { [key]: _removed, ...rest } = state.clearances;
          return { clearances: rest };
        });
    }, [key, height]),
  );
}
