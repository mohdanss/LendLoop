import { cn } from "@/lib/utils";
import type { ButtonHTMLAttributes } from "react";

type Variant =
  | "primary"
  | "secondary"
  | "tertiary"
  | "ghost"
  | "danger"
  | "danger-ghost"
  | "onbrand"
  | "outline-onbrand";
type Size = "sm" | "md" | "lg";

const styles: Record<Variant, string> = {
  primary: "btn-primary",
  secondary: "btn-secondary",
  tertiary: "btn-tertiary",
  ghost: "btn-ghost",
  danger: "btn-danger",
  "danger-ghost": "btn-danger-ghost",
  onbrand: "btn-onbrand",
  "outline-onbrand": "btn-outline-onbrand",
};

const sizes: Record<Size, string> = {
  sm: "btn-sm",
  md: "",
  lg: "btn-lg",
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  loading = false,
  children,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}) {
  return (
    <button
      className={cn("btn", styles[variant], sizes[size], className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <span className="spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

/** Link styled as a button. Avoids invalid <a><button/></a> nesting. */
export function buttonClass(variant: Variant = "primary", size: Size = "md", extra?: string) {
  return cn("btn", styles[variant], sizes[size], extra);
}
