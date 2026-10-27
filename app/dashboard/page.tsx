import { getCurrentUser } from "@/lib/auth/session";
import { ensureProfile } from "@/lib/profile/service";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

async function DashboardContent({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  // This page verifies a Supabase session and reads profile data, so it belongs
  // to the request-time portion of the dashboard rather than the static shell.
  await connection();
  const user = await getCurrentUser();
  if (!user) return null;
  const profile = await ensureProfile(user);
  const query = await searchParams;
  return <div className="page-content"><p className="eyebrow"><span className="eyebrow-dot" />YOUR WORKSPACE</p><h1>Good to see you{profile.fullName ? `, ${profile.fullName}` : ""}.</h1>
    <p className="dashboard-intro">Your account is ready. FinTrack’s income, spending, budgets, and goals are planned for a future phase.</p>
    {query.error === "signout" && <p className="form-message" role="alert">Sign out could not be confirmed. Please try again.</p>}
    <section className="settings-card profile-summary"><div><span className="summary-label">PROFILE</span><strong>{profile.fullName || "Name not set"}</strong><span>{user.email ?? "Email unavailable"}</span></div><Link href="/dashboard/profile">Manage profile →</Link><Link href="/dashboard/security">Account security →</Link></section>
    <section className="empty-feature"><span className="feature-icon">✳</span><div><h2>Your financial overview will appear here</h2><p>No financial records are collected or displayed in Phase 2.</p></div><span className="coming-soon">COMING LATER</span></section>
  </div>;
}

export default function DashboardPage(props: { searchParams: Promise<{ error?: string }> }) {
  return <Suspense fallback={<div className="loading-shell">Loading your workspace…</div>}><DashboardContent {...props} /></Suspense>;
}
