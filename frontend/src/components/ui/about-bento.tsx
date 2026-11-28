import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, LineChart, ListChecks, Sparkles, UtensilsCrossed } from 'lucide-react';
import { Card } from '@/components/ui/card';

const TOOLS = [
  { icon: CalendarDays, label: 'Plan' },
  { icon: ListChecks, label: 'Train' },
  { icon: LineChart, label: 'Review' },
  { icon: UtensilsCrossed, label: 'Eat' }
];

export function AboutBento() {
  return (
    <section className="marketing-container py-20 sm:py-24">
      <div className="grid gap-6 lg:grid-cols-[1fr_0.58fr] lg:items-end lg:gap-16">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#e11d2e]">
            Our mission
          </p>
          <h2 className="mt-4 max-w-3xl font-display text-[clamp(2.6rem,5.2vw,4.75rem)] font-extrabold leading-[0.95] tracking-[-0.01em] text-[#f7f2e8]">
            Make consistent training{' '}
            <span className="italic text-[#e11d2e]">easier than skipping it.</span>
          </h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-white/50 sm:text-base">
          FitZone keeps the plan, the session and the diet in one calm loop, so the only
          decision left is to show up and do the work.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-3 md:grid-cols-4 md:auto-rows-[200px]">
        <Card className="relative min-h-[400px] overflow-hidden rounded-2xl border-white/10 bg-[#0a0a0c] md:col-span-2 md:row-span-2 md:min-h-0">
          <img
            src="/landing.webp"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover object-[62%_center] opacity-30"
            loading="lazy"
            draggable={false}
          />
          <div
            className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,8,10,0.25)_0%,rgba(8,8,10,0.55)_45%,#08080a_92%)]"
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full flex-col justify-between p-7 sm:p-9">
            <span className="w-fit rounded-full border border-white/15 bg-black/35 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.18em] text-white/60 backdrop-blur-sm">
              Built for the gym floor
            </span>
            <div>
              <h3 className="max-w-md font-display text-[clamp(2.3rem,3.4vw,3.5rem)] font-extrabold leading-[0.94] tracking-[-0.01em] text-[#f7f2e8]">
                One place for the{' '}
                <span className="italic text-[#e11d2e]">whole loop.</span>
              </h3>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/55">
                Plan the week, log every set, review what is working, and keep your diet
                pointed at the same goal. No app-hopping between the four.
              </p>
            </div>
          </div>
        </Card>

        <Card className="flex min-h-[200px] flex-col justify-between rounded-2xl border-none bg-[#e11d2e] p-7 text-white">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/70">
            Inside the app
          </p>
          <div>
            <div className="flex items-end gap-2">
              <span className="font-display text-7xl font-extrabold leading-[0.7] tracking-tight">04</span>
              <span className="mb-0.5 text-sm font-medium text-white/75">tools</span>
            </div>
            <p className="mt-4 max-w-[15rem] text-sm leading-relaxed text-white/80">
              Plan, train, review and eat in one loop.
            </p>
            <div className="mt-5 flex items-center gap-3 text-white/80">
              {TOOLS.map(({ icon: Icon, label }) => (
                <span key={label} title={label}>
                  <Icon className="size-4" aria-hidden="true" />
                  <span className="sr-only">{label}</span>
                </span>
              ))}
            </div>
          </div>
        </Card>

        <Card className="flex min-h-[200px] flex-col justify-between rounded-2xl border-[#e7dfce] bg-[#f7f2e8] p-7 text-[#0a0a0c]">
          <span className="grid size-9 place-items-center rounded-full bg-[#e11d2e] text-white">
            <Sparkles className="size-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-display text-3xl font-extrabold leading-none tracking-tight">
              AI diet plans
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#0a0a0c]/60">
              Targets and meal guidance shaped around your goal, not a generic template.
            </p>
          </div>
        </Card>

        <Card className="rounded-2xl border-white/10 bg-[#0d0d10] p-1 md:col-span-2">
          <Link
            to="/signup"
            className="group flex h-full min-h-[176px] items-center justify-between gap-6 rounded-xl p-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e11d2e]"
          >
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#e11d2e]">
                Make it yours
              </p>
              <h3 className="mt-2 font-display text-3xl font-extrabold leading-none tracking-tight text-[#f7f2e8]">
                Build your first week.
              </h3>
              <p className="mt-2 text-sm text-white/45">
                Start with a plan that fits your schedule, not the other way around.
              </p>
            </div>
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#e11d2e] text-white transition-colors duration-200 group-hover:bg-[#f7f2e8] group-hover:text-[#0a0a0c]">
              <ArrowUpRight className="size-5" aria-hidden="true" />
            </span>
          </Link>
        </Card>
      </div>
    </section>
  );
}
