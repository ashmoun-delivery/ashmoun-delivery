import { expect, test } from "vitest";
import { canCustomerCancel, canTransition } from "./orderStatus";

test("orders move forward through the delivery flow only", () => {
  expect(canTransition("created", "confirmed")).toBe(true);
  expect(canTransition("confirmed", "with_driver")).toBe(true);
  expect(canTransition("with_driver", "delivered")).toBe(true);
  expect(canTransition("with_driver", "returned")).toBe(true);
  expect(canTransition("created", "delivered")).toBe(false);
  expect(canTransition("delivered", "returned")).toBe(false);
});

test("cancel is allowed while the order is active, not once it's delivered", () => {
  expect(canTransition("created", "cancelled")).toBe(true);
  expect(canTransition("confirmed", "cancelled")).toBe(true);
  expect(canTransition("with_driver", "cancelled")).toBe(true);
  expect(canTransition("delivered", "cancelled")).toBe(false);
});

test("claimed is automatic and never an admin-selectable forward step", () => {
  expect(canTransition("created", "claimed")).toBe(false);
  expect(canTransition("claimed", "confirmed")).toBe(true);
  expect(canTransition("claimed", "cancelled")).toBe(true);
});

test("customers can cancel only while the order is still created", () => {
  expect(canCustomerCancel("created")).toBe(true);
  expect(canCustomerCancel("confirmed")).toBe(false);
});
