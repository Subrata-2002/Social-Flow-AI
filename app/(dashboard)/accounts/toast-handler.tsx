"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";

export function AccountsToastHandler() {
  const searchParams = useSearchParams();

  useEffect(() => {
    const success = searchParams.get("success");
    const platform = searchParams.get("platform");
    const error = searchParams.get("error");
    const message = searchParams.get("message");

    if (success === "connected" && platform) {
      toast.success(`Successfully Connected!`, {
        description: `${platform} account has been linked and is now ready for use.`,
      });
      cleanupUrl();
    } else if (error) {
      const errorMsg = message || getErrorMessage(error);
      toast.error("Connection Failed", {
        description: errorMsg,
      });
      cleanupUrl();
    }
  }, [searchParams]);

  function cleanupUrl() {
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("success");
      url.searchParams.delete("platform");
      url.searchParams.delete("error");
      url.searchParams.delete("message");
      window.history.replaceState({}, "", url.pathname + url.search);
    }
  }

  function getErrorMessage(code: string): string {
    switch (code) {
      case "configuration_error":
        return "The platform OAuth credentials are not properly configured on the server.";
      case "state_mismatch":
        return "Validation failed due to a state token mismatch (possible CSRF). Please retry.";
      case "user_cancelled":
        return "The account linkage request was cancelled.";
      case "invalid_platform":
        return "The chosen social platform is invalid or not yet supported.";
      case "user_not_found":
        return "Your user profile could not be found in our database system.";
      default:
        return "An unknown error occurred during authorization. Please try again.";
    }
  }

  return null;
}
