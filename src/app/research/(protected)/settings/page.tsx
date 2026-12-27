import { researchSignOutAction } from "@/lib/research/auth";
import { requireResearchUser } from "@/lib/research/guard";

export const metadata = { title: "Settings | Research Desk" };

export default async function ResearchSettingsPage() {
  const { user } = await requireResearchUser();

  return (
    <>
      <p className="rd-kicker">Settings</p>
      <h1 className="rd-title">Desk account</h1>
      <p className="rd-lead">
        This account belongs to the Research Desk project. Signing out here does not use the public
        website sign-out.
      </p>
      <section className="rd-panel" style={{ marginTop: 18, maxWidth: 640 }}>
        <h2>Signed in</h2>
        <p className="rd-muted" style={{ marginTop: 8 }}>
          {user.email}
        </p>
        <form action={researchSignOutAction} style={{ marginTop: 16 }}>
          <button type="submit" className="rd-btn">
            Sign out of the Research Desk
          </button>
        </form>
      </section>
    </>
  );
}
