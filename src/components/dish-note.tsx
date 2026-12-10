import { AppText } from "./app-text";

export function DishNote({ note }: { note: string | undefined }) {
  if (!note) return null;
  return (
    <AppText variant="caption" tone="primaryInk">
      ✏️ {note}
    </AppText>
  );
}
