import React from "react";

export default function TenantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div>{children}</div>;
}
