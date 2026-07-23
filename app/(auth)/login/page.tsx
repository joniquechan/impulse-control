import { Suspense } from "react";
import { LoginForm } from "@/components/auth/auth-forms";

export default function LoginPage() {
  return (
    <div>
      <h2 className="mb-4 text-lg font-semibold">Welcome back</h2>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
