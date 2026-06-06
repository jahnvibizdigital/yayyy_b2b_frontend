export interface User {
  id?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  designation: string | null;
  department: string | null;
  employeeId: string | null;
  roles: string[];
  status: "ACTIVE" | "INACTIVE";
  gender: string | null;
  dateOfJoining: string | null;
  dateOfBirth: string | null;
  managerId: string | null;
  managerName: string | null;
  teamId?: string | null;
}
