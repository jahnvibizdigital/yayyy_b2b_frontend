"use client";

import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import { NAV_DATA } from "./data";
import { ArrowLeftIcon, ChevronUp } from "./icons";
import { MenuItem } from "./menu-item";
import { useSidebarContext } from "./sidebar-context";

export function Sidebar() {
  const pathname = usePathname();
  const { setIsOpen, isOpen, isMobile, toggleSidebar } = useSidebarContext();
  const [expandedItems, setExpandedItems] = useState<string[]>([]);
  const [isClientAdmin, setIsClientAdmin] = useState(false);
  const [isManager, setIsManager] = useState(false);
  const [isUser, setIsUser] = useState(false);

  useEffect(() => {
    // Get active role from localStorage
    const activeRole = localStorage.getItem("activeRole");
    // Sanitize the role value - remove quotes and trim whitespace
    const sanitizedRole = activeRole?.replace(/^"|"$/g, "").trim();

    setIsClientAdmin(sanitizedRole === "CLIENT_ADMIN");
    setIsManager(sanitizedRole === "MANAGER");
    setIsUser(sanitizedRole === "USER");
  }, []);

  // Filter navigation data based on user role
  const filteredNavData = useMemo(() => {
    const rolePermissions = {
      CLIENT_ADMIN: [
        "Add/Manage Users",
        "Deleted Users",
        "View Vouchers",
        "View Programs",
        "Create Programs",
        "Load Points",
        "Budget Allocation",
        "Milestones",
        "Departments",
        "Designations",
        "Profile",
        "Dasboard Home",
        "Badges",
        "Budget Approval",
        "Points Allocation To Users",
        "Load Points Report",
        "Budget Allocation Report",
        "Wallet Transaction Report",
        "Wallet Summary Report",
        "Voucher Redeemption Report",
        "Add/Manage Teams",
        "Announcements",
        "Polls",
        "Surveys",
        "Subscriptions",
        "Social Wall",
        "Send Appreciations"
      ],
      MANAGER: [
        "Points Approval",
        "Points Allocation To Users",
        "Profile",
        "Managers Dashboard",
        "Managers View",
        "Social Wall"
      ],
      USER: [
        "View Vouchers",
        "Appreciations",
        "Profile",
        "wishlist",
        "User Transactions",
        "Order History",
        "Cash Out",
        "Users Dashboard",
        "Social Wall",
        "Users View"
      ],
    };

    // Get current user's allowed permissions by combining all roles
    let allowedPermissions: string[] = [];

    if (isClientAdmin) {
      allowedPermissions = [
        ...allowedPermissions,
        ...rolePermissions.CLIENT_ADMIN,
      ];
    }
    if (isManager) {
      allowedPermissions = [...allowedPermissions, ...rolePermissions.MANAGER];
    }
    if (isUser) {
      allowedPermissions = [...allowedPermissions, ...rolePermissions.USER];
    }

    // Remove duplicates
    allowedPermissions = [...new Set(allowedPermissions)];

    return NAV_DATA.map((section) => ({
      ...section,
      items: section.items
        .map((item) => {
          // For items with sub-items, filter the sub-items
          if (item.items && item.items.length > 0) {
            return {
              ...item,
              items: item.items.filter((subItem) =>
                allowedPermissions.includes(subItem.title),
              ),
            };
          }
          // For direct items, return as is (will be filtered at parent level)
          return item;
        })
        .filter((item) => {
          // For items with sub-items, keep if they have at least one allowed sub-item
          if (item.items && item.items.length > 0) {
            return item.items.length > 0;
          }
          // For direct items, check if they're in allowed permissions
          return allowedPermissions.includes(item.title);
        }),
    })).filter(
      (section) =>
        // Keep sections that have at least one item
        section.items.length > 0,
    );
  }, [isClientAdmin, isManager, isUser]);

  const toggleExpanded = (title: string) => {
    setExpandedItems((prev) => (prev.includes(title) ? [] : [title]));
  };

  useEffect(() => {
    // Keep collapsible open, when it's subpage is active
    filteredNavData.some((section) => {
      return section.items.some((item) => {
        return item.items.some((subItem) => {
          if (subItem.url === pathname) {
            if (!expandedItems.includes(item.title)) {
              toggleExpanded(item.title);
            }

            // Break the loop
            return true;
          }
        });
      });
    });
  }, [pathname, filteredNavData]);

  return (
    <>
      {/* Mobile Overlay */}
      {isMobile && isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 transition-opacity duration-300"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          "max-w-[290px] overflow-hidden border-r border-gray-200 bg-white transition-[width] duration-200 ease-linear dark:border-gray-800 dark:bg-gray-dark",
          isMobile ? "fixed bottom-0 top-0 z-50" : "sticky top-0 h-screen",
          isOpen ? "w-full" : "w-0",
        )}
        aria-label="Main navigation"
        aria-hidden={!isOpen}
        inert={!isOpen}
      >
        <div className="flex h-full flex-col py-10 pl-[25px] pr-[7px]">
          <div className="relative pr-4.5">
            <Link
              href={"/"}
              onClick={() => isMobile && toggleSidebar()}
              className="px-0 py-2.5 min-[850px]:py-0"
            >
              <Logo />
            </Link>

            {isMobile && (
              <button
                onClick={toggleSidebar}
                className="absolute left-3/4 right-4.5 top-1/2 -translate-y-1/2 text-right"
              >
                <span className="sr-only">Close Menu</span>

                <ArrowLeftIcon className="ml-auto size-7" />
              </button>
            )}
          </div>

          {/* Navigation */}
          <div className="custom-scrollbar mt-6 flex-1 overflow-y-auto pr-3 min-[850px]:mt-10">
            {filteredNavData.map((section) => (
              <div key={section.label} className="mb-6">
                <h2 className="mb-5 text-sm font-medium text-dark-4 dark:text-dark-6">
                  {section.label}
                </h2>

                <nav role="navigation" aria-label={section.label}>
                  <ul className="space-y-2">
                    {section.items.map((item) => (
                      <li key={item.title}>
                        {item.items.length ? (
                          <div>
                            <MenuItem
                              isActive={item.items.some(
                                ({ url }) => url === pathname,
                              )}
                              onClick={() => toggleExpanded(item.title)}
                            >
                              <item.icon
                                className="size-6 shrink-0"
                                aria-hidden="true"
                              />

                              <span>{item.title}</span>

                              <ChevronUp
                                className={cn(
                                  "ml-auto rotate-180 transition-transform duration-200",
                                  expandedItems.includes(item.title) &&
                                    "rotate-0",
                                )}
                                aria-hidden="true"
                              />
                            </MenuItem>

                            {expandedItems.includes(item.title) && (
                              <ul
                                className="ml-9 mr-0 space-y-1.5 pb-[15px] pr-0 pt-2"
                                role="menu"
                              >
                                {item.items.map((subItem) => (
                                  <li key={subItem.title} role="none">
                                    <MenuItem
                                      as="link"
                                      href={subItem.url}
                                      isActive={pathname === subItem.url}
                                    >
                                      <span>{subItem.title}</span>
                                    </MenuItem>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        ) : (
                          (() => {
                            const href =
                              "url" in item
                                ? item.url + ""
                                : "/" +
                                  item.title.toLowerCase().split(" ").join("-");

                            return (
                              <MenuItem
                                className="flex items-center gap-3 py-3"
                                as="link"
                                href={href}
                                isActive={pathname === href}
                              >
                                <item.icon
                                  className="size-6 shrink-0"
                                  aria-hidden="true"
                                />

                                <span>{item.title}</span>
                              </MenuItem>
                            );
                          })()
                        )}
                      </li>
                    ))}
                  </ul>
                </nav>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </>
  );
}
