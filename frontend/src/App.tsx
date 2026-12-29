import { createBrowserRouter } from "react-router";
import { AppShell } from "@/components/AppShell";
import { ContactPage } from "@/pages/ContactPage";
import { ContactsPage } from "@/pages/ContactsPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { DealPage } from "@/pages/DealPage";
import { DealsPage } from "@/pages/DealsPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { OrganizationPage } from "@/pages/OrganizationPage";
import { OrganizationsPage } from "@/pages/OrganizationsPage";
import { PipelinePage } from "@/pages/PipelinePage";

/** The addresses in the spec's Pages table. */
export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { path: "/", element: <DashboardPage /> },
      { path: "/organizations", element: <OrganizationsPage /> },
      { path: "/organizations/:id", element: <OrganizationPage /> },
      { path: "/contacts", element: <ContactsPage /> },
      { path: "/contacts/:id", element: <ContactPage /> },
      { path: "/deals", element: <DealsPage /> },
      { path: "/deals/:id", element: <DealPage /> },
      { path: "/pipeline", element: <PipelinePage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
