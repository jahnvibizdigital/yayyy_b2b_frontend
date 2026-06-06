import { API_BASE_URL } from "@/config/api";
import axios from "axios";

// Helper to get access token
const getAuthToken = () => localStorage.getItem("accessToken") || "";

// Helper to create headers
const getHeaders = (): Record<string, string> => {
  return {
    Authorization: `Bearer ${getAuthToken()}`,
  };
};

// Types
export interface CreatePostData {
  recognizedUserId?: string;
  postType: "BADGE" | "PEER" | "PROGRAM" | "CUSTOM";
  message: string;
  image?: File;
}

export interface UpdatePostData {
  message: string;
  image?: File;
  postType?: string;
}

export interface ApproveRejectData {
  action: "APPROVE" | "REJECT";
}

export interface CommentData {
  comment: string;
}

export interface Post {
  id: number;
  creatorId: number;
  creatorName?: string;
  recognizedUserId?: number;
  recognizedUserName?: string;
  postType: string;
  message: string;
  imageUrl?: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  approvedBy?: number;
  approvedAt?: string | null;
  rejectionReason?: string | null;
  likeCount?: number;
  commentCount?: number;
  createdAt: string;
  updatedAt?: string;
  createdBy?: any;
  likes?: number;
  comments?: number;
  likedByMe?: boolean;
}

export interface Comment {
  id: number;
  comment: string;
  createdAt: string;
  createdBy: any;
}

export interface PaginatedResponse<T> {
  content: T[];
  totalPages: number;
  totalElements: number;
  size: number;
  number: number;
}

export interface RecognitionPreference {
  enabled: boolean;
  userId?: number;
}

/**
 * Create a new appreciation post
 * Endpoint: POST /api/v1/recognition
 */
export const createPost = async (data: CreatePostData): Promise<Post> => {
  if (data.message.length > 200) {
    throw new Error("Description cannot be more than 200 characters");
  }
  const formData = new FormData();
  // Only append recognizedUserId if it exists (not for CUSTOM posts)
  if (data.recognizedUserId) {
    formData.append("recognizedUserId", data.recognizedUserId);
  }
  formData.append("postType", data.postType);
  formData.append("message", data.message);
  if (data.image) formData.append("image", data.image);

  try {
    const response = await axios.post<Post>(
      `${API_BASE_URL}/api/v1/recognition`,
      formData,
      { headers: getHeaders() }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.data?.message) {
      throw new Error(error.response.data.message);
    }
    throw new Error("Failed to create post");
  }
};

/**
 * Get a post by ID
 * Endpoint: GET /api/v1/recognition/:postId
 */
export const getPostById = async (postId: number): Promise<Post> => {
  const response = await axios.get<Post>(
    `${API_BASE_URL}/api/v1/recognition/${postId}`,
    { headers: getHeaders() }
  );
  return response.data;
};

/**
 * Get all posts with pagination
 * Endpoint: GET /api/v1/recognition?page=0&size=10
 */
export const getAllPosts = async (
  page: number = 0,
  size: number = 10
): Promise<PaginatedResponse<Post>> => {
  const response = await axios.get<PaginatedResponse<Post>>(
    `${API_BASE_URL}/api/v1/recognition`,
    {
      params: { page, size },
      headers: getHeaders()
    }
  );
  return response.data;
};

/**
 * Update a post (only if still pending)
 * Endpoint: PUT /api/v1/recognition/:postId
 * Supports updating message, image, and postType via FormData
 */
export const updatePost = async (
  postId: number,
  data: UpdatePostData
): Promise<Post> => {
  const formData = new FormData();
  formData.append("message", data.message);
  
  if (data.image) {
    formData.append("image", data.image);
  }
  
  if (data.postType) {
    formData.append("postType", data.postType);
  }

  try {
    const response = await axios.put<Post>(
      `${API_BASE_URL}/api/v1/recognition/${postId}`,
      formData,
      { headers: getHeaders() }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.data?.message) {
      throw new Error(error.response.data.message);
    }
    throw new Error("Failed to update post");
  }
};

/**
 * Approve or reject a post
 * Endpoint: POST /api/v1/recognition/:postId/approveOrReject
 */
export const approveOrRejectPost = async (
  postId: number,
  action: "APPROVE" | "REJECT"
): Promise<Post> => {
  const response = await axios.post<Post>(
    `${API_BASE_URL}/api/v1/recognition/${postId}/approveOrReject`,
    { action },
    { headers: getHeaders() }
  );
  return response.data;
};

/**
 * Get public feed
 * Endpoint: GET /api/v1/recognition/feed
 */
export const getPublicFeed = async (): Promise<{ content: Post[] }> => {
  const response = await axios.get<{ content: Post[] }>(
    `${API_BASE_URL}/api/v1/recognition/feed`,
    { headers: getHeaders() }
  );
  return response.data;
};

/**
 * Like or unlike a post
 * Endpoint: POST /api/v1/recognition/:postId/like
 */
export const toggleLike = async (postId: number): Promise<void> => {
  await axios.post(
    `${API_BASE_URL}/api/v1/recognition/${postId}/like`,
    {},
    { headers: getHeaders() }
  );
};

/**
 * Add a comment to a post
 * Endpoint: POST /api/v1/recognition/:postId/comments
 */
export const addComment = async (
  postId: number,
  comment: string
): Promise<Comment> => {
  if (comment.length > 100) {
    throw new Error("Comment cannot be more than 100 characters");
  }
  const response = await axios.post<any>(
    `${API_BASE_URL}/api/v1/recognition/${postId}/comments`,
    { comment },
    { headers: getHeaders() }
  );
  
  const data = response.data;
  // Normalize the response: map commentId to id, userId/userName to createdBy
  return {
    ...data,
    id: data.commentId ?? data.id,
    createdBy: data.createdBy || (data.userId ? { id: data.userId, name: data.userName } : undefined),
  };
};

/**
 * Get all comments for a post
 * Endpoint: GET /api/v1/recognition/:postId/comments
 */
export const getComments = async (postId: number): Promise<Comment[]> => {
  const response = await axios.get<any[]>(
    `${API_BASE_URL}/api/v1/recognition/${postId}/comments`,
    { headers: getHeaders() }
  );
  
  const data = response.data || [];
  // Normalize: map commentId to id, userId/userName to createdBy
  return data.map((c: any) => ({
    ...c,
    id: c.commentId ?? c.id,
    createdBy: c.createdBy || (c.userId ? { id: c.userId, name: c.userName } : undefined),
  }));
};

/**
 * Delete a comment by ID
 * Endpoint: DELETE /api/v1/recognition/comments/:commentId
 */
export const deleteComment = async (commentId: number): Promise<void> => {
  await axios.delete(
    `${API_BASE_URL}/api/v1/recognition/comments/${commentId}`,
    { headers: getHeaders() }
  );
};

/**
 * Get my recognition preference
 * Endpoint: GET /api/v1/recognition/preferences/me
 */
export const getMyPreference = async (): Promise<RecognitionPreference> => {
  const response = await axios.get<RecognitionPreference>(
    `${API_BASE_URL}/api/v1/recognition/preferences/me`,
    { headers: getHeaders() }
  );
  return response.data;
};

/**
 * Update my recognition preference
 * Endpoint: PUT /api/v1/recognition/preferences?enabled=true
 */
export const updateMyPreference = async (enabled: boolean): Promise<RecognitionPreference> => {
  const response = await axios.put<RecognitionPreference>(
    `${API_BASE_URL}/api/v1/recognition/preferences`,
    {},
    {
      params: { enabled },
      headers: getHeaders()
    }
  );
  return response.data;
};

/**
 * Get all opted-in active users
 * Endpoint: GET /api/v1/recognition/users
 */
export const getOptedInActiveUsers = async (): Promise<any[]> => {
  const response = await axios.get<any[]>(
    `${API_BASE_URL}/api/v1/recognition/users`,
    { headers: getHeaders() }
  );
  return response.data;
};

/**
 * Get my pending recognitions (paginated)
 * Endpoint: GET /api/v1/recognition/my/pending?page=0&size=5
 */
export const getMyPendingRecognitions = async (
  page: number = 0,
  size: number = 5
): Promise<PaginatedResponse<Post>> => {
  const response = await axios.get<PaginatedResponse<Post>>(
    `${API_BASE_URL}/api/v1/recognition/my/pending`,
    {
      params: { page, size },
      headers: getHeaders()
    }
  );
  return response.data;
};

/**
 * Get my approved recognitions (paginated)
 * Endpoint: GET /api/v1/recognition/my/approved?page=0&size=20
 */
export const getMyApprovedRecognitions = async (
  page: number = 0,
  size: number = 20
): Promise<PaginatedResponse<Post>> => {
  const response = await axios.get<PaginatedResponse<Post>>(
    `${API_BASE_URL}/api/v1/recognition/my/approved`,
    {
      params: { page, size },
      headers: getHeaders()
    }
  );
  return response.data;
};

export const socialApi = {
  createPost,
  getPostById,
  getAllPosts,
  updatePost,
  approveOrRejectPost,
  getPublicFeed,
  toggleLike,
  addComment,
  getComments,
  deleteComment,
  getMyPreference,
  updateMyPreference,
  getOptedInActiveUsers,
  getMyPendingRecognitions,
  getMyApprovedRecognitions,
};

export default socialApi;