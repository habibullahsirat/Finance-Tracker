import Link from "next/link";
import { Suspense } from "react";
import { redirectAuthenticatedUser } from "@/lib/auth/session";
import { ActionForm } from "@/components/auth/action-form";
import { AuthShell } from "@/components/auth/auth-shell";
import { requestPasswordResetAction } from "@/app/actions/auth";

async function ForgotPasswordContent() {
  await redirectAuthenticatedUser();
  return <AuthShell title="Reset your password" intro="Enter your account email. If it matches an account, we’ll send a secure reset link." footer={<Link href="/login">Back to sign in</Link>}>
    <ActionForm action={requestPasswordResetAction} fields={[{ name: "email", label: "Email", type: "email", autoComplete: "email" }]} button="Send reset link" />
  </AuthShell>;
}

export default function ForgotPasswordPage() {
  return <Suspense fallback={<div className="loading-shell">Loading password recovery…</div>}><ForgotPasswordContent /></Suspense>;
}
