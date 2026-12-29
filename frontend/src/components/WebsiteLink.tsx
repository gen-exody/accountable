/** Opens in a new tab (O2). Shown without its scheme, which says nothing. */
export function WebsiteLink({ website }: { website: string }) {
  return (
    <a href={website} target="_blank" rel="noreferrer" className="text-link">
      {website.replace(/^https?:\/\//i, "").replace(/\/$/, "")}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
