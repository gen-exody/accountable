import { useState } from "react";
import { useDashboard } from "@/api/hooks";
import { ContactForm } from "@/components/ContactForm";
import { DealsWonChart } from "@/components/dashboard/DealsWonChart";
import { NeedsAttention } from "@/components/dashboard/NeedsAttention";
import { OpeningLine } from "@/components/dashboard/OpeningLine";
import { OpenPipelineChart } from "@/components/dashboard/OpenPipelineChart";
import { RecentActivity } from "@/components/dashboard/RecentActivity";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { SalesFunnel } from "@/components/dashboard/SalesFunnel";
import { StatTiles } from "@/components/dashboard/StatTiles";
import { DealForm } from "@/components/DealForm";
import { LoadState } from "@/components/LoadState";
import { Page } from "@/components/Page";

/** What needs doing today, and how sales are going, on one screen. Below 720px high, the page scrolls instead. */
export function DashboardPage() {
  const query = useDashboard();
  const [adding, setAdding] = useState<"deal" | "contact" | null>(null);
  return (
    <Page title="Dashboard" className="flex h-screen min-h-[720px] flex-col gap-3.5">
      <LoadState query={query}>
        {(dashboard) => (
          <>
            <OpeningLine
              dashboard={dashboard}
              onAddDeal={() => setAdding("deal")}
              onAddContact={() => setAdding("contact")}
            />
            <StatTiles figures={dashboard.figures} />
            <div className="grid min-h-0 flex-1 grid-cols-[300px_minmax(0,1fr)_minmax(0,1fr)_212px] grid-rows-[repeat(2,minmax(0,1fr))] gap-3.5 min-[1401px]:grid-cols-[348px_minmax(0,1fr)_minmax(0,1fr)_252px]">
              <NeedsAttention attention={dashboard.attention} />
              <RevenueChart months={dashboard.months} />
              <SalesFunnel funnel={dashboard.funnel} />
              <RecentActivity entries={dashboard.recent} />
              <DealsWonChart months={dashboard.months} />
              <OpenPipelineChart stages={dashboard.open_by_stage} />
            </div>
          </>
        )}
      </LoadState>
      {adding === "deal" && <DealForm onClose={() => setAdding(null)} />}
      {adding === "contact" && <ContactForm onClose={() => setAdding(null)} />}
    </Page>
  );
}
