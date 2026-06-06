'use client';

import { ProgramDetails } from '@/lib/programsApi';

interface BudgetUsageTabProps {
  program: ProgramDetails;
}

export default function BudgetUsageTab({ program }: BudgetUsageTabProps) {
  const totalBudget = program.budget?.programBudget || 0;
  const usedBudget = 0; // TBD: from API
  const remainingBudget = totalBudget - usedBudget;
  const budgetUsage = totalBudget > 0 ? Math.round((usedBudget / totalBudget) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Budget Usage Details */}
      <div className="bg-white rounded-xl border border-gray-200 p-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-8">Budget Usage Details</h2>
        
        {/* Top Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          
          <div className="text-center">
            <p className="text-sm text-gray-600 mb-2">Program Budget</p>
            <p className="text-4xl font-bold text-gray-900">
              {totalBudget > 0 ? totalBudget.toLocaleString('en-IN') : 'TBD'}
            </p>
            <p className="text-sm text-gray-500 mt-1">points</p>
          </div>
          
          <div className="text-center bg-teal-50 rounded-xl p-4">
            <p className="text-sm text-gray-600 mb-2">Remaining</p>
            <p className="text-4xl font-bold text-teal-600">
              {totalBudget > 0 ? remainingBudget.toLocaleString('en-IN') : 'TBD'}
            </p>
            <p className="text-sm text-gray-500 mt-1">points</p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between text-sm text-gray-600 mb-3">
            <span className="font-medium">{budgetUsage}%</span>
            <span>100%</span>
          </div>
          <div className="relative w-full h-8 bg-gray-100 rounded-full overflow-hidden">
            <div 
              className="h-full bg-teal-500 rounded-full transition-all flex items-center justify-end pr-4"
              style={{ width: `${Math.max(budgetUsage, 10)}%` }}
            >
              {budgetUsage > 5 && (
                <span className="text-white text-xs font-semibold">{budgetUsage}%</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
