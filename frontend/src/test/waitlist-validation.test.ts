import { describe, expect, it } from "vitest";

import {
  validateWaitlist,
  validateWorkEmail,
  type WaitlistValues,
} from "@/lib/waitlist-validation";

const validValues: WaitlistValues = {
  name: "Alex Morgan",
  email: "alex@example.com",
  company: "Harbor Supply",
  phone: "",
  role: "Buyer",
  mainPort: "",
  needs: "",
};

describe("validateWaitlist", () => {
  it("requires a name, valid work email, company, and role", () => {
    expect(
      validateWaitlist({
        ...validValues,
        name: " ",
        email: "not-an-email",
        company: "",
        role: "",
      }),
    ).toEqual({
      name: "Please enter your name.",
      email: "Enter a valid email address.",
      company: "Please enter your company.",
      role: "Please choose an option.",
    });
  });

  it("accepts the required values without optional phone, port, or needs details", () => {
    expect(validateWaitlist(validValues)).toEqual({});
  });

  it("validates standalone work emails for waitlist bars", () => {
    expect(validateWorkEmail("")).toBe("Please enter your work email.");
    expect(validateWorkEmail("bad-email")).toBe("Enter a valid email address.");
    expect(validateWorkEmail("ops@reoship.com")).toBeUndefined();
  });
});
