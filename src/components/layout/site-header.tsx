"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/layout/store-provider";
import { tools } from "@/lib/routes";

export function SiteHeader({ home = false }: { home?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="site-header">
      <Link className="wordmark" href="/">PayScope.</Link>
      <nav className="nav-links" aria-label="Primary">
        <details className="explore desktop-only">
          <summary>Explore</summary>
          <div className="explore-menu">
            {tools.map((tool) => (
              <Link key={tool.href} href={tool.href}>
                {tool.label}
                <small>{tool.note}</small>
              </Link>
            ))}
          </div>
        </details>
        <Link className="nav-link desktop-only" href="/compare">Compare</Link>
        <Link className="nav-link desktop-only" href="/learn">Learn</Link>
        <span className="desktop-only"><ThemeToggle /></span>
        {home ? <Button href="/salary">Open explorer</Button> : null}
        <button className="btn btn-secondary menu-button" type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
          {open ? "Close" : "Menu"}
        </button>
      </nav>
      {open ? (
        <div className="mobile-sheet">
          {tools.map((tool) => (
            <Link key={tool.href} href={tool.href} onClick={() => setOpen(false)}>{tool.label}</Link>
          ))}
          <ThemeToggle />
        </div>
      ) : null}
    </header>
  );
}
