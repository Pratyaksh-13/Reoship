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

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Validate a work email address and return an error message if invalid. */
export function validateWorkEmail(email: string): string | undefined {
  const trimmed = email.trim();
  if (!trimmed) return "Please enter your work email.";
  if (!EMAIL_PATTERN.test(trimmed)) return "Enter a valid email address.";
  return undefined;
}

export function validateWaitlist(values: WaitlistValues): WaitlistErrors {
  const errors: WaitlistErrors = {};

  if (!values.name.trim()) errors.name = "Please enter your name.";
  const emailError = validateWorkEmail(values.email);
  if (emailError) errors.email = emailError;
  if (!values.company.trim()) errors.company = "Please enter your company.";
  if (!values.role) errors.role = "Please choose an option.";

  return errors;
}
