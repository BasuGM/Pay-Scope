import Link from "next/link";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "on-dark";

export function Button({
  href,
  variant = "primary",
  children,
  type = "button",
  onClick,
  disabled,
}: {
  href?: string;
  variant?: Variant;
  children: React.ReactNode;
  type?: "button" | "submit";
  onClick?: () => void;
  disabled?: boolean;
}) {
  const className = cn("btn", `btn-${variant}`);
  if (href) return <Link className={className} href={href}>{children}</Link>;
  return <button className={className} type={type} onClick={onClick} disabled={disabled}>{children}</button>;
}
