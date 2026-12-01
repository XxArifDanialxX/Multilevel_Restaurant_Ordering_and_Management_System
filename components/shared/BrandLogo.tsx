import Image from "next/image";
import { cn } from "@/lib/utils";

export function BrandLogo({
  className,
  decorative = false,
  priority = false,
}: {
  className?: string;
  decorative?: boolean;
  priority?: boolean;
}) {
  return (
    <span
      className={cn(
        "grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-[14px] border border-[#eadfca] bg-[#fff8ec] shadow-sm",
        className,
      )}
    >
      <Image
        src="/dayana-tomyam-bowl-logo.png"
        alt={decorative ? "" : "Logo Dayana Tomyam & Western"}
        width={256}
        height={171}
        priority={priority}
        className="h-full w-full scale-150 object-contain"
      />
    </span>
  );
}
