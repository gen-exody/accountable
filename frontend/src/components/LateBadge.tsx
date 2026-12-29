/** Marks an open deal that's past its expected close date (D8). */
export function LateBadge() {
  return (
    <span className="inline-block rounded-[6px] bg-alert px-[7px] py-1 text-xs leading-none font-semibold text-white">
      Late
    </span>
  );
}
