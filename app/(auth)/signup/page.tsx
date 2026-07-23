import { Suspense } from "react";
import { SignupForm } from "@/components/auth/auth-forms";

export default function SignupPage() {
  return (
    <div>
      <h2 className="mb-4 text-lg font-semibold">Create your account</h2>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
        <SignupForm />
      </Suspense>
    </div>
  );
}
