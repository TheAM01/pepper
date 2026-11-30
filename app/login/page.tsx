import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Sign in · Pepper" };

export default function LoginPage() {
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <div className="w-full max-w-sm">
        <h1 className="text-5xl font-bold tracking-[-0.05em]">
          pepper<span className="text-muted">.</span>
        </h1>
        <p className="mb-10 mt-2 text-sm text-muted">Everyday remote work companion.</p>
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
