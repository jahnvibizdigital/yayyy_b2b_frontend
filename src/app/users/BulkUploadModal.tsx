import React, { useState, useRef, useEffect } from "react";
import {
  X,
  Upload,
  Download,
  FileText,
  AlertCircle,
  CheckCircle,
  Clock,
  History,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Loader,
  FileSpreadsheet,
} from "lucide-react";
import {
  downloadBulkUploadTemplate,
  bulkUploadUsers,
  fetchBulkUploadJobs,
  fetchBulkUploadJobStatus,
  Job,
  JobStatus,
} from "@/lib/bulkUpload";

interface BulkUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  tenantId: number | null;
}

export default function BulkUploadModal({
  isOpen,
  onClose,
  tenantId,
}: BulkUploadModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [expandedJobId, setExpandedJobId] = useState<number | null>(null);
  const [uploadedJobId, setUploadedJobId] = useState<number | null>(null);
  const [uploadedJobStatus, setUploadedJobStatus] = useState<JobStatus | null>(
    null,
  );
  const [pendingExpandJobId, setPendingExpandJobId] = useState<number | null>(
    null,
  );
  const [loadingJobStatusId, setLoadingJobStatusId] = useState<number | null>(
    null,
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch jobs when history is opened
  useEffect(() => {
    if (showHistory) {
      fetchJobs();
    }
  }, [showHistory]);

  useEffect(() => {
    if (showHistory && pendingExpandJobId && jobs.length > 0) {
      setExpandedJobId(pendingExpandJobId);
      fetchJobStatus(pendingExpandJobId);
      setPendingExpandJobId(null);
    }
  }, [showHistory, pendingExpandJobId, jobs]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (!isValidFile(selectedFile)) {
        setError("Please upload only CSV or Excel files (.csv, .xlsx, .xls)");
        setFile(null);
        return;
      }
      setFile(selectedFile);
      setError("");
      setSuccess("");
    }
  };

  const isValidFile = (file: File) => {
    const validTypes = [
      "text/csv",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ];
    const validExtensions = [".csv", ".xlsx", ".xls"];

    return (
      validTypes.includes(file.type) ||
      validExtensions.some((ext) => file.name.toLowerCase().endsWith(ext))
    );
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      if (!isValidFile(droppedFile)) {
        setError("Please upload only CSV or Excel files (.csv, .xlsx, .xls)");
        setFile(null);
        return;
      }
      setFile(droppedFile);
      setError("");
      setSuccess("");
    }
  };

  const handleDownloadTemplate = async (format: "csv" | "xlsx") => {
    setDownloadingTemplate(true);
    setError("");

    try {
      const blob = await downloadBulkUploadTemplate(format);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `bulk-upload-template.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to download template");
    } finally {
      setDownloadingTemplate(false);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setError("Please select a file to upload");
      return;
    }
    setUploading(true);
    setError("");
    setSuccess("");
    setUploadedJobId(null);
    setUploadedJobStatus(null);
    try {
      const response = await bulkUploadUsers(file, tenantId);
      if (response && response.jobId) {
        setSuccess(
          `File uploaded successfully! Job ${response.jobId} created.`,
        );
        setUploadedJobId(response.jobId);
        setFile(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
        if (showHistory) {
          setTimeout(() => fetchJobs(), 1000);
        }
      } else {
        setError(
          (response && (response as any).error) || "Failed to upload file",
        );
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to upload file");
    } finally {
      setUploading(false);
    }
  };

  const handleCheckUploadedJobStatus = async () => {
    if (!uploadedJobId) return;
    setShowHistory(true);
    setPendingExpandJobId(uploadedJobId);
  };

  const fetchJobs = async () => {
    setLoadingJobs(true);
    try {
      const jobsList = await fetchBulkUploadJobs(tenantId);
      setJobs(jobsList);
    } catch (err) {
      console.error("Failed to fetch jobs:", err);
    } finally {
      setLoadingJobs(false);
    }
  };

  const fetchJobStatus = async (jobId: number) => {
    setLoadingJobStatusId(jobId);
    try {
      const statusData = await fetchBulkUploadJobStatus(jobId, tenantId);
      setJobs((prevJobs) =>
        prevJobs.map((job) =>
          job.jobId === jobId ? { ...job, status: statusData } : job,
        ),
      );
      setExpandedJobId(expandedJobId === jobId ? null : jobId);
    } catch (err) {
      console.error("Failed to fetch status:", err);
    } finally {
      setLoadingJobStatusId(null);
    }
  };

  const handleRemoveFile = () => {
    setFile(null);
    setError("");
    setSuccess("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const getStatusIcon = (status?: string) => {
    switch (status) {
      case "COMPLETED":
        return <CheckCircle2 className="text-green-500" size={20} />;
      case "FAILED":
        return <XCircle className="text-yellow-500" size={20} />;
      case "PROCESSING":
        return <Loader className="animate-spin text-blue-500" size={20} />;
      case "PENDING":
        return <Clock className="text-yellow-500" size={20} />;
      default:
        return <Clock className="text-gray-400" size={20} />;
    }
  };

  const getStatusColor = (status?: string) => {
    switch (status) {
      case "COMPLETED":
        return "bg-green-50 border-green-200";
      case "FAILED":
        return "bg-red-50 border-red-200";
      case "PROCESSING":
        return "bg-blue-50 border-blue-200";
      case "PENDING":
        return "bg-yellow-50 border-yellow-200";
      default:
        return "bg-gray-50 border-gray-200";
    }
  };

  const getFileIcon = () => {
    if (!file) return <FileText className="text-gray-400" size={24} />;

    const fileName = file.name.toLowerCase();
    if (fileName.endsWith(".xlsx") || fileName.endsWith(".xls")) {
      return <FileSpreadsheet className="text-green-600" size={24} />;
    }
    return <FileText className="text-blue-500" size={24} />;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const resetUploadState = () => {
    setFile(null);
    setError("");
    setSuccess("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="mx-4 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b p-6">
          <h2 className="text-xl font-semibold text-gray-800">
            Bulk Upload Users
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 transition-colors hover:text-gray-600"
          >
            <X size={24} />
          </button>
        </div>
        {/* Tabs */}
        <div className="flex border-b">
          <button
            onClick={() => {
              setShowHistory(false);
              resetUploadState();
            }}
            className={`flex-1 px-6 py-3 font-medium transition-colors ${
              !showHistory
                ? "border-b-2 border-blue-600 text-blue-600"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Upload
          </button>
          <button
            onClick={() => {
              setShowHistory(true);
              resetUploadState();
            }}
            className={`flex flex-1 items-center justify-center gap-2 px-6 py-3 font-medium transition-colors ${
              showHistory
                ? "border-b-2 border-blue-600 text-blue-600"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <History size={18} />
            History
          </button>
        </div>
        {/* Body - Scrollable */}
        <div className="flex-1 overflow-y-auto p-6">
          {!showHistory ? (
            // Upload Tab
            <div className="space-y-4">
              {/* Download Template Buttons */}
              <div className="space-y-2">
                <p className="text-sm font-medium text-gray-700">
                  Download Template:
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => handleDownloadTemplate("csv")}
                    disabled={downloadingTemplate}
                    className="flex flex-1 items-center justify-center gap-2 rounded-lg border-2 border-blue-500 px-4 py-2 text-blue-500 transition-colors hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <FileText size={20} />
                    {downloadingTemplate ? "Downloading..." : "CSV Template"}
                  </button>
                  <button
                    onClick={() => handleDownloadTemplate("xlsx")}
                    disabled={downloadingTemplate}
                    className="flex flex-1 items-center justify-center gap-2 rounded-lg border-2 border-green-600 px-4 py-2 text-green-600 transition-colors hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <FileSpreadsheet size={20} />
                    {downloadingTemplate ? "Downloading..." : "Excel Template"}
                  </button>
                </div>
              </div>
              {/* Upload Area */}
              <div
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                className="cursor-pointer rounded-lg border-2 border-dashed border-gray-300 p-8 text-center transition-colors hover:border-blue-400"
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <Upload className="mx-auto mb-4 text-gray-400" size={48} />
                <p className="mb-2 text-gray-600">
                  Drag and drop your file here, or click to browse
                </p>
                <p className="text-sm text-gray-400">
                  Supports CSV and Excel files.
                </p>
              </div>
              {/* Selected File */}
              {file && (
                <div className="flex items-center justify-between rounded-lg bg-blue-50 p-3">
                  <div className="flex items-center gap-3">
                    {getFileIcon()}
                    <div>
                      <p className="text-sm font-medium text-gray-800">
                        {file.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {(file.size / 1024).toFixed(2)} KB
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={handleRemoveFile}
                    className="text-gray-400 transition-colors hover:text-red-500"
                  >
                    <X size={20} />
                  </button>
                </div>
              )}
              {/* Error Message */}
              {error && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3">
                  <AlertCircle
                    className="mt-0.5 flex-shrink-0 text-red-500"
                    size={20}
                  />
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              )}
              {/* Success Message */}
              {success && (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2 rounded-lg border border-green-200  p-3">
                    <p className="text-sm bg-green-50 p-2 flex">{getStatusIcon("COMPLETED")} {success}</p>
                  {uploadedJobId && (
                    <button
                      onClick={handleCheckUploadedJobStatus}
                      className="inline-flex items-center gap-2 self-start rounded border bg-blue-500 px-3 py-1.5 text-sm text-white hover:bg-blue-700"
                    >
                      Check Status
                    </button>
                  )}
                  </div>

                  {uploadedJobStatus && (
                    <div className="mt-2 rounded border bg-white p-3">
                      <div className="mb-2 font-medium text-gray-700">
                        Status:{" "}
                        <span className="font-semibold">
                          {uploadedJobStatus.status}
                        </span>
                      </div>
                      {uploadedJobStatus.totalRecords !== undefined && (
                        <div className="text-sm text-gray-600">
                          Total Records: {uploadedJobStatus.totalRecords}
                        </div>
                      )}
                      {uploadedJobStatus.processedRecords !== undefined && (
                        <div className="text-sm text-green-600">
                          Processed: {uploadedJobStatus.processedRecords}
                        </div>
                      )}
                      {uploadedJobStatus.failedRecords !== undefined && (
                        <div className="text-sm text-red-600">
                          Failed: {uploadedJobStatus.failedRecords}
                        </div>
                      )}
                      {uploadedJobStatus.message && (
                        <div className="mt-2 text-xs text-gray-500">
                          {uploadedJobStatus.message}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            // History Tab
            <div className="space-y-4">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-800">
                  Upload History
                </h3>
                <button
                  onClick={fetchJobs}
                  disabled={loadingJobs}
                  className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm text-blue-600 transition-colors hover:bg-blue-50 disabled:opacity-50"
                >
                  <RefreshCw
                    size={16}
                    className={loadingJobs ? "animate-spin" : ""}
                  />
                  Refresh
                </button>
              </div>
              {loadingJobs ? (
                <div className="flex items-center justify-center py-8">
                  <Loader className="animate-spin text-blue-500" size={32} />
                </div>
              ) : jobs.length === 0 ? (
                <div className="py-8 text-center text-gray-500">
                  <History size={48} className="mx-auto mb-2 text-gray-300" />
                  <p>No upload history found</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {jobs.map((job) => (
                    <div
                      key={job.jobId}
                      className={`rounded-lg border transition-all ${
                        expandedJobId === job.jobId
                          ? getStatusColor(job.status?.status)
                          : "border-gray-200"
                      }`}
                    >
                      <div
                        className="flex cursor-pointer items-center justify-between p-4 hover:bg-gray-50"
                        onClick={() => fetchJobStatus(job.jobId)}
                      >
                        <div className="flex items-center gap-3">
                          {getStatusIcon(job.status?.status)}
                          <div>
                            <p className="font-medium text-gray-800">
                              Job Id :  {job.jobId}
                            </p>
                            <p className="text-xs text-gray-500">
                              {formatDate(job.createdAt)}
                            </p>
                          </div>
                        </div>
                        <div className="text-sm text-gray-600">
                          {loadingJobStatusId === job.jobId ? (
                            <Loader
                              className="animate-spin text-blue-500"
                              size={20}
                            />
                          ) : (
                            job.status?.status || "Click to check status"
                          )}
                        </div>
                      </div>
                      {/* Expanded Status Details */}
                      {expandedJobId === job.jobId && job.status && (
                        <div className="border-t bg-white p-4">
                          <div className="mb-4 grid grid-cols-2 gap-3 text-sm">
                            <div>
                              <span className="text-gray-500">Status:</span>
                              <span className="ml-2 font-medium">
                                {job.status.status}
                              </span>
                            </div>
                            {job.status.totalRecords !== undefined && (
                              <div>
                                <span className="text-gray-500">
                                  Total Records:
                                </span>
                                <span className="ml-2 font-medium">
                                  {job.status.totalRecords}
                                </span>
                              </div>
                            )}
                            {job.status.processedRecords !== undefined && (
                              <div>
                                <span className="text-gray-500">
                                  Processed:
                                </span>
                                <span className="ml-2 font-medium text-green-600">
                                  {job.status.processedRecords}
                                </span>
                              </div>
                            )}
                            {job.status.failedRecords !== undefined && (
                              <div>
                                <span className="text-gray-500">Failed:</span>
                                <span className="ml-2 font-medium text-red-600">
                                  {job.status.failedRecords}
                                </span>
                              </div>
                            )}
                          </div>
                          {/* Results Table */}
                          {job.status.results &&
                            job.status.results.length > 0 && (
                              <div className="mt-4">
                                <h4 className="mb-2 text-sm font-semibold text-gray-700">
                                  Processing Results:
                                </h4>
                                <div className="max-h-60 overflow-y-auto rounded-lg border">
                                  <table className="w-full text-sm">
                                    <thead className="sticky top-0 bg-gray-50">
                                      <tr>
                                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">
                                          Row
                                        </th>
                                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">
                                          Email
                                        </th>
                                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">
                                          Status
                                        </th>
                                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">
                                          Error
                                        </th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                      {job.status.results.map(
                                        (
                                          result: {
                                            rowNumber: number;
                                            email: string;
                                            success: boolean;
                                            errorMessage?: string;
                                          },
                                          index: number,
                                        ) => (
                                          <tr
                                            key={index}
                                            className={
                                              result.success
                                                ? "bg-green-50"
                                                : "bg-red-50"
                                            }
                                          >
                                            <td className="px-3 py-2 text-gray-700">
                                              {result.rowNumber}
                                            </td>
                                            <td className="px-3 py-2 text-gray-700">
                                              {result.email}
                                            </td>
                                            <td className="px-3 py-2">
                                              {result.success ? (
                                                <span className="inline-flex items-center gap-1 text-green-700">
                                                  <CheckCircle2 size={14} />
                                                  Success
                                                </span>
                                              ) : (
                                                <span className="inline-flex items-center gap-1 text-red-700">
                                                  <XCircle size={14} />
                                                  Failed
                                                </span>
                                              )}
                                            </td>
                                            <td className="px-3 py-2 text-xs text-red-600">
                                              {result.errorMessage || "-"}
                                            </td>
                                          </tr>
                                        ),
                                      )}
                                    </tbody>
                                  </table>
                                </div>
                                <div className="mt-2 text-xs text-gray-500">
                                  Showing {job.status.results.length} result(s)
                                </div>
                              </div>
                            )}
                          {job.status.message && (
                            <div className="mt-3 rounded bg-gray-50 p-2 text-sm text-gray-700">
                              {job.status.message}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        {/* Footer - Only show on Upload tab */}
        {!showHistory && (
          <div className="flex items-center justify-end gap-3 border-t bg-gray-50 p-6">
            <button
              onClick={onClose}
              className="rounded-lg px-4 py-2 text-gray-700 transition-colors hover:bg-gray-200"
            >
              Cancel
            </button>
            <button
              onClick={handleUpload}
              disabled={!file || uploading}
              className="flex items-center gap-2 rounded-lg bg-blue-500 px-6 py-2 text-white transition-colors hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload size={20} />
                  Upload
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
