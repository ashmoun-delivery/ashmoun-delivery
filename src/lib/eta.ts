import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { cairoFormat } from "./cairo-time";

const clock = cairoFormat({ hour: "numeric", minute: "2-digit" });

/** Minutes from order to door: the shop's preparation plus the delivery setting's minutes; undefined while loading. */
export function useEtaMinutes(prepMinutes: number) {
  const delivery = useQuery(api.delivery.get);
  return delivery === undefined ? undefined : prepMinutes + delivery.minutes;
}

export function arrivalLabel(at: number) {
  return `هيوصل حوالي ${clock(at)}`;
}
