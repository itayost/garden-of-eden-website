"use client";

/**
 * verify-2fa page - 2FA verification during login flow
 *
 * Shown when a user with MFA enabled completes first-factor auth (OTP)
 * but needs to complete second-factor (TOTP) before accessing dashboard.
 */

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { getSafeRedirectUrl } from "@/lib/utils/redirect";
import { TwoFactorLoading, TwoFactorStage } from "@/components/auth/TwoFactorStage";
import { TwoFactorVerify } from "@/components/auth/TwoFactorVerify";

export default function Verify2FAPage() {
  const [isChecking, setIsChecking] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const checkSession = async () => {
      const supabase = createClient();

      // Check if user has session
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        // No session - redirect to login
        router.push("/auth/login");
        return;
      }

      // Check AAL level
      const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

      if (!aalData) {
        // Error getting AAL - sign out and redirect to login (fail-closed for security)
        await supabase.auth.signOut();
        router.push("/auth/login");
        return;
      }

      // If already aal2 - no need for 2FA, redirect to dashboard
      if (aalData.currentLevel === "aal2") {
        const redirect = getSafeRedirectUrl(sessionStorage.getItem("redirectAfterAuth"));
        router.push(redirect);
        return;
      }

      // If no MFA enrolled (nextLevel is aal1), redirect to dashboard
      if (aalData.nextLevel !== "aal2") {
        const redirect = getSafeRedirectUrl(sessionStorage.getItem("redirectAfterAuth"));
        router.push(redirect);
        return;
      }

      // User needs 2FA verification - show the form
      setIsChecking(false);
    };

    checkSession();
  }, [router]);

  const handleSuccess = () => {
    const redirect = getSafeRedirectUrl(sessionStorage.getItem("redirectAfterAuth"));
    sessionStorage.removeItem("redirectAfterAuth");
    // Hard redirect to ensure cookies are sent to server
    window.location.href = redirect;
  };

  const handleCancel = () => {
    // Sign out and redirect to login
    const signOut = async () => {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/auth/login");
    };
    signOut();
  };

  return (
    <TwoFactorStage>
      {isChecking ? <TwoFactorLoading /> : <TwoFactorVerify onSuccess={handleSuccess} onCancel={handleCancel} />}
    </TwoFactorStage>
  );
}
