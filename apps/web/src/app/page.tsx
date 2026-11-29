import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-ocean-950 via-ocean-900 to-slate-900 text-white">
      {/* Nav */}
      <nav className="flex items-center justify-between px-8 py-5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-ocean-500 flex items-center justify-center font-bold text-sm">SO</div>
          <span className="text-xl font-bold tracking-tight">Score Ocean</span>
        </div>
        <div className="flex gap-4">
          <Link href="/login" className="text-sm text-ocean-200 hover:text-white transition-colors">Log in</Link>
          <Link href="/register" className="text-sm bg-ocean-500 hover:bg-ocean-400 px-4 py-1.5 rounded-full transition-colors font-medium">
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="flex flex-col items-center text-center px-6 pt-24 pb-16">
        <span className="inline-flex items-center gap-2 bg-ocean-500/10 border border-ocean-500/30 text-ocean-300 text-xs font-semibold px-3 py-1 rounded-full mb-6">
          🏏 Multi-sport platform for auction & live scoring
        </span>
        <h1 className="text-5xl md:text-7xl font-black tracking-tight leading-tight mb-6">
          Sports Management,{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-ocean-400 to-cyan-300">
            Reimagined
          </span>
        </h1>
        <p className="text-lg text-ocean-200 max-w-2xl mb-10">
          Run IPL-style player auctions, track live scores ball-by-ball, manage tournaments across cricket, football, kabaddi, and more.
        </p>
        <div className="flex gap-4">
          <Link href="/register" className="bg-ocean-500 hover:bg-ocean-400 text-white font-semibold px-8 py-3 rounded-xl transition-all shadow-lg shadow-ocean-500/30">
            Start for free
          </Link>
          <Link href="/demo" className="border border-ocean-500/40 hover:border-ocean-400 text-ocean-200 hover:text-white font-semibold px-8 py-3 rounded-xl transition-all">
            Watch demo
          </Link>
        </div>
      </section>

      {/* Feature cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto px-6 py-16">
        {[
          {
            icon: '🔨',
            title: 'Live Auctions',
            desc: 'Real-time IPL-style player auctions with bid timer, purse tracking, and public spectator links.',
          },
          {
            icon: '📊',
            title: 'Live Scoring',
            desc: 'Ball-by-ball cricket scoring, live points tables, and auto-updated stats. Coming in Phase 2.',
          },
          {
            icon: '🏆',
            title: 'Tournament Engine',
            desc: 'League, knockout, and group-stage formats with auto fixture generation and digital certificates.',
          },
        ].map((f) => (
          <div key={f.title} className="bg-white/5 border border-white/10 rounded-2xl p-6 hover:bg-white/8 transition-colors">
            <div className="text-3xl mb-3">{f.icon}</div>
            <h3 className="text-lg font-bold mb-2">{f.title}</h3>
            <p className="text-sm text-ocean-200 leading-relaxed">{f.desc}</p>
          </div>
        ))}
      </section>

      {/* Footer */}
      <footer className="text-center text-ocean-400 text-xs py-8 border-t border-white/5">
        © 2026 Score Ocean. Built with ♥ for local sports communities.
      </footer>
    </main>
  );
}
