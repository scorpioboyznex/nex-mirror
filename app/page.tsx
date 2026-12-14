const steps = [
  ["1 · Recon", "Screenshot the target on desktop and mobile. Map every section before writing code."],
  ["2 · Tokens", "Extract colors, fonts, spacing and radius into src/tokens/design-tokens.json."],
  ["3 · Rebuild", "Build section by section from the tokens only — structure mirrored, content yours."],
  ["4 · Verify", "Screenshot the mirror next to the target, diff, fix, repeat until they match."],
];

export default function Home() {
  return (
    <main className="mx-auto max-w-5xl px-6" style={{ paddingBlock: "var(--mirror-section)" }}>
      <p className="text-sm font-bold tracking-[0.3em]" style={{ color: "var(--mirror-accent)" }}>
        NEX-MIRROR
      </p>
      <h1 className="mt-4 text-5xl font-black leading-tight md:text-7xl">
        Mirror any website.
        <br />
        <span style={{ color: "var(--mirror-accent)" }}>Ship it as your own.</span>
      </h1>
      <p className="mt-6 max-w-2xl text-lg" style={{ color: "var(--mirror-muted)" }}>
        This placeholder page is where your mirror lands. Point your AI coding agent at a URL,
        follow <code>AGENTS.md</code>, and each section below gets replaced by the mirrored site —
        layout and tokens from the target, words and images from you.
      </p>
      <div className="mt-12 grid gap-4 md:grid-cols-2">
        {steps.map(([title, body]) => (
          <section
            key={title}
            className="p-6"
            style={{ background: "var(--mirror-surface)", borderRadius: "var(--mirror-radius-card)" }}
          >
            <h2 className="font-bold" style={{ color: "var(--mirror-accent)" }}>{title}</h2>
            <p className="mt-2" style={{ color: "var(--mirror-muted)" }}>{body}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
