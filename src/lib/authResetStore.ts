import { create } from "zustand";

export type ResetStep = "phone" | "otp" | "password";

type AuthResetState = {
  step: ResetStep;
  phone: string;
  resetToken: string | null;
  setStep: (step: ResetStep) => void;
  setPhone: (phone: string) => void;
  setResetToken: (token: string | null) => void;
  reset: () => void;
};

export const useAuthReset = create<AuthResetState>((set) => ({
  step: "phone",
  phone: "",
  resetToken: null,
  setStep: (step) => set({ step }),
  setPhone: (phone) => set({ phone }),
  setResetToken: (token) => set({ resetToken: token }),
  reset: () => set({ step: "phone", phone: "", resetToken: null }),
}));
