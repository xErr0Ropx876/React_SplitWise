import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ArrowRight, Check, Receipt, Users, Sparkles, BarChart3 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export default function Landing() {
  const { isAuthenticated, loading } = useAuth();

  if (!loading && isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-cream text-ink font-sans">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-paper border-b-2 border-ink">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-coral border-2 border-ink shadow-nb-sm rounded-[4px] flex items-center justify-center font-mono font-bold text-ink">
              ₹
            </div>
            <span className="font-serif text-xl font-bold tracking-tight">SplitWise+</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 font-mono text-xs font-bold uppercase tracking-wider">
            <a href="#features" className="hover:text-coral transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-coral transition-colors">
              How It Works
            </a>
            <a href="#breakdown" className="hover:text-coral transition-colors">
              Ledger Demo
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link to="/login" className="nb-btn bg-paper text-ink px-3.5 py-2">
              Log In
            </Link>
            <Link to="/register" className="nb-btn bg-coral text-ink px-4 py-2">
              Start Splitting
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="nb-badge bg-butter text-ink">
              INR PAISE PRECISION • REAL-TIME SYNC
            </span>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.08] tracking-tight">
              Good times shouldn&apos;t come with{' '}
              <span className="italic underline decoration-coral decoration-4 underline-offset-4">
                complicated math.
              </span>
            </h1>
            <p className="text-base sm:text-lg text-muted max-w-xl leading-relaxed">
              Split expenses, settle debts and keep your group finances organised — all in one
              place. Built for flatmates, trips, college crews, and families.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link to="/register" className="nb-btn bg-coral text-ink px-6 py-3 text-sm">
                Start Splitting <ArrowRight className="w-4 h-4" />
              </Link>
              <a href="#features" className="nb-btn bg-paper text-ink px-6 py-3 text-sm">
                Explore Features
              </a>
            </div>
          </div>

          {/* Editorial Receipt Collage */}
          <div className="lg:col-span-5 space-y-4">
            <div className="nb-card p-5 bg-paper">
              <div className="flex items-center justify-between pb-3 border-b-2 border-ink">
                <span className="font-mono text-xs font-bold uppercase">GOA TRIP 2026 • RECEIPT</span>
                <span className="nb-badge bg-peach text-ink">EQUAL SPLIT</span>
              </div>
              <div className="py-4 flex items-baseline justify-between">
                <div>
                  <p className="font-serif text-xl font-bold">Beach Shack Dinner</p>
                  <p className="font-mono text-xs text-muted mt-0.5">PAID BY RAHUL • 4 MEMBERS</p>
                </div>
                <p className="font-mono text-2xl font-bold tabular-nums">₹4,800.00</p>
              </div>
              <div className="pt-3 border-t-[1.5px] border-ink flex items-center justify-between text-xs font-mono">
                <span>EACH SHARE</span>
                <span className="font-bold">₹1,200.00</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-mint border-2 border-ink rounded-[4px] shadow-nb p-4 animate-nb-breathe">
                <p className="font-mono text-[11px] font-bold uppercase">YOU ARE OWED</p>
                <p className="font-serif text-2xl font-bold mt-1 tabular-nums">+₹3,600.00</p>
                <p className="font-mono text-[11px] mt-1">3 FRIENDS • SETTLED</p>
              </div>
              <div className="bg-lavender border-2 border-ink rounded-[4px] shadow-nb p-4">
                <p className="font-mono text-[11px] font-bold uppercase">SIMPLIFIED</p>
                <p className="font-serif text-2xl font-bold mt-1">5 → 2</p>
                <p className="font-mono text-[11px] mt-1">TRANSFERS SAVED</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Ticker Bar */}
      <div className="bg-mint border-y-2 border-ink py-3 px-4 overflow-hidden">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-x-6 gap-y-1 font-mono text-xs font-bold uppercase tracking-widest">
          <span>EQUAL SPLITS</span>
          <span>•</span>
          <span>EXACT AMOUNTS</span>
          <span>•</span>
          <span>PERCENTAGE</span>
          <span>•</span>
          <span>SHARES</span>
          <span>•</span>
          <span>INTEGER PAISE ACCURACY</span>
          <span>•</span>
          <span>LIVE SOCKET.IO</span>
        </div>
      </div>

      {/* 4 Pastel Feature Cards */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="mb-10">
          <span className="nb-badge bg-lavender text-ink">WHY SPLITWISE+</span>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold mt-3">
            Built for real Indian group expenses.
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              title: 'Split expenses your way.',
              desc: 'Equal, exact rupee amounts, percentages, or custom share units with deterministic paise rounding.',
              bg: 'bg-coral',
              icon: Receipt,
            },
            {
              title: 'Know exactly who owes whom.',
              desc: 'Live net balances across every group calculated from verified expenses and settlements.',
              bg: 'bg-mint',
              icon: Users,
            },
            {
              title: 'Settle up without awkward math.',
              desc: 'Smart debt simplification collapses messy multi-person webs into minimal transfers.',
              bg: 'bg-lavender',
              icon: Sparkles,
            },
            {
              title: 'Understand where money goes.',
              desc: 'Category breakdowns, monthly spending trends, and group-by-group visual analytics.',
              bg: 'bg-butter',
              icon: BarChart3,
            },
          ].map(({ title, desc, bg, icon: Icon }) => (
            <div key={title} className={`${bg} border-2 border-ink rounded-[4px] shadow-nb p-6 flex flex-col justify-between`}>
              <div>
                <div className="w-10 h-10 bg-paper border-2 border-ink rounded-[4px] flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-serif text-xl font-bold leading-snug">{title}</h3>
                <p className="text-sm mt-2 leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works & Example Breakdown */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-4">
            <span className="nb-badge bg-peach text-ink">HOW IT WORKS</span>
            <h2 className="font-serif text-3xl font-bold">Three steps to zero drama.</h2>
            {[
              { step: '01', title: 'Create a Group & Invite', text: 'Send secure email or QR invitations to roommates, friends, or travel buddies.' },
              { step: '02', title: 'Log & Split Bills', text: 'Enter expenses in INR with receipt uploads and any of the 4 splitting methods.' },
              { step: '03', title: 'Simplify & Settle', text: 'Follow the live Debt Simplification graph and record settlements in one click.' },
            ].map((item) => (
              <div key={item.step} className="nb-card p-4 flex gap-4 items-start">
                <span className="nb-badge bg-butter text-ink shrink-0">{item.step}</span>
                <div>
                  <h4 className="font-serif font-bold text-lg">{item.title}</h4>
                  <p className="text-sm text-muted mt-0.5">{item.text}</p>
                </div>
              </div>
            ))}
          </div>

          <div id="breakdown" className="lg:col-span-7 nb-card p-6">
            <div className="flex items-center justify-between pb-4 border-b-2 border-ink">
              <div>
                <span className="font-mono text-xs font-bold uppercase text-muted">SAMPLE LEDGER</span>
                <h3 className="font-serif text-2xl font-bold">Goa Trip — Expense Breakdown</h3>
              </div>
              <span className="nb-badge bg-mint text-ink">₹12,400.00 TOTAL</span>
            </div>
            <div className="overflow-x-auto mt-4">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b-2 border-ink font-mono text-xs uppercase">
                    <th className="py-2.5 pr-3">Member</th>
                    <th className="py-2.5 pr-3">Paid</th>
                    <th className="py-2.5 pr-3">Share</th>
                    <th className="py-2.5 text-right">Net Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/20 tabular-nums">
                  <tr>
                    <td className="py-3 pr-3 font-bold">Rahul</td>
                    <td className="py-3 pr-3">₹6,400.00</td>
                    <td className="py-3 pr-3">₹3,100.00</td>
                    <td className="py-3 text-right">
                      <span className="nb-badge bg-mint text-ink">+₹3,300.00</span>
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-3 font-bold">Priya</td>
                    <td className="py-3 pr-3">₹4,000.00</td>
                    <td className="py-3 pr-3">₹3,100.00</td>
                    <td className="py-3 text-right">
                      <span className="nb-badge bg-mint text-ink">+₹900.00</span>
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-3 font-bold">Sam</td>
                    <td className="py-3 pr-3">₹2,000.00</td>
                    <td className="py-3 pr-3">₹3,100.00</td>
                    <td className="py-3 text-right">
                      <span className="nb-badge bg-coral text-ink">-₹1,100.00</span>
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-3 font-bold">Alex</td>
                    <td className="py-3 pr-3">₹0.00</td>
                    <td className="py-3 pr-3">₹3,100.00</td>
                    <td className="py-3 text-right">
                      <span className="nb-badge bg-coral text-ink">-₹3,100.00</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="mt-4 pt-3 border-t-[1.5px] border-ink flex items-center justify-between text-xs font-mono">
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-4 h-4" /> ZERO-SUM VERIFIED IN PAISE
              </span>
              <Link to="/register" className="font-bold underline hover:text-coral">
                TRY IT FREE →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Large Coral Neo-Brutalist Footer */}
      <footer className="bg-coral border-t-2 border-ink py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <h2 className="font-mono text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-ink">
            SPLITWISE+
          </h2>
          <div className="mt-6 pt-6 border-t-2 border-ink flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-mono text-xs uppercase font-bold">
            <p>Split Expenses. Simplify Settlements. Stay in Balance.</p>
            <div className="flex gap-5">
              <Link to="/login" className="hover:underline">
                Log In
              </Link>
              <Link to="/register" className="hover:underline">
                Sign Up
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
