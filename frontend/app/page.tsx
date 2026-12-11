
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Archivo, Hanken_Grotesk } from "next/font/google";

const display = Archivo({
  subsets: ["latin"],
  variable: "--font-display",
  axes: ["wdth"],
});

const body = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-body",
});

type Status = "supported" | "contradicted" | "unverified";

type Claim = {
  text: string;
  status: Status;
  note: string;
  source: string;
  confidence: number;
};

type Part = string | Claim;

const STATUS: Record<Status, { label: string; color: string }> = {
  supported: { label: "Supported", color: "#78A995" },
  contradicted: { label: "Contradicted", color: "#C77D78" },
  unverified: { label: "Can't confirm", color: "#C5A96C" },
};

const samples: { name: string; parts: Part[] }[] = [
  {
    name: "Eiffel Tower",
    parts: [
      "The Eiffel Tower ",
      {
        text: "was completed in 1889",
        status: "supported",
        confidence: 97,
        note: "Opened 31 March 1889 for the Exposition Universelle.",
        source: "toureiffel.paris",
      },
      " and ",
      {
        text: "stands about 330 metres tall",
        status: "supported",
        confidence: 91,
        note: "330 m since a new antenna in 2022; 300 m without antennas.",
        source: "toureiffel.paris",
      },
      ". ",
      {
        text: "It was designed entirely by Gustave Eiffel",
        status: "contradicted",
        confidence: 88,
        note: "The first design came from Maurice Koechlin and Émile Nouguier, engineers at Eiffel's firm.",
        source: "britannica.com",
      },
      ", and ",
      {
        text: "it was meant to be dismantled after 10 years",
        status: "contradicted",
        confidence: 84,
        note: "The original permit ran for 20 years, not 10.",
        source: "britannica.com",
      },
      ". ",
      {
        text: "Most Parisians loved it from the start",
        status: "unverified",
        confidence: 41,
        note: "Prominent artists protested it publicly; wider public opinion in 1889 isn't well documented.",
        source: "No reliable source found",
      },
      ".",
    ],
  },
  {
    name: "Great Wall",
    parts: [
      "The Great Wall of China ",
      {
        text: "is visible from space with the naked eye",
        status: "contradicted",
        confidence: 93,
        note: "Astronauts, including China's Yang Liwei, report they could not see it unaided from orbit.",
        source: "nasa.gov",
      },
      ". Its walls ",
      {
        text: "stretch over 21,000 km in total",
        status: "supported",
        confidence: 89,
        note: "A 2012 Chinese survey measured all sections at 21,196 km.",
        source: "unesco.org",
      },
      ", and ",
      {
        text: "most of what stands today was built under the Ming dynasty",
        status: "supported",
        confidence: 86,
        note: "The best-preserved sections date from 1368–1644.",
        source: "unesco.org",
      },
      ". ",
      {
        text: "Workers were buried inside the wall",
        status: "unverified",
        confidence: 38,
        note: "A popular legend; no archaeological evidence of burials within the wall has been confirmed.",
        source: "No reliable source found",
      },
      ".",
    ],
  },
];

const features = [
  {
    title: "Claim extraction",
    body: "Break an AI answer into individual claims, so each one is examined on its own instead of judging the whole response at once.",
  },
  {
    title: "Evidence-based verification",
    body: "Each claim is checked against sources. See what the evidence says and whether the claim holds up.",
  },
  {
    title: "Confidence analysis",
    body: "Every verdict comes with a confidence score, shown next to the claim so you know how much weight to give it.",
  },
];

const steps = [
  [
    "Paste an AI answer",
    "Any chatbot, any length. Paste the text as it was written.",
  ],
  [
    "We split it into claims",
    "Each factual statement is pulled out so it can be checked on its own.",
  ],
  [
    "Read the verdicts",
    "Every claim gets a status, a confidence score and the sources behind it.",
  ],
];

const workspace = [
  {
    title: "Verification results",
    body: "Review claim-level findings and the evidence behind them.",
  },
  {
    title: "Query history",
    body: "Return to any previous check and its sources.",
  },
  {
    title: "Activity overview",
    body: "See how many answers you've checked and what turned up.",
  },
];

const faqs = [
  [
    "What is VeriGenAI?",
    "A tool for checking AI-generated answers. It pulls out the factual claims in a response, looks for evidence on each one and shows you which parts are reliable.",
  ],
  [
    "How do I verify an AI-generated response?",
    "Sign in, paste the response and start a check. You'll get a verdict, a confidence score and sources for every claim it contains.",
  ],
  [
    "What does the confidence score mean?",
    "How strongly the sources we found agree with our verdict. It is not a guarantee, so read the sources for anything that matters.",
  ],
  [
    "Why would a claim be marked Can't confirm?",
    "We couldn't find a reliable source either way. That doesn't make it false; it means you shouldn't rely on it without checking.",
  ],
  [
    "Can I go back to earlier checks?",
    "Yes. Every check is saved to your history when you're signed in.",
  ],
];

const spotlight = (e: React.MouseEvent<HTMLElement>) => {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--x", `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty("--y", `${e.clientY - rect.top}px`);
};

const glow =
  "relative overflow-hidden before:pointer-events-none before:absolute before:inset-0 before:opacity-0 before:transition-opacity before:duration-300 hover:before:opacity-100 before:bg-[radial-gradient(400px_circle_at_var(--x)_var(--y),rgba(84,122,108,0.14),transparent_60%)]";

export default function HomePage() {
  const [sample, setSample] = useState(0);
  const [revealed, setRevealed] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const [filter, setFilter] = useState<Status | null>(null);
  const [run, setRun] = useState(0);

  const claims = samples[sample].parts.filter(
    (p): p is Claim => typeof p !== "string"
  );

  const scanning = revealed < claims.length;

  useEffect(() => {
    setActive(null);
    setFilter(null);

    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reduce) {
      setRevealed(claims.length);
      setActive(
        claims.findIndex((c) => c.status === "contradicted")
      );
      return;
    }

    setRevealed(0);
    let n = 0;

    const timer = setInterval(() => {
      n += 1;
      setRevealed(n);

      if (n >= claims.length) {
        clearInterval(timer);
        setActive(
          claims.findIndex((c) => c.status === "contradicted")
        );
      }
    }, 550);

    return () => clearInterval(timer);
  }, [sample, run, claims.length]);

  const current =
    active !== null && active < revealed ? claims[active] : null;

  let idx = -1;

  return (
    <main
      className={`${display.variable} ${body.variable} min-h-screen bg-[#E8E9E6] font-[family-name:var(--font-body)] text-[#202528] selection:bg-[#A7B7B1]/50`}
    >
      <style>{`
        @keyframes pop {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: none; }
        }
        @keyframes scan {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
      `}</style>

      {/* HERO */}

      <section className="relative overflow-hidden bg-[#101214] text-[#E8E9E6]">
        <div className="pointer-events-none absolute -right-40 top-20 h-[500px] w-[500px] rounded-full border border-white/[0.045]" />
        <div className="pointer-events-none absolute -right-20 top-40 h-[350px] w-[350px] rounded-full border border-white/[0.045]" />

        <div className="relative mx-auto max-w-6xl px-6 pb-28 pt-16 text-center sm:pt-24">
          <h1 className="mx-auto max-w-4xl font-[family-name:var(--font-display)] text-5xl font-extrabold leading-[1.02] tracking-[-0.03em] [font-stretch:112%] sm:text-7xl">
            Don't take AI answers at face value.
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-[#A6AAA8]">
            Paste any AI response. VeriGenAI pulls out each factual claim,
            checks it against sources and shows you which parts hold up.
          </p>

          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/signup"
              className="group inline-flex items-center justify-center gap-2 bg-[#A7B7B1] px-7 py-3.5 font-semibold text-[#101817] transition hover:bg-[#C0CDC6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A7B7B1]"
            >
              Check your first answer
            </Link>

            <Link
              href="/about"
              className="border border-white/20 px-7 py-3.5 font-medium transition hover:border-white/50"
            >
              Learn how it works
            </Link>
          </div>

          <p className="mt-5 text-sm text-[#858D89]">
            Create a free account to start, or try the live example below.
          </p>

          {/* INTERACTIVE DEMO */}

          <div className="mx-auto mt-16 max-w-4xl border border-white/15 bg-[#191E20] text-left shadow-2xl shadow-black/40">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-3">
              <div className="flex gap-1 bg-white/5 p-1" role="tablist">
                {samples.map((s, i) => (
                  <button
                    key={s.name}
                    role="tab"
                    aria-selected={i === sample}
                    onClick={() => setSample(i)}
                    className={`px-3.5 py-1.5 text-sm transition ${
                      i === sample
                        ? "bg-[#A7B7B1] text-[#101817]"
                        : "text-[#A6AAA8] hover:text-white"
                    }`}
                  >
                    {s.name}
                  </button>
                ))}
              </div>

              <button
                onClick={() => setRun((r) => r + 1)}
                disabled={scanning}
                className="inline-flex items-center gap-2 px-3 py-1.5 text-sm text-[#A6AAA8] hover:text-white disabled:opacity-50"
              >
                {scanning ? (
                  <>
                    <span className="h-2 w-2 animate-pulse rounded-full bg-[#A7B7B1]" />
                    Checking {revealed + 1} of {claims.length}
                  </>
                ) : (
                  "Run again"
                )}
              </button>
            </div>

            <div className="grid md:grid-cols-[1fr_300px]">
              <div className="p-6 sm:p-8">
                <p className="text-sm text-[#858D89]">AI answer</p>

                <p className="mt-3 text-xl leading-[1.9] sm:text-[1.35rem]">
                  {samples[sample].parts.map((p, i) => {
                    if (typeof p === "string") {
                      return (
                        <span key={i} className="text-[#C9CDCB]">
                          {p}
                        </span>
                      );
                    }

                    idx += 1;
                    const n = idx;
                    const done = n < revealed;
                    const checking = n === revealed;
                    const st = STATUS[p.status];
                    const dim = filter && done && p.status !== filter;

                    return (
                      <button
                        key={i}
                        disabled={!done}
                        onClick={() => setActive(n)}
                        aria-pressed={active === n}
                        className={`rounded px-0.5 text-left underline decoration-2 underline-offset-[7px] transition-all duration-300 ${
                          dim ? "opacity-30" : ""
                        } ${
                          checking
                            ? "animate-[scan_1.2s_linear_infinite] bg-[linear-gradient(90deg,transparent,rgba(167,183,177,0.35),transparent)] bg-[length:200%_100%]"
                            : ""
                        }`}
                        style={{
                          textDecorationColor: done
                            ? st.color
                            : "rgba(255,255,255,0.15)",
                          backgroundColor:
                            done && active === n
                              ? `${st.color}26`
                              : undefined,
                          color: done ? "#fff" : "#C9C6D8",
                        }}
                      >
                        {p.text}
                      </button>
                    );
                  })}
                </p>
              </div>

              <aside className="border-t border-white/[0.08] p-6 md:border-l md:border-t-0">
                <div className="flex flex-col gap-2">
                  {(Object.keys(STATUS) as Status[]).map((k) => {
                    const st = STATUS[k];
                    const n = claims
                      .slice(0, revealed)
                      .filter((c) => c.status === k).length;

                    return (
                      <button
                        key={k}
                        onClick={() =>
                          setFilter((f) => (f === k ? null : k))
                        }
                        aria-pressed={filter === k}
                        className={`flex items-center justify-between border px-3 py-2 text-sm transition ${
                          filter === k
                            ? "border-white/25 bg-white/[0.07]"
                            : "border-white/[0.06] hover:border-white/15"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ background: st.color }}
                          />
                          {st.label}
                        </span>

                        <span
                          className="font-[family-name:var(--font-display)] text-lg tabular-nums"
                          style={{ color: st.color }}
                        >
                          {n}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-5 min-h-[180px]">
                  {current ? (
                    <div
                      key={`${sample}-${active}`}
                      className="motion-safe:animate-[pop_250ms_ease-out]"
                    >
                      <div className="flex items-baseline justify-between">
                        <span
                          className="font-medium"
                          style={{
                            color: STATUS[current.status].color,
                          }}
                        >
                          {STATUS[current.status].label}
                        </span>

                        <span className="font-[family-name:var(--font-display)] text-2xl font-bold">
                          {current.confidence}%
                        </span>
                      </div>

                      <div className="mt-2 h-1 overflow-hidden bg-white/10">
                        <div
                          className="h-full transition-[width] duration-700"
                          style={{
                            width: `${current.confidence}%`,
                            background: STATUS[current.status].color,
                          }}
                        />
                      </div>

                      <p className="mt-4 text-sm leading-6 text-[#C9CDCB]">
                        {current.note}
                      </p>

                      <p className="mt-3 flex items-center gap-1.5 text-xs text-[#858D89]">
                        {current.source}
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm text-[#858D89]">
                      {scanning
                        ? "Checking claims against sources..."
                        : "Click any underlined claim to see its evidence."}
                    </p>
                  )}
                </div>
              </aside>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}

      <section className="bg-[#E8E9E6]">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <h2 className="max-w-xl font-[family-name:var(--font-display)] text-4xl font-bold tracking-[-0.02em] sm:text-5xl">
            Verification beyond a single answer.
          </h2>

          <p className="mt-4 max-w-xl leading-7 text-[#606A65]">
            Understand what an AI response says, which claims need attention
            and what evidence supports the findings.
          </p>

          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {features.map(({ title, body }) => (
              <div
                key={title}
                onMouseMove={spotlight}
                className={`${glow} group border border-[#C9D0C9] bg-[#F0F1ED] p-7 transition-colors hover:border-[#547A6C]`}
              >
                <div className="h-1 w-10 bg-[#547A6C] transition-all duration-300 group-hover:w-20" />

                <h3 className="mt-8 font-[family-name:var(--font-display)] text-xl font-semibold">
                  {title}
                </h3>

                <p className="mt-3 leading-7 text-[#606A65]">
                  {body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}

      <section className="bg-[#202528] text-[#E8E9E6]">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <h2 className="font-[family-name:var(--font-display)] text-4xl font-bold tracking-[-0.02em] sm:text-5xl">
            From generated text to examined claims.
          </h2>

          <ol className="mt-12 grid gap-4 md:grid-cols-3">
            {steps.map(([title, text], i) => (
              <li
                key={title}
                className="group border border-white/15 p-7 transition hover:-translate-y-1 hover:border-[#78A995]"
              >
                <span className="font-[family-name:var(--font-display)] text-5xl font-bold text-white/15 transition-colors group-hover:text-[#78A995]">
                  {i + 1}
                </span>

                <h3 className="mt-4 text-lg font-semibold">{title}</h3>

                <p className="mt-2 leading-7 text-[#A6AAA8]">
                  {text}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* WORKSPACE */}

      <section className="bg-[#D9DDD8]">
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-24 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-4xl font-bold tracking-[-0.02em] sm:text-5xl">
              Keep your verification work organised.
            </h2>

            <p className="mt-4 max-w-md leading-7 text-[#606A65]">
              Every check is saved to your workspace, so you can come back to
              a verdict and its sources whenever you need them.
            </p>

            <Link
              href="/signup"
              className="group mt-8 inline-flex items-center gap-2 border-b border-[#547A6C] pb-1 font-semibold text-[#365C4F] hover:text-[#202528]"
            >
              Create your account
            </Link>
          </div>

          <div className="space-y-3">
            {workspace.map(({ title, body }) => (
              <div
                key={title}
                onMouseMove={spotlight}
                className={`${glow} flex items-center gap-4 border border-[#B6BEB8] bg-[#E8E9E6] p-5 transition-colors hover:border-[#547A6C]`}
              >
                <span className="w-1 self-stretch bg-[#547A6C]" />

                <div>
                  <h3 className="font-semibold">{title}</h3>
                  <p className="mt-1 text-sm text-[#606A65]">{body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}

      <section className="bg-[#E8E9E6]">
        <div className="mx-auto max-w-3xl px-6 py-24">
          <h2 className="font-[family-name:var(--font-display)] text-4xl font-bold tracking-[-0.02em]">
            Common questions
          </h2>

          <div className="mt-8 space-y-3">
            {faqs.map(([q, a]) => (
              <details
                key={q}
                className="group border border-[#C9D0C9] px-5 py-4 transition-colors open:border-[#547A6C] open:bg-[#F0F1ED]"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 font-medium">
                  {q}
                  <span className="text-2xl leading-none text-[#547A6C] transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>

                <p className="mt-3 leading-7 text-[#606A65]">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}

      <section className="bg-[#101214] px-6 py-24 text-[#E8E9E6]">
        <div className="mx-auto max-w-6xl border-y border-white/15 px-7 py-20 text-center">
          <h2 className="mx-auto max-w-2xl font-[family-name:var(--font-display)] text-4xl font-bold tracking-[-0.02em] sm:text-5xl">
            Make verification part of your workflow.
          </h2>

          <p className="mx-auto mt-5 max-w-xl leading-7 text-[#A6AAA8]">
            Examine AI-generated responses with a clear view of every claim,
            its evidence and its verdict.
          </p>

          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/signup"
              className="bg-[#A7B7B1] px-7 py-3.5 font-semibold text-[#101817] transition hover:bg-[#C0CDC6]"
            >
              Get started
            </Link>

            <Link
              href="/login"
              className="border border-white/20 px-7 py-3.5 font-medium transition hover:border-white/50"
            >
              Sign in
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
