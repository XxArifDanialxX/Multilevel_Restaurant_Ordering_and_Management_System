"use client";

import { cn } from "@/lib/utils";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?:
    | "primary"
    | "secondary"
    | "ghost"
    | "danger"
    | "success"
    | "subtle";
  size?: "sm" | "md" | "lg";
  fullWidth?: boolean;
};

/**
 * Variant class strings — also exported so `<Link>` can reuse the
 * exact button styling (as a className).
 */
export const buttonVariants: Record<
  NonNullable<ButtonProps["variant"]>,
  string
> = {
  primary:
    "bg-primary text-on-primary hover:bg-primary-strong active:bg-primary-strong disabled:bg-border disabled:text-text-muted",
  secondary:
    "bg-surface text-text border border-border hover:bg-muted active:bg-muted disabled:text-text-muted",
  ghost:
    "bg-transparent text-text hover:bg-muted active:bg-muted",
  subtle:
    "bg-muted text-text hover:bg-surface hover:border-border border border-transparent",
  danger:
    "bg-danger-solid text-on-danger-solid hover:brightness-110 active:brightness-110 disabled:opacity-50",
  success:
    "bg-success-solid text-on-success-solid hover:brightness-110 active:brightness-110 disabled:opacity-50",
};

export const buttonSizes: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "min-h-[44px] px-4 py-2 text-sm",
  md: "min-h-[44px] px-5 py-3 text-sm md:text-base",
  lg: "min-h-[48px] px-6 py-3.5 text-base md:text-lg font-semibold",
};

export const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-[background-color,color,filter] duration-150 focus-visible-ring disabled:cursor-not-allowed";

export function Button({
  variant = "primary",
  size = "md",
  fullWidth,
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        buttonBase,
        buttonVariants[variant],
        buttonSizes[size],
        fullWidth && "w-full",
        className,
      )}
      {...props}
    />
  );
}
