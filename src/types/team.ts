export interface Team {
  id?: string;
  name: string;
  userIds: number[];
  users?: Array<{
    id: number;
    firstName?: string;
    lastName?: string;
    email: string;
  }>;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateTeamRequest {
  name: string;
  userIds: number[];
}

export interface UpdateTeamRequest {
  name: string;
  userIds: number[];
}
