"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SiteHeader } from "@/components/layout/site-header";
import { tools } from "@/lib/routes";

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="ws">
      <SiteHeader />
      <div className="ws-body">
        <nav className="ws-nav" aria-label="Tools">
          {tools.map((tool) => (
            <Link key={tool.href} href={tool.href} aria-current={pathname === tool.href || pathname === `${tool.href}/` ? "page" : undefined}>
              {tool.label}
            </Link>
          ))}
          <Link href="/">Home</Link>
        </nav>
        <div className="ws-main">{children}</div>
      </div>
    </div>
  );
}
