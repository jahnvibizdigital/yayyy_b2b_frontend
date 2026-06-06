import { API_BASE_URL } from "@/config/api";
import { Team, CreateTeamRequest, UpdateTeamRequest } from "@/types/team";
import axios from "axios";

const BASE_URL = API_BASE_URL;

export async function fetchTeams(accessToken: string, tenantId: number): Promise<Team[]> {
  const response = await axios.get<any[]>(
    `${BASE_URL}/api/v1/teams`,
    {
      params: { tenantId },
      headers: {
        "Authorization": `Bearer ${accessToken}`,
      }
    }
  );

  // Transform the response to match the Team type
  return response.data.map((team: any) => ({
    ...team,
    assignedUsers: team.userIds?.map((id: number) => ({ 
      id, 
      fullName: `User ${id}`,
      email: '' 
    })) || [],
  }));
}

export async function createTeam(teamData: CreateTeamRequest, accessToken: string): Promise<Team> {
  const response = await axios.post<any>(
    `${BASE_URL}/api/v1/teams`,
    teamData,
    {
      headers: {
        "Authorization": `Bearer ${accessToken}`,
      }
    }
  );

  // Transform the response to match the Team type
  return {
    ...response.data,
    assignedUsers: response.data.userIds?.map((id: number) => ({ 
      id, 
      fullName: `User ${id}`,
      email: '' 
    })) || [],
  };
}

export async function updateTeam(teamId: string, teamData: UpdateTeamRequest, accessToken: string): Promise<Team> {
  const response = await axios.put<any>(
    `${BASE_URL}/api/v1/teams/${teamId}`,
    teamData,
    {
      headers: {
        "Authorization": `Bearer ${accessToken}`,
      }
    }
  );

  // Transform the response to match the Team type
  return {
    ...response.data,
    assignedUsers: response.data.userIds?.map((id: number) => ({ 
      id, 
      fullName: `User ${id}`,
      email: '' 
    })) || [],
  };
}

export async function deleteTeam(teamId: string, accessToken: string): Promise<void> {
  await axios.delete(
    `${BASE_URL}/api/v1/teams/${teamId}`,
    {
      headers: {
        "Authorization": `Bearer ${accessToken}`,
      }
    }
  );
}
