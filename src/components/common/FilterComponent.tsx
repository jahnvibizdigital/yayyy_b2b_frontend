"use client";
import React from 'react';

interface FilterComponentProps {
  typeFilter: string;
  onTypeFilterChange: (type: string) => void;
  searchTerm: string;
  onSearchChange: (term: string) => void;
}

export default function FilterComponent({ 
  typeFilter, 
  onTypeFilterChange, 
  searchTerm, 
  onSearchChange 
}: FilterComponentProps) {
  return (
    <div className="mb-6 space-y-4">
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <input
            type="text"
            placeholder="Search..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <div>
          <select
            value={typeFilter}
            onChange={(e) => onTypeFilterChange(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">All Types</option>
            <option value="INDIVIDUAL">Individual</option>
            <option value="TEAM">Team</option>
          </select>
        </div>
      </div>
    </div>
  );
}
