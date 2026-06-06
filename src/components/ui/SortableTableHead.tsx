import { TableHead } from "@/components/ui/table";
import { ReactNode } from "react";

interface SortableTableHeadProps {
  children: ReactNode;
  sortKey: string;
  onSort: (key: string) => void;
  getSortIcon: (key: string) => ReactNode;
  className?: string;
}

export function SortableTableHead({ 
  children, 
  sortKey, 
  onSort, 
  getSortIcon,
  className = ""
}: SortableTableHeadProps) {
  return (
    <TableHead 
      className={`cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 select-none ${className}`}
      onClick={() => onSort(sortKey)}
    >
      <div className="flex items-center">
        {children} {getSortIcon(sortKey)}
      </div>
    </TableHead>
  );
}
