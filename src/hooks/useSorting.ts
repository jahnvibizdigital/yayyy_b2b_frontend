import { useState, useMemo } from 'react';
import React from 'react';

export type SortDirection = 'asc' | 'desc';

export interface UseSortingOptions<T> {
  data: T[];
  defaultSortKey?: keyof T;
  defaultSortDirection?: SortDirection;
}

export function useSorting<T>({ 
  data, 
  defaultSortKey, 
  defaultSortDirection = 'desc' 
}: UseSortingOptions<T>) {
  const [sortKey, setSortKey] = useState<keyof T | null>(defaultSortKey || null);
  const [sortDirection, setSortDirection] = useState<SortDirection>(defaultSortDirection);

  const handleSort = (key: keyof T) => {
    if (sortKey === key) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDirection('asc');
    }
  };

  const sortedData = useMemo(() => {
    if (!Array.isArray(data) || data.length === 0) return [];
    if (!sortKey) return data;

    return [...data].sort((a, b) => {
      let aValue: any = a[sortKey];
      let bValue: any = b[sortKey];

      // Handle different data types
      if (typeof aValue === 'string' && !isNaN(Date.parse(aValue))) {
        // Date string
        aValue = new Date(aValue).getTime();
        bValue = new Date(bValue).getTime();
      } else if (typeof aValue === 'number') {
        // Number
        aValue = Number(aValue);
        bValue = Number(bValue);
      } else {
        // String
        aValue = String(aValue).toLowerCase();
        bValue = String(bValue).toLowerCase();
      }

      if (aValue < bValue) {
        return sortDirection === 'asc' ? -1 : 1;
      }
      if (aValue > bValue) {
        return sortDirection === 'asc' ? 1 : -1;
      }
      return 0;
    });
  }, [data, sortKey, sortDirection]);

  const getSortIcon = (key: keyof T) => {
    if (sortKey !== key) {
      return React.createElement('span', { className: "text-gray-400 ml-1" }, '↕');
    }
    return sortDirection === 'asc' ? 
      React.createElement('span', { className: "text-blue-600 ml-1" }, '↑') : 
      React.createElement('span', { className: "text-blue-600 ml-1" }, '↓');
  };

  return {
    sortedData,
    sortKey,
    sortDirection,
    handleSort,
    getSortIcon,
  };
}
