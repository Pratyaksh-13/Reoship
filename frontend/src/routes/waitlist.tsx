import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { SiteFooter, SiteHeader } from "@/components/reoship-site";
import { api } from "@/lib/api";
import {
  validateWaitlist,
  type WaitlistErrors,
  type WaitlistValues,
} from "@/lib/waitlist-validation";

export const Route = createFileRoute("/waitlist")({
  validateSearch: z.object({ email: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Join the Reoship waitlist" },
      {
        name: "description",
        content: "Get early access to Reoship, the clearer way to manage marine supply.",
      },
      { property: "og:title", content: "Join the Reoship waitlist" },
      {
        property: "og:description",
        content: "Get early access to Reoship, the clearer way to manage marine supply.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WaitlistPage,
});

function WaitlistPage() {
  const { email } = Route.useSearch();
  const [values, setValues] = useState<WaitlistValues>(() => ({
    name: "",
    email: email ?? "",
    company: "",
    phone: "",
    role: "",
    mainPort: "",
    needs: "",
  }));
  const [errors, setErrors] = useState<WaitlistErrors>({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function submitWaitlist(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateWaitlist(values);
    setErrors(nextErrors);
    setSubmitError("");
    if (Object.keys(nextErrors).length > 0) return;
    setSubmitting(true);
    try {
      await api.submitWaitlist(values);
      setSubmitted(true);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not save waitlist entry.");
    } finally {
      setSubmitting(false);
    }
  }

  function clearError(field: keyof WaitlistErrors) {
    setErrors((previous) => {
      const next = { ...previous };
      delete next[field];
      return next;
    });
  }

  return (
    <div className="min-h-screen text-foreground">
      <SiteHeader />
      <main className="waitlist-page">
        <div className="waitlist-card">
          {submitted ? (
            <div className="success-state" role="status">
              <span className="success-icon">
                <Check size={30} strokeWidth={2.5} aria-hidden="true" />
              </span>
              <h1>You're on the list. We'll be in touch soon.</h1>
              <Link to="/" className="button-secondary">
                <ArrowLeft size={17} aria-hidden="true" /> Back to home
              </Link>
            </div>
          ) : (
            <>
              <div className="waitlist-card-header">
                <span className="eyebrow">Early access</span>
                <h1 className="section-heading">Join the waitlist</h1>
                <p>Tell us a little about your marine supply needs.</p>
              </div>
              <form className="waitlist-form" noValidate onSubmit={submitWaitlist}>
                <div className="form-field">
                  <label htmlFor="waitlist-name">
                    Name <span aria-hidden="true">*</span>
                  </label>
                  <input
                    className="text-input"
                    id="waitlist-name"
                    name="name"
                    autoComplete="name"
                    value={values.name}
                    onChange={(event) => {
                      setValues((previous) => ({ ...previous, name: event.currentTarget.value }));
                      clearError("name");
                    }}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? "waitlist-name-error" : undefined}
                  />
                  {errors.name ? (
                    <span className="field-error" id="waitlist-name-error">
                      {errors.name}
                    </span>
                  ) : null}
                </div>
                <div className="form-field">
                  <label htmlFor="waitlist-email">
                    Work email <span aria-hidden="true">*</span>
                  </label>
                  <input
                    className="text-input"
                    id="waitlist-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={values.email}
                    onChange={(event) => {
                      setValues((previous) => ({ ...previous, email: event.currentTarget.value }));
                      clearError("email");
                    }}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? "waitlist-email-error" : undefined}
                  />
                  {errors.email ? (
                    <span className="field-error" id="waitlist-email-error">
                      {errors.email}
                    </span>
                  ) : null}
                </div>
                <div className="form-field">
                  <label htmlFor="waitlist-company">
                    Company <span aria-hidden="true">*</span>
                  </label>
                  <input
                    className="text-input"
                    id="waitlist-company"
                    name="company"
                    autoComplete="organization"
                    value={values.company}
                    onChange={(event) => {
                      setValues((previous) => ({
                        ...previous,
                        company: event.currentTarget.value,
                      }));
                      clearError("company");
                    }}
                    aria-invalid={Boolean(errors.company)}
                    aria-describedby={errors.company ? "waitlist-company-error" : undefined}
                  />
                  {errors.company ? (
                    <span className="field-error" id="waitlist-company-error">
                      {errors.company}
                    </span>
                  ) : null}
                </div>
                <div className="form-field">
                  <label htmlFor="waitlist-phone">
                    Phone <span className="field-optional">(optional)</span>
                  </label>
                  <input
                    className="text-input"
                    id="waitlist-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    value={values.phone}
                    onChange={(event) =>
                      setValues((previous) => ({ ...previous, phone: event.currentTarget.value }))
                    }
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="waitlist-role">
                    I am a <span aria-hidden="true">*</span>
                  </label>
                  <select
                    className="select-input"
                    id="waitlist-role"
                    name="role"
                    value={values.role}
                    onChange={(event) => {
                      setValues((previous) => ({
                        ...previous,
                        role: event.currentTarget.value as WaitlistValues["role"],
                      }));
                      clearError("role");
                    }}
                    aria-invalid={Boolean(errors.role)}
                    aria-describedby={errors.role ? "waitlist-role-error" : undefined}
                  >
                    <option value="">Select one</option>
                    <option value="Buyer">Buyer</option>
                    <option value="Supplier">Supplier</option>
                    <option value="Other">Other</option>
                  </select>
                  {errors.role ? (
                    <span className="field-error" id="waitlist-role-error">
                      {errors.role}
                    </span>
                  ) : null}
                </div>
                <div className="form-field">
                  <label htmlFor="waitlist-port">Main port</label>
                  <input
                    className="text-input"
                    id="waitlist-port"
                    name="mainPort"
                    value={values.mainPort}
                    onChange={(event) =>
                      setValues((previous) => ({
                        ...previous,
                        mainPort: event.currentTarget.value,
                      }))
                    }
                    placeholder="Singapore, Rotterdam, Mumbai"
                  />
                </div>
                <div className="form-field form-field-wide">
                  <label htmlFor="waitlist-needs">What do you need?</label>
                  <textarea
                    className="textarea-input"
                    id="waitlist-needs"
                    name="needs"
                    value={values.needs}
                    onChange={(event) =>
                      setValues((previous) => ({ ...previous, needs: event.currentTarget.value }))
                    }
                    placeholder="Tell us about the supplies or shipments you handle."
                  />
                </div>
                {submitError ? (
                  <p className="field-error form-field-wide" role="alert">
                    {submitError}
                  </p>
                ) : null}
                <button className="button-primary waitlist-submit" type="submit" disabled={submitting}>
                  {submitting ? "Saving..." : "Join the waitlist"}{" "}
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              </form>
            </>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
