"use client";

import React, { useEffect, useState } from "react";
import { SearchIcon } from "@/assets/icons";
import Image from "next/image";
import Link from "next/link";
import { useSidebarContext } from "../sidebar/sidebar-context";
import { MenuIcon } from "./icons";
import { WalletBalance } from "./notification";
import { ThemeToggleSwitch } from "./theme-toggle";
import { UserInfo } from "./user-info";
import UserSwitchDropdown from "./user-switch-dropdown";
import { fetchClientLogo } from "@/lib/api";
import paramotorsLogo from "@/assets/logos/paramotors-logo.png";

export function Header() {
  const { toggleSidebar, isMobile } = useSidebarContext();
  const [isUser, setIsUser] = useState(false);
  const [clientLogoUrl, setClientLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    // Get active role from localStorage
    const activeRole = localStorage.getItem("activeRole");
    // Sanitize the role value - remove quotes and trim whitespace
    const sanitizedRole = activeRole?.replace(/^"|"$/g, "").trim();

    setIsUser(sanitizedRole === "USER");

    // Fetch client logo
    fetchClientLogo()
      .then((logoUrl) => {
        setClientLogoUrl(logoUrl);
      })
      .catch(() => {
        setClientLogoUrl(null); // fallback if needed
      });
  }, []);

  return (
    <header className="top-0 z-40 flex h-16 w-full bg-gradient-to-r from-white via-gray-50 to-white shadow-lg backdrop-blur-sm transition-all duration-300 dark:from-gray-dark dark:via-[#1a1d29] dark:to-gray-dark">
      <div className="flex flex-grow items-center justify-between px-4 md:px-6 2xl:px-11">
        <div className="flex items-center gap-3">
          {/* Paramotor Logo with Animation */}
          <div className="group relative mr-2 flex items-center">
            <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-400 to-purple-500 opacity-0 blur-lg transition-opacity duration-300 group-hover:opacity-30"></div>
            <div className="relative rounded-xl bg-white/80 p-2 shadow-md backdrop-blur-sm transition-all duration-300 hover:scale-105 hover:shadow-xl dark:bg-gray-800/80">
              <Image
                src={paramotorsLogo}
                alt="Paramotor Logo"
                width={50}
                height={50}
                className="animate-fade-in"
                style={{ objectFit: "contain" }}
              />
            </div>
          </div>
          {/* Sidebar toggle button */}
          <button
            onClick={toggleSidebar}
            className="group relative overflow-hidden rounded-lg border border-gray-200 bg-white px-2 py-1.5 shadow-sm transition-all duration-300 hover:border-blue-400 hover:shadow-md dark:border-stroke-dark dark:bg-[#020D1A] hover:dark:border-blue-500 hover:dark:bg-[#FFFFFF1A] lg:hidden"
          >
            <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-blue-400/20 to-purple-500/20 transition-transform duration-300 group-hover:translate-x-0"></div>
            <MenuIcon />
            <span className="sr-only">Toggle Sidebar</span>
          </button>
        </div>

        {isMobile && (
          <Link
            href={"/"}
            className="ml-2 transition-transform duration-300 hover:scale-110 max-[430px]:hidden min-[375px]:ml-4"
          >
            <div className="rounded-lg bg-gradient-to-br from-blue-400 to-purple-500 p-1.5 shadow-lg">
              <Image
                src={"/images/logo/logo-icon.svg"}
                width={28}
                height={28}
                alt=""
                role="presentation"
                className="brightness-0 invert"
              />
            </div>
          </Link>
        )}

        <div className="flex flex-1 items-center justify-end gap-2 min-[375px]:gap-4">
          {/* <ThemeToggleSwitch /> */}

          <div className="transform transition-all duration-300 hover:scale-105">
            <UserSwitchDropdown />
          </div>

          {isUser && (
            <div className="transform transition-all duration-300 hover:scale-105">
              <WalletBalance />
            </div>
          )}

          <div className="shrink-0 transform transition-all duration-300 hover:scale-105">
            <UserInfo />
          </div>
        </div>
      </div>
    </header>
  );
}
