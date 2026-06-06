export interface Announcement {
  id: number;
  title: string;
  message: string;
  startAt: string;
  endAt: string;
  status: 'ONGOING' | 'SCHEDULED' | 'EXPIRED';
  teamIds: number[];
  departmentIds: number[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateAnnouncementRequest {
  title: string;
  message: string;
  startAt: string;
  endAt: string;
  teamIds: number[];
  departmentIds: number[];
}

export interface UpdateAnnouncementRequest {
  title: string;
  message: string;
  startAt: string;
  endAt: string;
  teamIds: number[];
  departmentIds: number[];
}
