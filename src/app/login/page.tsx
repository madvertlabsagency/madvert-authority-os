import { AuthFrame } from "../AuthFrame";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; reset?: string; error?: string }> }) {
  const sp = await searchParams;
  return (
    <AuthFrame title="Sign in" subtitle="Reputation Management & AI Brand Intelligence">
      <LoginForm next={sp.next} notice={sp.reset ? "Password updated. Sign in with your new password." : sp.error === "no-workspace" ? "Your account is not a member of any workspace yet." : undefined} />
    </AuthFrame>
  );
}
