import type { IconName } from "@/theme";

export const ADDRESS_LABELS = [
  { label: "البيت", icon: "home" },
  { label: "الشغل", icon: "briefcase" },
  { label: "أخرى", icon: "pin" },
] as const satisfies readonly { label: string; icon: IconName }[];

export function addressIcon(label: string): IconName {
  return ADDRESS_LABELS.find((l) => l.label === label)?.icon ?? "pin";
}

/** "الشغل" → "للشغل"; other labels → "للعنوان ده". */
export function toAddress(label: string) {
  return label.startsWith("ال") ? `ل${label.slice(1)}` : "للعنوان ده";
}

export function addressName(address: { label: string; street: string }) {
  return address.label === ADDRESS_LABELS[2].label ? address.street : `${address.label} · ${address.street}`;
}
