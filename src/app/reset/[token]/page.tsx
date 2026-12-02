import { AuthFrame } from "../../AuthFrame";
import { ResetForm } from "./ResetForm";

export default async function ResetPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <AuthFrame title="Choose a new password" subtitle="This link works once and expires after one hour.">
      <ResetForm token={token} />
    </AuthFrame>
  );
}
