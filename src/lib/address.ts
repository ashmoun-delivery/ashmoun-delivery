export const ADDRESS_LABELS = [
  { label: "البيت", icon: "🏠" },
  { label: "الشغل", icon: "💼" },
  { label: "أخرى", icon: "📌" },
] as const;

export function addressIcon(label: string) {
  return ADDRESS_LABELS.find((l) => l.label === label)?.icon ?? "📌";
}

/** "الشغل" → "للشغل"; other labels → "للعنوان ده". */
export function toAddress(label: string) {
  return label.startsWith("ال") ? `ل${label.slice(1)}` : "للعنوان ده";
}
