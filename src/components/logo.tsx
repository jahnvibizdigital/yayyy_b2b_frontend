import logo from "@/assets/logos/main.png";
import Image from "next/image";
import React, { useEffect, useState } from "react";
import { fetchClientLogo } from "@/lib/api";

export function Logo() {
  const [brandLogoUrl, setBrandLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    fetchClientLogo()
      .then((logoUrl) => setBrandLogoUrl(logoUrl))
      .catch(() => setBrandLogoUrl(null));
  }, []);

  return (
    <div className="flex items-center justify-center gap-6">
      {/* Main Logo */}
      <div className="group relative flex h-14 w-32 items-center justify-center transition-transform hover:scale-105">
        <Image
          src={logo}
          fill
          alt="RewardOn logo"
          role="presentation"
          quality={100}
          style={{ objectFit: "contain" }}
          className="drop-shadow-xl dark:hidden"
          priority
        />
      </div>

      {/* Decorative Divider */}
     

      {/* Brand Logo (was paramotor, now brand) */}
      {brandLogoUrl && (
        <>
          <div className="flex flex-col items-center gap-1">
            <div className="h-8 w-px bg-gradient-to-b from-transparent via-gray-300 to-transparent dark:via-gray-600" />
            <div className="h-1 w-1 rounded-full bg-gray-400 dark:bg-gray-500" />
            <div className="h-8 w-px bg-gradient-to-b from-transparent via-gray-300 to-transparent dark:via-gray-600" />
          </div>
        <div className="group relative transition-transform hover:scale-105">
          <Image
            src={brandLogoUrl}
            alt="Brand Logo"
            role="presentation"
            quality={100}
            width={140}
            height={56}
            style={{ objectFit: "contain" }}
            className="drop-shadow-xl"
            priority
          />
        </div>
                  </>

      )}
    </div>
  );
}
