import { AuthFlow } from "@/features/auth-flow/components/AuthFlow";

/**
 * The phone step (/auth/login) and the code step (/auth/verify) are one
 * animated stage. It lives in this shared layout, so moving between the two
 * addresses keeps it mounted and animates instead of loading a page.
 */
export default function AuthFlowLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AuthFlow />
      {children}
    </>
  );
}
