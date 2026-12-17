export function Flip({ text }: { text: string }) {
  return (
    <span className="cells mono" aria-hidden="true">
      {[...text].map((ch, i) => (
        <span key={`${i}-${ch}`} className={ch === "." ? "cell dot" : "cell"} style={{ animationDelay: `${i * 40}ms` }}>
          {ch}
        </span>
      ))}
    </span>
  );
}
