export interface AssignedUser {
  id: number;
  fullName: string;
  email: string;
}

export interface ProgramType {
  id?: number;
  name: string;
  description?: string;
  assignedUsers: AssignedUser[];
}
