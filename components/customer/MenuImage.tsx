"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { IconFlame } from "@/components/ui/icons";

/**
 * Menu food photo with branded fallback: missing/broken images render a
 * chili-gradient placeholder instead of a broken frame.
 */
export function MenuImage({
  src,
  alt,
  sizes,
  className,
  priority = false,
}: {
  src?: string | null;
  alt: string;
  sizes?: string;
  className?: string;
  priority?: boolean;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = src && failedSrc !== src;

  return (
    <span
      className={cn(
        "relative block overflow-hidden bg-[linear-gradient(135deg,#5a1811_0%,#8a2218_55%,#c6412e_100%)]",
        className,
      )}
      aria-hidden={!showImage ? true : undefined}
    >
      {showImage ? (
        <Image
          src={src}
          alt={alt}
          fill
          priority={priority}
          sizes={sizes ?? "(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"}
          className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center text-white/80">
          <IconFlame size={36} />
        </span>
      )}
    </span>
  );
}
