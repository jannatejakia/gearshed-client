"use client";

import { inferAdditionalFields, jwtClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

export const authClient = createAuthClient({
  plugins: [
    jwtClient(),
    inferAdditionalFields({
      user: {
        role: { type: "string", required: false, defaultValue: "customer", input: true },
        phone: { type: "string", required: false, input: true },
        address: { type: "string", required: false, input: true },
      },
    }),
  ],
});

export const googleEnabled = process.env.NEXT_PUBLIC_GOOGLE_ENABLED === "true";

function getSafeDestination(value) {
  const fallback = "/dashboard";
  if (!value?.startsWith("/") || value.startsWith("//") || /[\s\\]/u.test(value)) {
    return fallback;
  }

  const origin = "https://gearshed.invalid";
  const url = new URL(value, origin);
  if (url.origin !== origin || url.pathname.startsWith("//") ||
      /%2f|%5c|%00/i.test(url.pathname)) {
    return fallback;
  }

  return `${url.pathname}${url.search}${url.hash}`;
}

export function useAuthFlow(page) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, isPending, refetch } = authClient.useSession();
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const destination = getSafeDestination(searchParams.get("next"));
  const query = new URLSearchParams({ next: destination });
  const nextQuery = `?${query}`;
  const oauth = searchParams.get("oauth");
  const finishingGoogle = oauth === "complete" && (isPending || Boolean(session?.user));
  const googleFailed = oauth === "failed" || (oauth === "complete" && !finishingGoogle);

  useEffect(() => {
    if (oauth !== "complete" || isPending || !session?.user) return;
    toast.success("Signed in with Google.", { id: "gearshed-google-success" });
    router.replace(destination);
  }, [destination, isPending, oauth, router, session?.user]);

  async function submit(request, successMessage) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    try {
      const { error } = await request();
      if (error) throw new Error(error.message || "Authentication failed. Please try again.");
      await refetch();
      toast.success(successMessage);
      router.replace(destination);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Authentication failed. Please try again.");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function continueWithGoogle() {
    if (!googleEnabled || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    try {
      const { data, error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: `${page}${nextQuery}&oauth=complete`,
        errorCallbackURL: `${page}${nextQuery}&oauth=failed`,
      });
      if (error || !data?.url) {
        throw new Error(error?.message || "Could not start Google sign-in.");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not start Google sign-in.");
      inFlight.current = false;
      setBusy(false);
    }
  }

  return { busy, continueWithGoogle, finishingGoogle, googleFailed, nextQuery, submit };
}
