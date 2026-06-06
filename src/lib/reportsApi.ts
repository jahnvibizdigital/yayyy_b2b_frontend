import { API_BASE_URL } from "@/config/api";
import axios from "axios";

type ReportType = "load-money" | "budget" | "wallets" | "wallet-summary" | "orders" | "tenant-users" | "deleted-users" | "point-allocation-history" | "budget-allocation-history" | "transaction-history" | "budget-approval" | "client-logs";
type ExportFormat = "pdf" | "csv" | "excel";

const getFormatMap = (format: ExportFormat): string => {
  const formatMap = {
    pdf: 'pdf',
    csv: 'csv', 
    excel: 'excel'
  };
  return formatMap[format];
};

const getFileExtension = (format: ExportFormat): string => {
  const extensionMap = {
    pdf: 'pdf',
    csv: 'csv', 
    excel: 'xlsx'
  };
  return extensionMap[format];
};

const getReportName = (reportType: ReportType): string => {
  if (reportType === "load-money") return "load-money-report";
  if (reportType === "budget") return "budget-allocation-report";
  if (reportType === "wallets") return "wallet-report";
  if (reportType === "wallet-summary") return "wallet-summary-report";
  if (reportType === "orders") return "order-report";
  if (reportType === "tenant-users") return "tenant-users-report";
  if (reportType === "deleted-users") return "deleted-users-report";
  if (reportType === "point-allocation-history") return "point-allocation-history";
  if (reportType === "budget-allocation-history") return "budget-allocation-history";
  if (reportType === "transaction-history") return "transaction-history";
  if (reportType === "budget-approval") return "budget-approval-report";
  if (reportType === "client-logs") return "client-logs-report";
  return "wallet-report";
};

const getExportUrl = (reportType: ReportType, managerId?: string): string => {
    if (reportType === "budget-allocation-history" && managerId) {
      return `${API_BASE_URL}/api/v1/budget/history/${managerId}/export`;
    }
  if (reportType === "budget-approval") {
    return `${API_BASE_URL}/api/v1/budget/history/export`;
  }
  if (reportType === "client-logs") {
    return `${API_BASE_URL}/api/v1/users/client-logs/export`;
  }
  if (reportType === "wallet-summary") {
    return `${API_BASE_URL}/api/v1/wallets/summary/client-admin-report`;
  }
  if (reportType === "orders") {
    return `${API_BASE_URL}/api/v1/orders/client-admin-report`;
  }
  if (reportType === "tenant-users") {
    return `${API_BASE_URL}/api/v1/users/tenantUsers/export`;
  }
  if (reportType === "deleted-users") {
    return `${API_BASE_URL}/api/v1/users/deleted/export`;
  }
  if (reportType === "point-allocation-history" && managerId) {
    return `${API_BASE_URL}/api/v1/allocate-points/requests/${managerId}/export`;
  }
  if (reportType === "transaction-history" && managerId) {
    return `${API_BASE_URL}/api/v1/load-money/history/export/${managerId}`;
  }
  return `${API_BASE_URL}/api/v1/${reportType}/client-admin-report`;
};

export const exportBudgetAllocationHistoryReport = async (
  format: ExportFormat = "excel",
  startDate: string,
  endDate: string,
  columns: string[],
  managerId: string
): Promise<void> => {
  return exportReportGeneric("budget-allocation-history", format, startDate, endDate, columns, managerId);
};

export const exportPointAllocationHistoryReport = async (
  format: ExportFormat = "excel",
  startDate: string,
  endDate: string,
  columns: string[]
): Promise<void> => {
  // Get managerId (createdBy) from localStorage
  const managerId = localStorage.getItem("userId") || "";
  return exportReportGeneric("point-allocation-history", format, startDate, endDate, columns, managerId);
};

export const exportDeletedUsersReport = async (
  format: ExportFormat,
  startDate: string,
  endDate: string,
  columns: string[]
): Promise<void> => {
  return exportReportGeneric("deleted-users", format, startDate, endDate, columns);
};

export const exportTenantUsersReport = async (
  format: ExportFormat,
  startDate: string,
  endDate: string,
  columns: string[]
): Promise<void> => {
  return exportReportGeneric("tenant-users", format, startDate, endDate, columns);
};

export const exportBudgetApprovalReport = async (
  format: ExportFormat,
  startDate: string,
  endDate: string,
  columns: string[]
): Promise<void> => {
  return exportReportGeneric("budget-approval", format, startDate, endDate, columns);
};

export const exportClientLogsReport = async (
  format: ExportFormat,
  startDate: string,
  endDate: string,
  columns: string[]
): Promise<void> => {
  return exportReportGeneric("client-logs", format, startDate, endDate, columns);
};

const exportReportGeneric = async (
  reportType: ReportType,
  format: ExportFormat,
  startDate: string,
  endDate: string,
  columns: string[],
  managerId?: string
): Promise<void> => {
  const accessToken = localStorage.getItem("accessToken");
  
  if (!accessToken) {
    throw new Error("No access token found");
  }

  const params = new URLSearchParams({
    format: getFormatMap(format),
    startDate,
    endDate,
  });

  columns.forEach(column => {
    params.append('columns', column);
  });

  const url = `${getExportUrl(reportType, managerId)}?${params.toString()}`;

  try {
    const response = await axios.get(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      responseType: 'blob'
    });

    const contentDisposition = response.headers['content-disposition'];
    let filename = `${getReportName(reportType)}-${startDate}-to-${endDate}.${getFileExtension(format)}`;
    
    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
      if (filenameMatch) {
        filename = filenameMatch[1];
      }
    }

    const blob = response.data;
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(downloadUrl);
  } catch (error) {
    console.error(`Error exporting ${getReportName(reportType)}:`, error);
    throw error;
  }
};

export const exportLoanMoneyReport = async (
  format: ExportFormat,
  startDate: string,
  endDate: string,
  columns: string[]
): Promise<void> => {
  return exportReportGeneric("load-money", format, startDate, endDate, columns);
};

export const exportBudgetAllocationReport = async (
  format: ExportFormat,
  startDate: string,
  endDate: string,
  columns: string[]
): Promise<void> => {
  return exportReportGeneric("budget", format, startDate, endDate, columns);
};

export const exportWalletReport = async (
  format: ExportFormat,
  startDate: string,
  endDate: string,
  columns: string[]
): Promise<void> => {
  return exportReportGeneric("wallets", format, startDate, endDate, columns);
};

export const exportWalletSummaryReport = async (
  format: ExportFormat,
  startDate: string,
  endDate: string,
  columns: string[]
): Promise<void> => {
  return exportReportGeneric("wallet-summary", format, startDate, endDate, columns);
};

export const exportOrderReport = async (
  format: ExportFormat,
  startDate: string,
  endDate: string,
  columns: string[]
): Promise<void> => {
  return exportReportGeneric("orders", format, startDate, endDate, columns);
};

export const exportTransactionHistoryReport = async (
  format: ExportFormat,
  startDate: string,
  endDate: string,
  columns: string[]
): Promise<void> => {
  // Get tenantId from localStorage
  const tenantId = localStorage.getItem("tenantId") || "";
  return exportReportGeneric("transaction-history", format, startDate, endDate, columns, tenantId);
};

export const exportDesignations = async (
  format: ExportFormat
): Promise<void> => {
  const accessToken = localStorage.getItem("accessToken") || localStorage.getItem("token");
  
  if (!accessToken) {
    throw new Error("No access token found");
  }

  const url = `${API_BASE_URL}/api/v1/designations/export?format=${getFormatMap(format)}`;

  try {
    const response = await axios.get(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      responseType: 'blob'
    });

    const contentDisposition = response.headers['content-disposition'];
    let filename = `designations-export.${getFileExtension(format)}`;
    
    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
      if (filenameMatch) {
        filename = filenameMatch[1];
      }
    }

    const blob = response.data;
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(downloadUrl);
  } catch (error) {
    console.error("Error exporting designations:", error);
    throw error;
  }
};

export const exportDepartments = async (
  format: ExportFormat
): Promise<void> => {
  const accessToken = localStorage.getItem("accessToken") || localStorage.getItem("token");
  
  if (!accessToken) {
    throw new Error("No access token found");
  }

  const url = `${API_BASE_URL}/api/v1/departments/export?format=${getFormatMap(format)}`;

  try {
    const response = await axios.get(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      responseType: 'blob'
    });

    const contentDisposition = response.headers['content-disposition'];
    let filename = `departments-export.${getFileExtension(format)}`;
    
    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
      if (filenameMatch) {
        filename = filenameMatch[1];
      }
    }

    const blob = response.data;
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(downloadUrl);
  } catch (error) {
    console.error("Error exporting departments:", error);
    throw error;
  }
};

interface BudgetAllocationReport {
  budgetId: number;
  amount: number;
  createdDate: string;
  manager: string;
  comment: string;
  status: string;
}

interface WalletReport {
  transactionId: string;
  walletName: string;
  type: string;
  amount: number;
  reference: string;
  createdDate: string;
  balanceAfter: number;
}

interface WalletSummaryReport {
  walletName: string;
  type: string;
  balance: number;
  updatedDate: string;
}

interface OrderReport {
  orderId: string;
  voucherType: string;
  receiptName: string;
  pointsRedeemed: number;
  paymentMode: string;
  status: string;
  createdDate: string;
}

interface ApiResponse {
  content: BudgetAllocationReport[];
  totalElements: number;
  totalPages: number;
  size: number;
  page: number;
}

const getFetchUrl = (reportType: ReportType): string => {
  if (reportType === "wallet-summary") {
    return `${API_BASE_URL}/api/v1/wallets/summary/client-admin-report/paginated`;
  }
  if (reportType === "orders") {
    return `${API_BASE_URL}/api/v1/orders/client-admin-report/paginated`;
  }
  return `${API_BASE_URL}/api/v1/${reportType}/client-admin-report/paginated`;
};

const fetchReportsGeneric = async (
  reportType: ReportType,
  page: number = 0,
  pageSize: number = 20,
  startDate: string,
  endDate: string
): Promise<ApiResponse> => {
  const accessToken = localStorage.getItem("accessToken");
  
  if (!accessToken) {
    throw new Error("No access token found");
  }

  const response = await axios.get<ApiResponse>(
    getFetchUrl(reportType),
    {
      params: { page, size: pageSize, startDate, endDate },
      headers: {
        Authorization: `Bearer ${accessToken}`,
      }
    }
  );

  return response.data;
};

export const fetchLoadMoneyReports = async (
  page: number = 0,
  pageSize: number = 20,
  startDate: string,
  endDate: string
): Promise<ApiResponse> => {
  return fetchReportsGeneric("load-money", page, pageSize, startDate, endDate);
};

export const fetchBudgetAllocationReports = async (
  page: number = 0,
  pageSize: number = 20,
  startDate: string,
  endDate: string
): Promise<ApiResponse> => {
  return fetchReportsGeneric("budget", page, pageSize, startDate, endDate);
};

export const fetchWalletReports = async (
  page: number = 0,
  pageSize: number = 20,
  startDate: string,
  endDate: string
): Promise<ApiResponse> => {
  return fetchReportsGeneric("wallets", page, pageSize, startDate, endDate);
};

export const fetchWalletSummaryReports = async (
  page: number = 0,
  pageSize: number = 20,
  startDate: string,
  endDate: string
): Promise<ApiResponse> => {
  return fetchReportsGeneric("wallet-summary", page, pageSize, startDate, endDate);
};

export const fetchOrderReports = async (
  page: number = 0,
  pageSize: number = 20,
  startDate: string,
  endDate: string
): Promise<ApiResponse> => {
  return fetchReportsGeneric("orders", page, pageSize, startDate, endDate);
};


