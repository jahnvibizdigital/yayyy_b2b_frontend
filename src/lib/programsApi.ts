import { API_BASE_URL } from '@/config/api';
import axios from 'axios';

export interface ProgramType {
  id: number;
  name: string;
  dynamic: boolean;
}

export interface CreateProgramTypeRequest {
  name: string;
  dynamic?: boolean;
}

export interface ApiError {
  message: string;
  statusCode?: number;
  errors?: Record<string, string[]>;
}

/**
 * Create a new program type
 */
export const createProgramType = async (data: CreateProgramTypeRequest): Promise<ProgramType> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    const response = await axios.post<ProgramType>(`${API_BASE_URL}/api/v1/program-types-new`, data, {
      headers: {
        'Authorization': `Bearer ${accessToken}`
      }
    });
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to create program type',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Get all program types
 */
export const getProgramTypes = async (): Promise<ProgramType[]> => {
  try {
    const response = await axios.get<ProgramType[]>(`${API_BASE_URL}/api/v1/program-types-new`);
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to fetch program types',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

export type DepartmentType = Array<number>;

export interface CreateProgramRequest {
  name: string;
  programTypeId: number;
  departmentIds: DepartmentType;
  description: string;
  bannerUrl: string;
  startDate: string;
  endDate: string;
}

export interface UpdateProgramBasicDetailsRequest {
  name: string;
  description: string;
  programTypeId: number;
  departmentIds: DepartmentType;
  bannerUrl: string;
  startDate: string;
  endDate: string;
}

export interface Program {
  id: number;
  programId: number;
  name: string;
  description: string;
  programType: string;
  departmentIds: DepartmentType;
  departmentNames?: string[];
  status: string;
  startDate: string;
  endDate: string;
  tenantId: number;
  showBudgetToManagers: boolean;
  budget: {
    programBudget: number;
    budgetUsed: number;
    showBudgetToManagers: boolean;
    managerIds: number[];
    participantIds: number[];
    managerNames?: string[];
    participantNames?: string[];
    participantEmails?: string[];
  } | null;
  targets: {
    targetScope: string | null;
    metrics: any[];
  };
  allocationRule: {
    id: number;
    programId: number;
    allocationType: string;
  } | null;
  notifications: Array<{
    id: number;
    programId: number;
    event: string;
    enabled: boolean;
    daysBefore?: number;
  }>;
  programOverallProgress?: number;
}

export interface PaginatedProgramsResponse {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  content: Program[];
}

export interface ProgramDetails {
  programId: number;
  name: string;
  description?: string;
  programType: string;
  department: string;
  departmentIds: DepartmentType;
  departmentNames?: string[];
  status: string;
  startDate: string;
  endDate: string;
  tenantId: number;
  showBudgetToManagers: boolean;
  programOverallProgress: number;
  budget: {
    programBudget: number;
    remainingBudget: number;
    initialBudget: number;
    budgetUsed: number;
    showBudgetToManagers: boolean;
    managerIds: number[];
    participantIds: number[];
    managerNames?: string[];
    managerEmails?: string[];
    participantNames?: string[];
    participantEmails?: string[];
  } | null;
  targets: {
    targetScope: string | null;
    metrics: any[];
  };
  allocationRule: any | null;
  notifications: any[];
}

export interface UpdateProgramBudgetRequest {
  programBudget: number;
  showBudgetToManagers?: boolean;
  managerIds?: number[];
  participantIds?: number[];
}

export interface Milestone {
  percentage: number;
  userPoints: number;
  managerPoints: number;
  rewardManager: boolean;
  order: number;
}

export interface Metric {
  metricType: string;
  unit: string;
  totalValue: number;
  partialAllowed: boolean;
  order: number;
  milestones: Milestone[];
}

export interface UpdateProgramTargetsRequest {
  targetScope: string;
  metrics: Metric[];
}

export interface UpdateProgramAllocationRuleRequest {
  allocationType: string;
}

export interface NotificationSetting {
  enabled: boolean;
  daysBefore?: number;
}

export interface ProgramPointsAllocation {
  programId: number;
  name: string;
  description: string;
  programType: string;
  departmentIds: number[];
  status: string;
  startDate: string;
  endDate: string;
  tenantId: number;
  showBudgetToManagers: boolean;
  budget: {
    programBudget: number;
    budgetUsed: number;
    showBudgetToManagers: boolean;
    managerIds: number[];
    participantIds: number[];
  };
  targets: {
    targetScope: string;
    metrics: Array<{
      metricType: string;
      unit: string;
      totalValue: number;
      partialAllowed: boolean;
      milestones: Array<{
        percentage: number;
        userPoints: number;
        managerPoints: number;
        rewardManager: boolean;
        order: number;
      }>;
      order: number;
    }>;
  };
  allocationRule: {
    id: number;
    programId: number;
    allocationType: string;
  };
  notifications: Array<{
    id: number;
    programId: number;
    event: string;
    enabled: boolean;
    daysBefore?: number;
  }>;
}

export interface UpdateProgramNotificationsRequest {
  settings: {
    PROGRAM_START: NotificationSetting;
    MILESTONE_REACHED: NotificationSetting;
    NEAR_TARGET: NotificationSetting;
    POINTS_ALLOCATED: NotificationSetting;
    PROGRAM_END_REMINDER: NotificationSetting;
  };
}

export interface EndProgramRequest {
  participantIds: number[];
  managerIds: number[];
}

export interface UpdateProgramPostPublishRequest {
  name?: string;
  description?: string;
  bannerUrl?: string;
  endDate?: string;
  programBudget?: number;
  managerIds?: number[];
  participantIds?: number[];
  programTargetConfigRequest?: {
    targetScope: string;
    metrics: Array<{
      metricType: string;
      unit: string;
      totalValue: number;
      partialAllowed: boolean;
      order: number;
      milestones: Array<{
        percentage: number;
        userPoints: number;
        managerPoints: number;
        rewardManager: boolean;
        order: number;
      }>;
    }>;
  };
}

export interface ManagerBudgetView {
  programId: number;
  programName: string;
  programBudget: number;
  showBudgetToManagers: boolean;
  managerIds: number[];
  participantIds: number[];
}

export interface UserProgram {
  programId: number;
  name: string;
  description: string;
  programType: string;
  departmentIds: number[];
  status: string;
  startDate: string;
  endDate: string;
  tenantId: number;
  showBudgetToManagers: boolean;
  budget: {
    programBudget: number;
    showBudgetToManagers: boolean;
    managerIds: number[];
    participantIds: number[];
    managerNames?: string[];
    participantNames?: string[];
  };
  targets: {
    targetScope: string;
    metrics: Array<{
      metricType: string;
      unit: string;
      totalValue: number;
      partialAllowed: boolean;
      milestones: Array<{
        percentage: number;
        userPoints: number;
        managerPoints: number;
        rewardManager: boolean;
        order: number;
      }>;
      order: number;
    }>;
  };
  allocationRule: {
    id: number;
    programId: number;
    allocationType: string;
  } | null;
  notifications: Array<{
    id: number;
    programId: number;
    event: string;
    enabled: boolean;
    daysBefore?: number;
  }>;
  programOverallProgress?: number;
}

export interface PaginatedUserProgramsResponse {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  content: UserProgram[];
}

export interface UpdateUserProgressRequest {
  programId: number;
  programTargetId: number;
  userId: number;
  achievedValue: number;
}

export interface Milestone {
  id: number;
  percentage: number;
  absoluteValue: number;
  achieved: boolean;
  userPoints: number;
  managerPoints: number;
  rewardManager: boolean;
}

// Update UserTargetProgress interface
export interface UserTargetProgress {
  userPoints?: number;
  userId: number;
  userName: string;
  userEmail: string;
  programName: string;
  targetId: number;
  targetName: string;
  achievedValue: number;
  achievedPoints: number;
  targetValue: number;
  targetPoints: number;
  percentage: number;
  departmentAveragePercentage: number;
  programOverallPercentage?: number;
  milestones: Milestone[];
}

export interface ProgramProgress {
  programId: number;
  programName: string;
  participants: Array<{
    userId: number;
    userName?: string;
    targets: Array<{
      targetId: number;
      metricType: string;
      totalValue: number;
      achievedValue: number;
      unit: string;
      progress: number;
    }>;
  }>;
}

export interface UserProgramProgress {
  programId: number;
  programName: string;
  targets: Array<{
    targetId: number;
    metricType: string;
    totalValue: number;
    achievedValue: number;
    unit: string;
    progress: number;
  }>;
}

export interface MySale {
  id: number;
  programId: number;
  programName: string;
  targetId: number;
  targetName: string;
  tenantId: number;
  userId: number;
  userName: string;
  amount: number;
  points: number;
  saleDate: string;
  status: string;
  notes?: string;
  proofUrl?: string;
  settled: boolean;
  settledAt?: string;
}

export interface PaginatedMySalesResponse {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  content: MySale[];
}

export interface SubmitOfflineTargetRequest {
  programId: number;
  targetId: number;
  userId: number;
  amount: number;
  saleDate: string;
  notes?: string;
  proofUrl?: string | null;
}

export interface ProgramTarget {
  id: number;
  name: string;
  unit?: string;
  totalValue?: number;
  partialAllowed?: boolean;
  order?: number;
}

export interface ProgramAllocation {
  id: number;
  programId: number;
  requestedBy: number | null;
  approvedBy: number | null;
  requestedByName: string;
  approvedByName: string;
  pointsAllocated: number;
  status: string;
  requestedAt: string | null;
  approvedAt: string | null;
  receiverRole: string;
  receiverName: string;
  receiverEmail?: string | null;
  eventType?: string;
  programTransactionType?: string;
}

export interface PaginatedProgramAllocationsResponse {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  content: ProgramAllocation[];
}

export interface ManagerSubmission {
  id: number;
  programId: number;
  targetId: number;
  userId: number;
  amount: number;
  saleDate: string;
  notes?: string;
  proofUrl?: string | null;
  status?: string;
  createdAt: string;
  targetName?: string;
  userName?: string;
  userEmail?: string;
  programName?: string;
  points?: number;
}

export interface PaginatedManagerSubmissionsResponse {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  content: ManagerSubmission[];
}

export interface ProgramSale {
  id: number;
  programId: number;
  programName: string;
  targetId: number;
  targetName: string;
  tenantId: number;
  userId: number;
  userName: string;
  userEmail: string;
  amount: number;
  points: number;
  saleDate: string;
  status: string;
  notes?: string | null;
  proofUrl?: string | null;
  settled: boolean;
  settledAt?: string | null;
}

export interface PaginatedProgramSalesResponse {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  content: ProgramSale[];
}

/**
 * Get program budgets for manager view
 */
export const getManagerBudgetView = async (): Promise<ManagerBudgetView[]> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    const response = await axios.get<ManagerBudgetView[]>(
      `${API_BASE_URL}/api/v1/programs-new/budgets/manager-view`,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to fetch manager budget view',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Create a new program with basic details
 */
export const createProgram = async (data: CreateProgramRequest): Promise<Program> => {
  try {
    const response = await axios.post<Program>(`${API_BASE_URL}/api/v1/programs-new`, data);
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to create program',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Update program basic details
 */
export const updateProgramBasicDetails = async (
  programId: number,
  data: UpdateProgramBasicDetailsRequest
): Promise<void> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    await axios.put(`${API_BASE_URL}/api/v1/programs-new/${programId}/basic-details`, data, {
      headers: {
        'Authorization': `Bearer ${accessToken}`
      }
    });
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to update program basic details',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Update program budget
 */
export const updateProgramBudget = async (
  programId: number,
  data: UpdateProgramBudgetRequest
): Promise<void> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    await axios.put(`${API_BASE_URL}/api/v1/programs-new/${programId}/budget`, data, {
      headers: {
        'Authorization': `Bearer ${accessToken}`
      }
    });
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to update program budget',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Update program targets
 */
export const updateProgramTargets = async (
  programId: number,
  data: UpdateProgramTargetsRequest
): Promise<void> => {
  try {
    await axios.put(`${API_BASE_URL}/api/v1/programs-new/${programId}/targets`, data);
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to update program targets',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Update program allocation rule
 */
export const updateProgramAllocationRule = async (
  programId: number,
  data: UpdateProgramAllocationRuleRequest
): Promise<void> => {
  try {
    await axios.put(`${API_BASE_URL}/api/v1/programs-new/${programId}/allocation-rules`, data);
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to update program allocation rule',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Update program notifications
 */
export const updateProgramNotifications = async (
  programId: number,
  data: UpdateProgramNotificationsRequest
): Promise<void> => {
  try {
    await axios.put(`${API_BASE_URL}/api/v1/programs-new/${programId}/notifications`, data);
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to update program notifications',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Update program after publish
 */
export const updateProgramPostPublish = async (
  programId: number,
  data: UpdateProgramPostPublishRequest
): Promise<void> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    await axios.put(`${API_BASE_URL}/api/v1/programs-new/${programId}/post-publish-update`, data, {
      headers: {
        'Authorization': `Bearer ${accessToken}`
      }
    });
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to update program',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Get all programs with pagination
 */
export const getAllPrograms = async (page: number = 0, size: number = 10): Promise<PaginatedProgramsResponse> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    const response = await axios.get<PaginatedProgramsResponse>(
      `${API_BASE_URL}/api/v1/programs-new`,
      {
        params: { page, size },
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to fetch programs',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Publish a program
 */
export const publishProgram = async (programId: number): Promise<void> => {
  try {
    await axios.post(`${API_BASE_URL}/api/v1/programs-new/${programId}/publish`);
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to publish program',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * End a program
 */
export const endProgram = async (programId: number, data: EndProgramRequest): Promise<void> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    await axios.put(`${API_BASE_URL}/api/v1/programs-new/${programId}/end`, data, {
      headers: {
        'Authorization': `Bearer ${accessToken}`
      }
    });
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to end program',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Delete a program
 */
export const deleteProgram = async (programId: number): Promise<void> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    await axios.delete(`${API_BASE_URL}/api/v1/programs-new/${programId}`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`
      }
    });
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to delete program',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Delete a draft program
 */
export const deleteDraftProgram = async (programId: number): Promise<void> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    await axios.delete(`${API_BASE_URL}/api/v1/programs-new/delete-draft/${programId}`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`
      }
    });
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to delete draft program',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Duplicate a program
 */
export const duplicateProgram = async (programId: number): Promise<Program> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    const response = await axios.post<Program>(
      `${API_BASE_URL}/api/v1/programs-new/${programId}/duplicate`,
      {},
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to duplicate program',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

export async function getProgramDetails(programId: number): Promise<ProgramDetails> {
  try {
    const accessToken = localStorage.getItem('accessToken');
    const response = await axios.get<ProgramDetails>(
      `${API_BASE_URL}/api/v1/programs-new/${programId}`,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to fetch program details',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
}

/**
 * Get programs for user view (paginated)
 * Note: Backend uses 0-indexed pages. Page 0 = first page, Page 1 = second page, etc.
 */
export const getUserPrograms = async (page: number = 0, size: number = 10): Promise<PaginatedUserProgramsResponse> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    const response = await axios.get<PaginatedUserProgramsResponse>(
      `${API_BASE_URL}/api/v1/programs-new/user-programs`,
      {
        params: { page, size },
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to fetch user programs',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Get program points allocations (admin only)
 */
export const getProgramPointsAllocations = async (): Promise<ProgramPointsAllocation[]> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    const response = await axios.get<ProgramPointsAllocation[]>(
      `${API_BASE_URL}/api/v1/program-points/allocations/admin-only`,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to fetch program points allocations',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Approve program points allocation (admin only)
 */
export const approveProgramPointsAllocation = async (programId: number): Promise<void> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    await axios.post(
      `${API_BASE_URL}/api/v1/program-points/${programId}/allocate/admin-approve`,
      {},
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      }
    );
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to approve program points allocation',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Get programs for manager view (paginated)
 * Note: Backend uses 0-indexed pages. Page 0 = first page, Page 1 = second page, etc.
 */
export const getManagerPrograms = async (page: number = 0, size: number = 10): Promise<PaginatedProgramsResponse> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    const response = await axios.get<PaginatedProgramsResponse>(
      `${API_BASE_URL}/api/v1/programs-new/manager-programs`,
      {
        params: { page, size },
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to fetch manager programs',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Update progress of user (manager)
 */
export const updateUserProgress = async (data: UpdateUserProgressRequest): Promise<void> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    await axios.put(
      `${API_BASE_URL}/api/v1/program-progress/update`,
      data,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      }
    );
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to update user progress',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Get progress of program (manager) - Paginated
 */
export interface PaginatedProgressResponse {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  content: UserTargetProgress[];
}

export const getProgramProgress = async (
  programId: number,
  page: number = 0,
  size: number = 10
): Promise<PaginatedProgressResponse> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    const response = await axios.get<PaginatedProgressResponse>(
      `${API_BASE_URL}/api/v1/program-progress/${programId}?page=${page}&size=${size}`,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to fetch program progress',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Get program allocations (manager)
 */
export const getProgramAllocations = async (
  programId: number,
  page: number = 0,
  size: number = 10
): Promise<PaginatedProgramAllocationsResponse> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    const response = await axios.get<PaginatedProgramAllocationsResponse>(
      `${API_BASE_URL}/api/v1/programs-new/${programId}/program-allocations`,
      {
        params: { page, size },
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to fetch program allocations',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Get my sales (user's own sales) by program (paginated)
 * Note: Backend uses 0-indexed pages. Page 0 = first page, Page 1 = second page, etc.
 */
export const getMySales = async (programId: number, page: number = 0, size: number = 10): Promise<PaginatedMySalesResponse> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    const response = await axios.get<PaginatedMySalesResponse>(
      `${API_BASE_URL}/api/v1/program-sales/${programId}/my-sales`,
      {
        params: { page, size },
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to fetch my sales',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Submit offline target for a participant (manager only)
 */
export const submitOfflineTarget = async (data: SubmitOfflineTargetRequest): Promise<void> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    await axios.post(
      `${API_BASE_URL}/api/v1/program-sales`,
      data,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      }
    );
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to submit offline target',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Get program targets with IDs for offline target submission (manager only)
 */
export const getProgramTargets = async (programId: number): Promise<ProgramTarget[]> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    const response = await axios.get<ProgramTarget[]>(
      `${API_BASE_URL}/api/v1/program-sales/${programId}/targets`,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to fetch program targets',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Get manager's submissions for offline targets by program (paginated)
 * Note: Backend uses 0-indexed pages. Page 0 = first page, Page 1 = second page, etc.
 */
export const getManagerSubmissions = async (programId: number, page: number = 0, size: number = 10): Promise<PaginatedManagerSubmissionsResponse> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    const response = await axios.get<PaginatedManagerSubmissionsResponse>(
      `${API_BASE_URL}/api/v1/program-sales/${programId}/my-submissions`,
      {
        params: { page, size },
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to fetch manager submissions',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Get pending program sales
 */
export const getPendingProgramSales = async (page: number = 0, size: number = 100): Promise<PaginatedProgramSalesResponse> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    const response = await axios.get<PaginatedProgramSalesResponse>(
      `${API_BASE_URL}/api/v1/program-sales/pending`,
      {
        params: { page, size },
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to fetch pending program sales',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Get pending program sales by program ID
 */
export const getPendingProgramSalesByProgram = async (programId: number, page: number = 0, size: number = 100): Promise<PaginatedProgramSalesResponse> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    const response = await axios.get<PaginatedProgramSalesResponse>(
      `${API_BASE_URL}/api/v1/program-sales/${programId}/pending`,
      {
        params: { page, size },
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to fetch pending program sales',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Approve a program sale
 */
export const approveProgramSale = async (saleId: number): Promise<void> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    await axios.put(
      `${API_BASE_URL}/api/v1/program-sales/${saleId}/approve`,
      {},
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      }
    );
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to approve program sale',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Reject a program sale
 */
export const rejectProgramSale = async (saleId: number): Promise<void> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    await axios.put(
      `${API_BASE_URL}/api/v1/program-sales/${saleId}/reject`,
      {},
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      }
    );
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to reject program sale',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};

/**
 * Get program sales history (all approved/rejected sales)
 */
export const getProgramSalesHistory = async (programId: number, page: number = 0, size: number = 10): Promise<PaginatedProgramSalesResponse> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    const response = await axios.get<PaginatedProgramSalesResponse>(
      `${API_BASE_URL}/api/v1/program-sales/${programId}/history`,
      {
        params: { page, size },
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw {
        message: error.response.data?.message || 'Failed to fetch program sales history',
        statusCode: error.response.status,
        errors: error.response.data?.errors,
      } as ApiError;
    }
    throw {
      message: 'Network error occurred',
    } as ApiError;
  }
};