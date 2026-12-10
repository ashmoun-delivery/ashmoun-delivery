import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { cairoFormat } from "./cairo-time";

const clock = cairoFormat({ hour: "numeric", minute: "2-digit" });

/** Minutes from order to door: the shop's preparation plus the delivery setting's minutes. */
export function useEtaMinutes(prepMinutes: number) {
  const delivery = useQuery(api.delivery.get);
  return prepMinutes + (delivery?.minutes ?? 0);
}

export function arrivalLabel(at: number) {
  return `هيوصل حوالي ${clock(at)}`;
}
