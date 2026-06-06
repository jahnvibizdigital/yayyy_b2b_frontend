"use client";

import {
  Dropdown,
  DropdownContent,
  DropdownTrigger,
} from "@/components/ui/dropdown";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";
import { BellIcon } from "./icons";
import { useAuth } from '@/contexts/AuthContext';
import { walletService } from '@/services/walletService';

interface WalletBalance {
  userId: number;
  balance: number;
  currency: string;
  lastUpdated: string;
}

export function WalletBalance() {
  const [balance, setBalance] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { userId, roles } = useAuth();
  
  const [isClientAdmin, setIsClientAdmin] = useState(false);
  const [isManager, setIsManager] = useState(false);
  
  useEffect(() => {
    // Get active role from localStorage
    const activeRole = localStorage.getItem("activeRole");
    // Sanitize the role value - remove quotes and trim whitespace
    const sanitizedRole = activeRole?.replace(/^"|"$/g, "").trim();

    setIsClientAdmin(sanitizedRole === "CLIENT_ADMIN");
    setIsManager(sanitizedRole === "MANAGER");
  }, []);

  // Don't show wallet for admin users
  if (isClientAdmin || isManager) {
    return null;
  }

  useEffect(() => {
    const fetchWalletBalance = async () => {    
      try {
        setLoading(true);
        setError(null);
        const walletData = await walletService.getWalletBalance();
        setBalance(walletData.balance);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch wallet balance');
        console.error('Error fetching wallet balance:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchWalletBalance();
  }, [userId]);

  if (loading) {
    return (
      <div className="flex items-center space-x-2 px-3 py-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
        <div className="animate-spin h-4 w-4 border-2 border-blue-500 dark:border-blue-400 border-t-transparent rounded-full"></div>
        <span className="text-sm text-gray-600 dark:text-gray-300">Loading...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center space-x-2 px-3 py-2 bg-red-50 dark:bg-red-900/20 rounded-lg">
        <svg className="h-4 w-4 text-red-500 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span className="text-sm text-red-600 dark:text-red-400">Wallet Error</span>
      </div>
    );
  }

  return (
    <div className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/30 dark:to-emerald-900/30 rounded-lg border border-green-200 dark:border-green-700 transition-all">
      <div className="flex items-center justify-center w-8 h-8 bg-green-100 dark:bg-green-800/50 rounded-full transition-colors">
        <svg className="h-4 w-4 text-green-600 dark:text-green-400" fill="currentColor" viewBox="0 0 24 24">
          <path d="M21 18v1c0 1.1-.9 2-2 2H5c-1.11 0-2-.9-2-2V5c0-1.1.89-2 2-2h14c1.1 0 2 .9 2 2v1h-9c-1.11 0-2 .9-2 2v8c0 1.1.89 2 2 2h9zm-9-2h10V8H12v8zm4-2.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/>
        </svg>
      </div>
      <div className="flex-1">
        <div className="text-xs text-gray-600 dark:text-gray-400 font-medium">Reward Points</div>
        <div className="text-sm font-bold text-green-700 dark:text-green-300">{balance.toLocaleString()}</div>
      </div>
    </div>
  );
}
