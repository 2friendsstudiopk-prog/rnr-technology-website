import { redirect } from "next/navigation";

import { PortalShell } from "@/components/portal/PortalShell";
import { requireUser } from "@/lib/auth";
import { getVendorByUserId } from "@/lib/data/marketplace";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Seller dashboard",
  robots: { index: false, follow: false },
};

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/portal");
  if (user.role === "admin") redirect("/admin");

  const vendor = await getVendorByUserId(user.id);

  return (
    <PortalShell user={user} vendor={vendor}>
      {children}
    </PortalShell>
  );
}
