export type WaitlistRole = "Buyer" | "Supplier" | "Other" | "";

export interface WaitlistValues {
  name: string;
  email: string;
  company: string;
  phone: string;
  role: WaitlistRole;
  mainPort: string;
  needs: string;
}

export type WaitlistField = "name" | "email" | "company" | "role";
export type WaitlistErrors = Partial<Record<WaitlistField, string>>;

export function validateWaitlist(values: WaitlistValues): WaitlistErrors {
  const errors: WaitlistErrors = {};

  if (!values.name.trim()) errors.name = "Please enter your name.";
  if (!values.email.trim()) {
    errors.email = "Please enter your work email.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = "Enter a valid email address.";
  }
  if (!values.company.trim()) errors.company = "Please enter your company.";
  if (!values.role) errors.role = "Please choose an option.";

  return errors;
}
