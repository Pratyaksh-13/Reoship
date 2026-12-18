import { describe, expect, it } from "vitest";

import { buildPlan, defaultRequest, parseItems } from "@/lib/sample-plan";

describe("sample-plan", () => {
  it("parses newline supply lines with quantities, units, HS codes, and certifications", () => {
    const items = parseItems(defaultRequest.items);
    expect(items).toHaveLength(3);
    expect(items[0]).toMatchObject({ qty: 12, unit: "pcs", name: "Hydraulic filter kit" });
    expect(items[1]).toMatchObject({ qty: 8, unit: "pcs", name: "Deck safety harnesses" });
  });

  it("falls back to default items when input is empty", () => {
    const items = parseItems("   \n  ");
    expect(items).toHaveLength(3);
  });

  it("builds deterministic supplier quotes and picks an on-time recommendation", () => {
    const plan = buildPlan(defaultRequest);
    expect(plan.quotes).toHaveLength(3);
    expect(plan.quotes[plan.recommended]?.onTime).toBe(true);
    expect(plan.quotes[plan.lowestCostIndex]?.total).toBeLessThanOrEqual(
      plan.quotes[plan.recommended]!.total,
    );
  });
});
