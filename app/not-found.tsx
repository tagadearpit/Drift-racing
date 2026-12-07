import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center">
      <h1 className="text-6xl font-black text-rose-500 mb-2">404</h1>
      <h2 className="text-2xl font-bold mb-4 tracking-tight">Track Sector Not Found</h2>
      <p className="text-slate-400 max-w-md mb-8 text-sm">
        You seem to have drifted off the designated circuit. Let&apos;s get you back to the main track.
      </p>
      <Link
        href="/"
        className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 text-slate-950 font-bold hover:brightness-110 transition-all shadow-lg shadow-rose-500/20"
      >
        Return to Cockpit
      </Link>
    </div>
  );
}
