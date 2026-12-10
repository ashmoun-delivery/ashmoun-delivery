import { expect, test } from "vitest";
import { canCustomerCancel, canTransition, expectedArrival } from "./orderStatus";

test("orders move forward through the delivery flow only", () => {
  expect(canTransition("created", "confirmed")).toBe(true);
  expect(canTransition("confirmed", "with_driver")).toBe(true);
  expect(canTransition("with_driver", "delivered")).toBe(true);
  expect(canTransition("with_driver", "returned")).toBe(true);
  expect(canTransition("created", "delivered")).toBe(false);
  expect(canTransition("delivered", "returned")).toBe(false);
});

test("cancel is allowed before the driver has the order", () => {
  expect(canTransition("created", "cancelled")).toBe(true);
  expect(canTransition("confirmed", "cancelled")).toBe(true);
  expect(canTransition("with_driver", "cancelled")).toBe(false);
});

test("customers can cancel only while the order is still created", () => {
  expect(canCustomerCancel("created")).toBe(true);
  expect(canCustomerCancel("confirmed")).toBe(false);
});

test("arrival counts preparation and delivery minutes from the latest confirmation", () => {
  const placed = Date.UTC(2026, 0, 1, 12, 0);
  const confirmed = placed + 4 * 60_000;
  const history = [
    { status: "created" as const, at: placed },
    { status: "confirmed" as const, at: confirmed },
  ];
  expect(expectedArrival({ status: "created", history: history.slice(0, 1), etaMinutes: 35 })).toBeNull();
  expect(expectedArrival({ status: "confirmed", history, etaMinutes: 35 })).toBe(confirmed + 35 * 60_000);
  expect(
    expectedArrival({ status: "with_driver", history: [...history, { status: "with_driver", at: confirmed + 60_000 }], etaMinutes: 35 }),
  ).toBe(confirmed + 35 * 60_000);
  expect(expectedArrival({ status: "delivered", history, etaMinutes: 35 })).toBeNull();
  expect(expectedArrival({ status: "confirmed", history })).toBeNull();
});
