import { Link, Outlet } from 'react-router-dom';

const BENEFITS = [
  {
    title: 'Personalized workout plans',
    text: '7-day, muscle-wise plans built around your goals.'
  },
  {
    title: 'Diet & nutrition tracking',
    text: 'Daily targets, meal plans, and simple food logs.'
  },
  {
    title: 'Progress you can see',
    text: 'Strength, consistency, and body changes in one place.'
  },
  {
    title: 'AI diet assistant',
    text: 'Practical meal recommendations that fit your day.'
  }
];

export function AuthLayout() {
  return (
    <div className="plan-theme min-h-[100dvh] bg-[#060607] text-[#f7f2e8]">
      <div className="grid min-h-[100dvh] lg:grid-cols-2">
        <main className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-5 py-10 sm:px-10 lg:px-14 xl:px-20">
          <Link
            to="/"
            className="group absolute left-4 top-4 z-10 inline-flex items-center gap-1.5 text-sm font-medium text-white/45 transition-colors hover:text-white sm:left-6 sm:top-6"
          >
            <span aria-hidden="true" className="transition-transform group-hover:-translate-x-0.5">
              ←
            </span>
            Back
          </Link>
          <div
            className="pointer-events-none absolute -left-40 bottom-0 size-[28rem] rounded-full bg-[#e11d2e]/10 blur-[130px]"
            aria-hidden="true"
          />
          <div className="relative w-full max-w-md animate-fade-up">
            <Outlet />
          </div>
        </main>

        <aside className="relative hidden min-h-[100dvh] p-4 lg:block">
          <div className="relative h-[calc(100dvh-2rem)] overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#0a0a0c]">
            <picture className="absolute inset-0">
              <source srcSet="/side_image.webp" type="image/webp" />
              <img
                src="/side_image.png"
                alt=""
                aria-hidden="true"
                className="h-full w-full object-cover object-[64%_center]"
                loading="eager"
                decoding="async"
                draggable={false}
              />
            </picture>
            <div
              className="absolute inset-0 bg-[linear-gradient(90deg,rgba(6,6,7,0.98)_0%,rgba(6,6,7,0.9)_32%,rgba(6,6,7,0.35)_72%,rgba(6,6,7,0.1)_100%)]"
              aria-hidden="true"
            />
            <div
              className="absolute inset-0 bg-[linear-gradient(0deg,rgba(6,6,7,0.95)_0%,rgba(6,6,7,0.35)_55%,rgba(6,6,7,0.05)_100%)]"
              aria-hidden="true"
            />

            <div className="relative flex h-full flex-col justify-between p-7 xl:p-9">
              <div className="max-w-md">
                <p className="text-[10px] font-semibold uppercase tracking-[0.35em] text-white/45">
                  FitZone
                </p>
                <h2 className="mt-4 font-display text-[clamp(2.8rem,4.2vw,4rem)] font-extrabold leading-[0.88] text-[#f7f2e8]">
                  Plan. Train.
                  <br />
                  Track. <span className="italic text-[#e11d2e]">Grow.</span>
                </h2>
                <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/55">
                  Your all-in-one fitness companion for workouts,
                  <br />
                  diet, and real progress.
                </p>
              </div>

              <ul className="mt-8 border-t border-white/10">
                {BENEFITS.map((benefit, index) => (
                  <li
                    key={benefit.title}
                    className="flex gap-4 border-b border-white/10 py-3.5 last:border-b-0"
                  >
                    <span className="font-display text-sm font-bold text-[#e11d2e]">
                      0{index + 1}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[#f7f2e8]">{benefit.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-white/40">
                        {benefit.text}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
