"use client";

import LoadingOverlay from "@/components/LoadingOverlay";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Pagination from "@/components/ui/pagination";
import { API_BASE_URL } from "@/config/api";
import { useState, useEffect } from "react";

interface Transaction {
  id: number;
  userId: number;
  amount: number;
  type: "CREDIT" | "REDEMPTION_DEBIT" | "REDEMPTION_LOCK" | "REDEMPTION_REFUND" | "SPLIT_UPI_PAYMENT" | "EXPIRE";
  reference: string;
  createdAt: string;
}

interface PaginatedResponse {
  content: Transaction[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
}

export default function UsersDashboard() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const itemsPerPage = 10;

  useEffect(() => {
    fetchTransactions();
  }, [currentPage]);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("accessToken");

      const response = await fetch(
        `${API_BASE_URL}/api/v1/user-wallets/transactions?page=${currentPage - 1}&size=${itemsPerPage}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      if (!response.ok) {
        throw new Error("Failed to fetch transactions");
      }

      const data: PaginatedResponse = await response.json();
      setTransactions(data.content);
      setTotalPages(data.totalPages);
      setTotalElements(data.totalElements);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatAmount = (amount: number, type: string) => {
    const formattedAmount = amount.toFixed(2);
    if (type === "CREDIT" || type === "REDEMPTION_REFUND") {
      return `+${formattedAmount}`;
    }
    return `-${formattedAmount}`;
  };

  const getTransactionTypeColor = (type: string) => {
    if (type === "CREDIT" || type === "REDEMPTION_REFUND") {
      return "text-green-600";
    }
    return "text-red-600";
  };

  const getTransactionTypeLabel = (type: string) => {
    switch (type) {
      case "CREDIT":
        return "Credit";
      case "REDEMPTION_DEBIT":
        return "Redemption Debit";
      case "REDEMPTION_LOCK":
        return "Lock";
      case "REDEMPTION_REFUND":
        return "Refund";
      case "SPLIT_UPI_PAYMENT":
        return "UPI Payment";
      case "EXPIRE":
        return "Expired";
      default:
        return type;
    }
  };

  const getTransactionTypeBadge = (type: string) => {
    let bgColor = "";
    let textColor = "";

    switch (type) {
      case "CREDIT":
        bgColor = "bg-green-100";
        textColor = "text-green-800";
        break;
      case "REDEMPTION_REFUND":
        bgColor = "bg-blue-100";
        textColor = "text-blue-800";
        break;
      case "REDEMPTION_DEBIT":
        bgColor = "bg-red-100";
        textColor = "text-red-800";
        break;
      case "REDEMPTION_LOCK":
        bgColor = "bg-yellow-100";
        textColor = "text-yellow-800";
        break;
      case "SPLIT_UPI_PAYMENT":
        bgColor = "bg-blue-100";
        textColor = "text-blue-800";
        break;
      case "EXPIRE":
        bgColor = "bg-gray-100";
        textColor = "text-gray-800";
        break;
      default:
        bgColor = "bg-gray-100";
        textColor = "text-gray-800";
    }

    return `${bgColor} ${textColor}`;
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  if (loading) {
    return <LoadingOverlay />;
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center text-red-500">
          <h2 className="mb-2 text-2xl font-bold">Error</h2>
          <p>{error}</p>
          <button
            onClick={fetchTransactions}
            className="mt-4 rounded bg-blue-500 px-4 py-2 text-white hover:bg-blue-600"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto min-h-screen bg-white px-4 py-8 dark:bg-gray-900">
      <div className="mb-8">
        <h1 className="mb-2 text-3xl font-bold text-gray-900 dark:text-white">
          Transactions
        </h1>
        <p className="text-gray-600 dark:text-gray-300">
          Wallet Transaction History
        </p>
      </div>

      <div className="rounded-lg border border-stroke bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="border-b border-gray-200 bg-gray-50 px-6 py-4 dark:border-gray-600 dark:bg-gray-700">
          <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">
            Recent Transactions
          </h2>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Total: {totalElements} transactions
          </p>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Transaction ID</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Reference</TableHead>
              <TableHead>Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.map((transaction) => (
              <TableRow key={transaction.id}>
                <TableCell className="font-medium">#{transaction.id}</TableCell>
                <TableCell>
                  <span
                    className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${getTransactionTypeBadge(transaction.type)}`}
                  >
                    {getTransactionTypeLabel(transaction.type)}
                  </span>
                </TableCell>
                <TableCell
                  className={`font-medium ${getTransactionTypeColor(transaction.type)}`}
                >
                  {formatAmount(transaction.amount, transaction.type)}
                </TableCell>
                <TableCell className="text-sm text-gray-600 dark:text-gray-400">
                  {transaction.reference}
                </TableCell>
                <TableCell>{formatDate(transaction.createdAt)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {transactions.length === 0 && (
          <div className="py-12 text-center">
            <p className="text-lg text-gray-500 dark:text-gray-400">
              No transactions found
            </p>
          </div>
        )}

        {transactions.length > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalElements}
            itemsPerPage={itemsPerPage}
            onPageChange={handlePageChange}
            showInfo={true}
          />
        )}
      </div>
    </div>
  );
}
