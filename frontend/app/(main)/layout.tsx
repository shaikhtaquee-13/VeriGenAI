
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();

  const [status, setStatus] = useState<
    "checking" | "authenticated" | "redirecting" | "error"
  >("checking");

  useEffect(() => {
    const controller = new AbortController();

    const checkAuthentication = async () => {
      try {
        const response = await fetch(
          `${API_BASE}/api/v1/me`,
          {
            method: "GET",
            credentials: "include",
            cache: "no-store",
            signal: controller.signal,
          }
        );

        if (response.status === 401 || response.status === 403) {
          setStatus("redirecting");
          router.replace("/login");
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to verify authentication.");
        }

        setStatus("authenticated");
      } catch (error) {
        if (controller.signal.aborted) return;

        console.error("Authentication check failed:", error);
        setStatus("error");
      }
    };

    checkAuthentication();

    return () => controller.abort();
  }, [router]);

  // LOADING / REDIRECTING STATE
  if (status === "checking" || status === "redirecting") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />

          <p className="mt-4 text-sm text-muted-foreground">
            {status === "checking"
              ? "Verifying your session..."
              : "Redirecting to login..."}
          </p>
        </div>
      </div>
    );
  }

  // ERROR STATE
  if (status === "error") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-foreground">
        <p className="text-sm text-muted-foreground">
          Unable to verify your session. Please try again.
        </p>

        <button
          onClick={() => window.location.reload()}
          className="rounded-lg bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Retry
        </button>
      </div>
    );
  }

  return <main>{children}</main>;
}
