import { getCurrentUser } from "@/lib/auth/session";
import { ensureProfile } from "@/lib/profile/service";
import { updateProfileAction } from "@/app/actions/auth";
import { ActionForm } from "@/components/auth/action-form";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const profile = await ensureProfile(user);
  return <div className="page-content"><p className="eyebrow"><span className="eyebrow-dot" />ACCOUNT</p><h1>Your profile</h1><p className="dashboard-intro">Your sign-in email is managed by Supabase Auth. Update your display name below.</p>
    <section className="settings-card"><label className="field"><span>Email</span><input value={user.email ?? ""} readOnly /></label>
      <ActionForm action={updateProfileAction} fields={[{ name: "fullName", label: "Full name", autoComplete: "name", defaultValue: profile.fullName ?? "" }]} button="Save profile" />
    </section>
  </div>;
}
