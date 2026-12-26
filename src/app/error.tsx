"use client";

import { Button } from "@/components/ui/button";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="container-page flex flex-col items-center justify-center py-28 text-center">
      <h1 className="text-3xl font-bold text-navy-900">Something went wrong</h1>
      <p className="mt-3 max-w-md text-slate-600">
        We could not load this page. Please try again, or return to the homepage.
      </p>
      <Button onClick={reset} variant="primary" className="mt-8">
        Try again
      </Button>
    </div>
  );
}
