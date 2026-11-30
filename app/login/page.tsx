import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Sign in · Pepper" };

export default function LoginPage() {
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="hidden flex-col justify-between bg-sidebar p-10 text-sidebar-foreground lg:flex">
        <span className="font-grotesk text-xl font-bold tracking-[-0.04em] text-sidebar-accent-foreground">
          pepper<span className="opacity-50">.</span>
        </span>
        <div className="space-y-4">
          <span className="block h-1 w-12 rounded-full bg-highlight" aria-hidden />
          <p className="max-w-sm font-heading text-3xl font-semibold leading-tight tracking-tight text-sidebar-accent-foreground">
            Punch in, track the work, take your breaks.
          </p>
          <p className="max-w-sm text-sm">Your everyday remote work companion — local and work time, side by side.</p>
        </div>
      </section>

      <section className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm animate-fade-in">
          <h1 className="font-grotesk text-5xl font-bold tracking-[-0.05em] lg:hidden">
            pepper<span className="opacity-50">.</span>
          </h1>
          <h2 className="mt-2 font-heading text-xl font-semibold tracking-tight lg:mt-0 lg:text-2xl">Sign in</h2>
          <p className="mb-8 mt-1 text-sm text-muted-foreground">Welcome back. Enter your credentials to continue.</p>
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
