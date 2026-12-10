import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { cairoFormat } from "./cairo-time";

const clock = cairoFormat({ hour: "numeric", minute: "2-digit" });

/** Minutes from order to door: the shop's preparation plus the delivery setting's minutes; undefined while loading. */
export function useEtaMinutes(prepMinutes: number) {
  const delivery = useQuery(api.delivery.get);
  return delivery === undefined ? undefined : prepMinutes + delivery.minutes;
}

/** The promised time, or a softer line once it has passed. */
export function arrivalLabel(at: number, now: number) {
  return at > now ? `هيوصل حوالي ${clock(at)}` : "هيوصل خلال دقايق";
}
