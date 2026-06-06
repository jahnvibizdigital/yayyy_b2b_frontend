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

interface OrderItem {
  voucherId: number;
  voucherName: string;
  voucherType: string;
  denomination: number;
  quantity: number;
  unitPrice: number;
  linePrice: number;
  pointsUsed: number;
}

interface Order {
  orderId: number;
  status: string;
  paymentMode: string;
  walletUsed: number;
  upiAmount: number;
  totalValue: number;
  pointsUsed: number;
  conversionRateUsed: number;
  items: OrderItem[];
  createdAt: string;
}

interface OrdersResponse {
  content: Order[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
}

export default function Page() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const itemsPerPage = 10;

  useEffect(() => {
    fetchOrders();
  }, [currentPage]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("accessToken");

      const pageNumber = currentPage - 1;

      const response = await fetch(
        `${API_BASE_URL}/api/v1/orders/user?page=${pageNumber}&size=${itemsPerPage}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch orders");
      }

      const data: OrdersResponse = await response.json();
      setOrders(data.content || []);
      setTotalPages(data.totalPages || 0);
      setTotalElements(data.totalElements || 0);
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

  const formatAmount = (amount: number) => {
    return `₹${amount.toFixed(2)}`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PENDING_PAYMENT":
        return "bg-yellow-100 text-yellow-800";
      case "PENDING_APPROVAL":
        return "bg-blue-100 text-blue-800";
      case "REJECTED":
        return "bg-red-100 text-red-800";
      case "COMPLETED":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const formatStatus = (status: string) => {
    return status
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (l) => l.toUpperCase());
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
            onClick={fetchOrders}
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
          Order History
        </h1>
        <p className="text-gray-600 dark:text-gray-300">
          Your order history and status
        </p>
      </div>

      <div className="rounded-lg border border-stroke bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="border-b border-gray-200 bg-gray-50 px-6 py-4 dark:border-gray-600 dark:bg-gray-700">
          <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">
            Recent Orders
          </h2>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Total: {totalElements} orders
          </p>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order ID</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Items</TableHead>
              <TableHead>Payment Mode</TableHead>
              <TableHead>Total Value</TableHead>
              <TableHead>Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order) => (
              <TableRow key={order.orderId}>
                <TableCell className="font-medium">#{order.orderId}</TableCell>
                <TableCell>
                  <span
                    className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${getStatusColor(order.status)}`}
                  >
                    {formatStatus(order.status)}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="max-w-xs">
                    {order.items.map((item, index) => (
                      <div key={index} className="text-sm">
                        {item.voucherName} - ₹{item.denomination} (x
                        {item.quantity})
                      </div>
                    ))}
                  </div>
                </TableCell>
                <TableCell>
                  <span className="capitalize">
                    {order.paymentMode.toLowerCase()}
                  </span>
                </TableCell>
                <TableCell className="font-medium">
                  {formatAmount(order.totalValue)}
                </TableCell>
                <TableCell>{formatDate(order.createdAt)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {orders.length === 0 && (
          <div className="py-12 text-center">
            <p className="text-lg text-gray-500 dark:text-gray-400">
              No orders found
            </p>
          </div>
        )}

        {totalElements > 0 && (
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
