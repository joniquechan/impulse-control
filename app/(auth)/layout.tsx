import { PigIllustration } from "@/components/piggy-bank/pig-illustration";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <div className="mb-8 flex flex-col items-center text-center">
        <PigIllustration className="mb-4 h-20 w-20" />
        <h1 className="font-display text-2xl font-semibold">Impulse Control</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track the money you didn’t spend.
        </p>
      </div>
      <div className="rounded-3xl border border-border/70 bg-card p-6 shadow-sm">
        {children}
      </div>
    </main>
  );
}
