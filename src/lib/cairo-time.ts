// Hermes ignores the `nu-latn` numbering system, so Arabic-Indic digits are mapped back to Latin.
function latinDigits(text: string) {
  return text.replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
}

export function cairoFormat(options: Intl.DateTimeFormatOptions) {
  const format = new Intl.DateTimeFormat("ar-EG", { timeZone: "Africa/Cairo", ...options });
  return (at: number) => latinDigits(format.format(at));
}
