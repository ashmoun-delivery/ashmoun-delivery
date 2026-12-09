import { create } from "zustand";

export type ResetStep = "phone" | "otp" | "password";

type AuthResetState = {
  step: ResetStep;
  phone: string;
  otp: string;
  setStep: (step: ResetStep) => void;
  setPhone: (phone: string) => void;
  setOtp: (otp: string) => void;
  reset: () => void;
};

export const useAuthReset = create<AuthResetState>((set) => ({
  step: "phone",
  phone: "",
  otp: "",
  setStep: (step) => set({ step }),
  setPhone: (phone) => set({ phone }),
  setOtp: (otp) => set({ otp }),
  reset: () => set({ step: "phone", phone: "", otp: "" }),
}));
