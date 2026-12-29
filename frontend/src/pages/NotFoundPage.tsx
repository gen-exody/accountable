import { Link } from "react-router";
import { Page } from "@/components/Page";

/** For an address that isn't one of Accountable's. */
export function NotFoundPage() {
  return (
    <Page title="Page not found">
      <div className="panel grid justify-items-center gap-3 px-6 py-24 text-center">
        <h1 className="text-[22px]">We couldn't find that page</h1>
        <Link to="/" className="text-link">
          Go to the dashboard
        </Link>
      </div>
    </Page>
  );
}
