import React from "react";
import { usePathname } from "next/navigation";
import HomePage from "./app/page";
import PackagesPage from "./app/packages/page";
import QuickPayPage from "./app/quick-pay/page";
import NewConnectionPage from "./app/new-connection/page";
import CoveragePage from "./app/coverage/page";
import SupportPage from "./app/support/page";
import PortalPage from "./app/portal/page";
import PrivacyPolicyPage from "./app/privacy-policy/page";
import AdminDashboardPage from "./app/admin/page";
import AdminCustomersPage from "./app/admin/customers/page";
import AdminPackagesPage from "./app/admin/packages/page";
import AdminBillingPage from "./app/admin/billing/page";
import AdminSupportPage from "./app/admin/support/page";
import AdminSettingsPage from "./app/admin/settings/page";

export default function App() {
  const pathname = usePathname().replace(/\/+$/, "") || "/";

  switch (pathname) {
    case "/":
      return <HomePage />;
    case "/packages":
      return <PackagesPage />;
    case "/quick-pay":
      return <QuickPayPage />;
    case "/new-connection":
      return <NewConnectionPage />;
    case "/coverage":
      return <CoveragePage />;
    case "/support":
      return <SupportPage />;
    case "/portal":
      return <PortalPage />;
    case "/privacy-policy":
      return <PrivacyPolicyPage />;
    case "/admin":
      return <AdminDashboardPage />;
    case "/admin/customers":
      return <AdminCustomersPage />;
    case "/admin/packages":
      return <AdminPackagesPage />;
    case "/admin/billing":
      return <AdminBillingPage />;
    case "/admin/support":
      return <AdminSupportPage />;
    case "/admin/settings":
      return <AdminSettingsPage />;
    default:
      return <HomePage />;
  }
}
