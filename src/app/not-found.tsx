import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="container-page flex flex-col items-center justify-center py-28 text-center">
      <p className="text-sm font-bold uppercase tracking-[0.2em] text-teal-700">404</p>
      <h1 className="mt-3 text-4xl font-bold text-navy-900">Page not found</h1>
      <p className="mt-3 max-w-md text-slate-600">
        The page you are looking for does not exist or is no longer available.
      </p>
      <Button asChild className="mt-8" variant="primary">
        <Link href="/">Back to home</Link>
      </Button>
    </div>
  );
}
