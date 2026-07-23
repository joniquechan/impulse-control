import Link from "next/link";
import { redirect } from "next/navigation";
import { PigIllustration } from "@/components/piggy-bank/pig-illustration";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/data";

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <main className="relative overflow-hidden">
      <div className="mx-auto flex min-h-screen max-w-5xl flex-col px-4 py-8 sm:px-6">
        <header className="flex items-center justify-between">
          <p className="font-display text-xl font-semibold tracking-tight">
            Impulse Control
          </p>
          <div className="flex gap-2">
            <Button asChild variant="ghost">
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild>
              <Link href="/signup">Get started</Link>
            </Button>
          </div>
        </header>

        <section className="relative mt-16 flex flex-1 flex-col items-center justify-center pb-20 text-center">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_20%,color-mix(in_oklab,var(--primary)_22%,transparent),transparent_55%)]" />
          <PigIllustration className="mb-8 h-40 w-40 sm:h-52 sm:w-52" />
          <h1 className="font-display max-w-2xl text-4xl font-semibold tracking-tight sm:text-6xl">
            Impulse Control
          </h1>
          <p className="mt-4 max-w-lg text-lg text-muted-foreground">
            Reward yourself for purchases you resist. Every skipped latte fills your
            virtual piggy bank.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg">
              <Link href="/signup">Start saving</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/login">I have an account</Link>
            </Button>
          </div>
        </section>
      </div>
    </main>
  );
}
