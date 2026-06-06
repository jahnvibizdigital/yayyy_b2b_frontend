"use client";

import { useState, useEffect } from "react";

interface Column {
  key: string;
  label: string;
}

interface ColumnFilterProps {
  columns: Column[];
  columnVisibility: Record<string, boolean>;
  onToggleColumn: (columnKey: string) => void;
  buttonClassName?: string;
  dropdownClassName?: string;
  allowEmptySelection?: boolean; // Whether to allow all columns to be hidden
}

export default function ColumnFilter({
  columns,
  columnVisibility,
  onToggleColumn,
  buttonClassName = "flex items-center gap-2 rounded-lg bg-gray-600 px-4 py-2.5 font-medium text-white shadow-sm transition-all duration-200 hover:bg-gray-700 focus:ring-2 focus:ring-gray-600/20",
  dropdownClassName = "absolute top-full z-50 mt-1 w-56 rounded-lg border border-stroke bg-white shadow-lg dark:border-gray-600 dark:bg-gray-800",
  allowEmptySelection = false
}: ColumnFilterProps) {
  const [showDropdown, setShowDropdown] = useState(false);

  // Get count of visible columns
  const visibleColumnCount = Object.values(columnVisibility).filter(Boolean).length;

  // Hide dropdown when all columns are deselected (if not allowing empty selection)
  useEffect(() => {
    if (!allowEmptySelection && visibleColumnCount === 0) {
      setShowDropdown(false);
    }
  }, [visibleColumnCount, allowEmptySelection]);

  // Handle column toggle with validation
  const handleToggleColumn = (columnKey: string) => {
    const isCurrentlyVisible = columnVisibility[columnKey];
    
    // If trying to hide the last visible column and empty selection is not allowed
    if (!allowEmptySelection && isCurrentlyVisible && visibleColumnCount === 1) {
      return; // Prevent hiding the last column
    }
    
    onToggleColumn(columnKey);
  };

  return (
    <div className="relative flex flex-col gap-1">
      <label className="text-sm font-medium text-transparent">
        Columns
      </label>
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className={`${buttonClassName} whitespace-nowrap`}
        disabled={!allowEmptySelection && visibleColumnCount === 0}
      >
        <svg
          width="16"
          height="16"
          fill="none"
          viewBox="0 0 24 24"
        >
          <path
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 6h18M7 12h10m-7 6h4"
          />
        </svg>
        Columns ({visibleColumnCount})
        <svg
          width="12"
          height="12"
          fill="none"
          viewBox="0 0 24 24"
          className={`transition-transform duration-200 ${showDropdown ? 'rotate-180' : ''}`}
        >
          <path
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="m6 9 6 6 6-6"
          />
        </svg>
      </button>
      
      {/* Column Filter Dropdown */}
      {showDropdown && (
        <>
          <div className={dropdownClassName}>
            <div className="p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Show/Hide Columns
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {visibleColumnCount} of {columns.length} visible
                </span>
              </div>
              
              {!allowEmptySelection && visibleColumnCount === 1 && (
                <div className="mb-2 text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 p-2 rounded">
                  At least one column must remain visible
                </div>
              )}
              
              <div className="space-y-2">
                {columns.map((column) => {
                  const isVisible = columnVisibility[column.key];
                  const isLastVisible = !allowEmptySelection && isVisible && visibleColumnCount === 1;
                  
                  return (
                    <label
                      key={column.key}
                      className={`flex items-center gap-2 text-sm cursor-pointer ${
                        isLastVisible 
                          ? 'text-gray-400 dark:text-gray-500 cursor-not-allowed' 
                          : 'text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-100'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isVisible}
                        onChange={() => handleToggleColumn(column.key)}
                        disabled={isLastVisible}
                        className="rounded border-gray-300 text-primary focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                      />
                      {column.label}
                      {isLastVisible && (
                        <span className="text-xs text-amber-500">*required</span>
                      )}
                    </label>
                  );
                })}
              </div>
              
              {/* Quick actions */}
              <div className="mt-3 pt-2 border-t border-gray-200 dark:border-gray-600 flex gap-2">
                <button
                  onClick={() => {
                    columns.forEach(column => {
                      if (!columnVisibility[column.key]) {
                        onToggleColumn(column.key);
                      }
                    });
                  }}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300"
                >
                  Show All
                </button>
                {allowEmptySelection && (
                  <button
                    onClick={() => {
                      columns.forEach(column => {
                        if (columnVisibility[column.key]) {
                          onToggleColumn(column.key);
                        }
                      });
                    }}
                    className="text-xs text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300"
                  >
                    Hide All
                  </button>
                )}
              </div>
            </div>
          </div>
          
          {/* Close dropdown when clicking outside */}
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setShowDropdown(false)}
          />
        </>
      )}
    </div>
  );
}
