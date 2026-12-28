import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Logo from './Logo';

export default function LegalLayout({ icon: Icon, title, updated, intro, sections }) {
  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <Logo />
          <Link to="/" className="flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-ink"><ArrowLeft size={16} /> Back</Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-14">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600"><Icon size={24} /></span>
        <h1 className="mt-5 text-4xl font-extrabold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm font-semibold text-slate-400">Last updated {updated}</p>
        <p className="mt-6 text-lg leading-relaxed text-slate-600">{intro}</p>
        <div className="mt-10 space-y-8">
          {sections.map((section, i) => (
            <section key={section.title} className="rounded-3xl border border-slate-200 bg-white p-7 shadow-card">
              <h2 className="text-lg font-extrabold"><span className="mr-2 text-brand-600">{i + 1}.</span>{section.title}</h2>
              <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-slate-600">
                {section.body.map((p) => <p key={p}>{p}</p>)}
              </div>
            </section>
          ))}
        </div>
        <p className="mt-10 text-center text-xs text-slate-400">Template content for demonstration. Have it reviewed by a lawyer before using it commercially.</p>
      </main>
    </div>
  );
}
