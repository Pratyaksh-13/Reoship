import { useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";

export const Route = createFileRoute("/request")({
  component: LegacyRequestRedirect,
});

function LegacyRequestRedirect() {
  const navigate = useNavigate();

  useEffect(() => {
    let signedIn = false;
    try {
      signedIn = Boolean(window.sessionStorage.getItem("reoship-sample-user"));
    } catch {
      signedIn = false;
    }
    void navigate({ to: signedIn ? "/workspace" : "/login", replace: true });
  }, [navigate]);

  return null;
}
