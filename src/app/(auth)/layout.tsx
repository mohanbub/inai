import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-page grid items-center gap-10 py-14 lg:grid-cols-2 lg:py-20">
      <div className="hero-grid hidden rounded-3xl p-12 text-white lg:flex lg:min-h-[560px] lg:flex-col lg:justify-between">
        <Logo light />
        <div className="space-y-4">
          <h2 className="text-3xl font-bold leading-tight">
            Connecting People.<br />Creating Impact.
          </h2>
          <p className="max-w-md text-sm leading-relaxed text-slate-300">
            A trusted space for Tamil Nadu communities to ask for support, offer time, and build
            measurable social impact together — starting in Tiruvannamalai.
          </p>
        </div>
        <p className="text-xs text-teal-200">Piloting in Tiruvannamalai, Tamil Nadu</p>
      </div>
      <div className="mx-auto w-full max-w-lg">
        <div className="mb-8 lg:hidden"><Logo /></div>
        {children}
      </div>
    </div>
  );
}
