import { API_BASE_URL } from '@/config/api';
import axios from 'axios';

export interface Poll {
  id: number;
  title: string;
  description?: string;
  status: string;
  startAt: string;
  endAt: string;
  totalVotes: number;
  tenantId?: number;
  type?: string;
  targetType?: string;
  targetTeamIds?: number[];
  targetDepartmentIds?: number[];
  questions?: PollQuestion[];
  votedByMe?: boolean;
  userResponse?: {
    submittedAt: string;
    answers: {
      questionId: number;
      optionId?: number;
      optionIds?: number[];
      value?: string;
    }[];
  };
}

export interface CreatePollRequest {
  title: string;
  description: string;
  startAt: string;
  endAt: string;
  targetAudience: string;
  question: {
    questionText: string;
    options: string[];
  };
}

export interface PollOption {
  id: number;
  value: string;
}

export interface PollQuestion {
  id: number;
  questionText: string;
  responseType: string;
  ratingScaleMax: number | null;
  options: PollOption[];
}

export interface PollDetails {
  id: number;
  tenantId: number;
  title: string;
  description: string;
  type: string;
  status: string;
  startAt: string;
  endAt: string;
  targetType: string;
  targetTeamIds: number[];
  targetDepartmentIds: number[];
  questions: PollQuestion[];
  totalVotes?: number;
  votedByMe?: boolean;
  userResponse?: {
    submittedAt: string;
    answers: {
      questionId: number;
      optionId?: number;
      optionIds?: number[];
      value?: string;
    }[];
  };
}

export interface SurveyResults {
  surveyId: number;
  title: string;
  totalRecipients: number;
  responsesReceived: number;
  responseRate: string;
  questions: {
    questionId: number;
    text: string;
    responseType: string;
    averageRating: number | null;
    ratingDistribution: { [key: string]: number } | null;
    mcqResults: {
      option: string;
      count: number;
      percentage: string;
    }[] | null;
  }[];
}

export interface UserSurveyResponse {
  surveyId: number;
  userId: number;
  submittedAt: string;
  answers: {
    questionId: number;
    optionId?: number;
    optionIds?: number[];
    value?: string;
  }[];
}

export interface SubmittedSurvey {
  id: number;
  title: string;
  description: string;
  status: string;
  startAt: string;
  endAt: string;
  submittedAt: string;
}

export interface UserPollResponse {
  pollId: number;
  userId?: number;
  submittedAt: string;
  title?: string;
  answer?: {
    questionId: number;
    optionId?: number;
    selectedOptionId?: number;
    optionIds?: number[];
    value?: string;
  };
  answers?: {
    questionId: number;
    optionId?: number;
    selectedOptionId?: number;
    optionIds?: number[];
    value?: string;
  }[];
}

export interface SubmittedPoll {
  id: number;
  title: string;
  description: string;
  status: string;
  startAt: string;
  endAt: string;
  submittedAt: string;
}
const getAuthHeader = () => {
  const token = localStorage.getItem('accessToken'); // Adjust based on your token storage
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const pollApi = {
  async getAllPolls(status?: 'ACTIVE' | 'COMPLETED'): Promise<Poll[]> {
    try {
      const params = status ? { status } : {};
      const response = await axios.get(`${API_BASE_URL}/api/v1/polls`, {
        params,
        headers: getAuthHeader(),
      });
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message || error.message || 'Failed to fetch polls';
        throw new Error(message);
      }
      throw new Error('An unexpected error occurred while fetching polls');
    }
  },

  async createPoll(data: CreatePollRequest): Promise<void> {
    try {
      await axios.post(`${API_BASE_URL}/api/v1/polls`, data, {
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeader(),
        },
      });
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message || error.message || 'Failed to create poll';
        throw new Error(message);
      }
      throw new Error('An unexpected error occurred while creating poll');
    }
  },

  async submitPoll(pollId: number, optionId: number): Promise<void> {
    try {
      await axios.post(
        `${API_BASE_URL}/api/v1/polls/${pollId}/vote`,
        null,
        {
          params: { optionId },
          headers: getAuthHeader(),
        }
      );
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message || error.message || 'Failed to submit poll vote';
        throw new Error(message);
      }
      throw new Error('An unexpected error occurred while submitting poll vote');
    }
  },

  async archivePoll(pollId: number): Promise<void> {
    try {
      await axios.patch(
        `${API_BASE_URL}/api/v1/surveys/${pollId}/archive`,
        null,
        {
          headers: getAuthHeader(),
        }
      );
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message || error.message || 'Failed to archive poll';
        throw new Error(message);
      }
      throw new Error('An unexpected error occurred while archiving poll');
    }
  },

  async getPollDetails(pollId: number): Promise<PollDetails> {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/v1/surveys/${pollId}/view`, {
        headers: getAuthHeader(),
      });
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message || error.message || 'Failed to fetch poll details';
        throw new Error(message);
      }
      throw new Error('An unexpected error occurred while fetching poll details');
    }
  },

  async getPollResults(pollId: number): Promise<SurveyResults> {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/v1/surveys/${pollId}/results`, {
        headers: getAuthHeader(),
      });
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message || error.message || 'Failed to fetch poll results';
        throw new Error(message);
      }
      throw new Error('An unexpected error occurred while fetching poll results');
    }
  },

  async getSubmittedPolls(): Promise<SubmittedPoll[]> {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/v1/polls/submitted`, {
        headers: getAuthHeader(),
      });
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        console.error('Failed to fetch submitted polls:', error.response?.data?.message || error.message);
      }
      return [];
    }
  },

  async getUserPollResponse(pollId: number): Promise<UserPollResponse | null> {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/v1/polls/${pollId}/my-response`, {
        headers: getAuthHeader(),
      });
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        console.error('Failed to fetch user poll response:', error.response?.data?.message || error.message);
      }
      return null;
    }
  },
};

export interface Survey {
  id: number;
  title: string;
  description?: string;
  status: string;
  startAt: string;
  endAt: string;
  totalVotes: number;
  tenantId?: number;
  type?: string;
  targetType?: string;
  targetTeamIds?: number[];
  targetDepartmentIds?: number[];
  questions?: PollQuestion[];
  submittedByMe?: boolean;
  userResponse?: {
    submittedAt: string;
    answers: {
      questionId: number;
      optionId?: number;
      optionIds?: number[];
      value?: string;
    }[];
  };
}

export interface SurveyQuestion {
  questionText: string;
  responseType: 'MCQ' | 'RATING' | 'TEXT' | 'CHECKBOX';
  options?: string[];
  ratingScaleMax?: number;
}

export interface CreateSurveyRequest {
  title: string;
  description: string;
  startAt: string;
  endAt: string;
  targetAudience: string;
  targetTeamIds?: number[];
  targetDepartmentIds?: number[];
  questions: SurveyQuestion[];
}

export const surveyApi = {
  async getAllSurveys(status?: 'ACTIVE' | 'COMPLETED'): Promise<Survey[]> {
    try {
      const params = status ? { status } : {};
      const response = await axios.get(`${API_BASE_URL}/api/v1/surveys`, {
        params,
        headers: getAuthHeader(),
      });
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message || error.message || 'Failed to fetch surveys';
        throw new Error(message);
      }
      throw new Error('An unexpected error occurred while fetching surveys');
    }
  },

  async createSurvey(data: CreateSurveyRequest): Promise<void> {
    try {
      await axios.post(`${API_BASE_URL}/api/v1/surveys`, data, {
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeader(),
        },
      });
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message || error.message || 'Failed to create survey';
        throw new Error(message);
      }
      throw new Error('An unexpected error occurred while creating survey');
    }
  },

  async archiveSurvey(surveyId: number): Promise<void> {
    try {
      await axios.patch(
        `${API_BASE_URL}/api/v1/surveys/${surveyId}/archive`,
        null,
        {
          headers: getAuthHeader(),
        }
      );
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message || error.message || 'Failed to archive survey';
        throw new Error(message);
      }
      throw new Error('An unexpected error occurred while archiving survey');
    }
  },

  async getSurveyDetails(surveyId: number): Promise<PollDetails> {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/v1/surveys/${surveyId}/view`, {
        headers: getAuthHeader(),
      });
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message || error.message || 'Failed to fetch survey details';
        throw new Error(message);
      }
      throw new Error('An unexpected error occurred while fetching survey details');
    }
  },

  async getSurveyResults(surveyId: number): Promise<SurveyResults> {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/v1/surveys/${surveyId}/results`, {
        headers: getAuthHeader(),
      });
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message || error.message || 'Failed to fetch survey results';
        throw new Error(message);
      }
      throw new Error('An unexpected error occurred while fetching survey results');
    }
  },

  async submitSurvey(surveyId: number, responses: Record<number, any>, questions: any[]): Promise<void> {
    try {
      const answerArray = Object.entries(responses).map(([questionId, answer]) => {
        const question = questions.find(q => q.id === parseInt(questionId));
        const answerObj: any = {
          questionId: parseInt(questionId),
        };

        if (question) {
          switch (question.responseType) {
            case 'MCQ':
              answerObj.optionId = parseInt(answer);
              break;
            case 'CHECKBOX':
              answerObj.optionIds = (answer as string[]).map(id => parseInt(id));
              break;
            case 'RATING':
              answerObj.value = String(answer);
              break;
            case 'TEXT':
              answerObj.value = answer;
              break;
            default:
              answerObj.value = answer;
          }
        } else {
          answerObj.value = answer;
        }

        return answerObj;
      });

      await axios.post(
        `${API_BASE_URL}/api/v1/surveys/${surveyId}/submitResponse`,
        { answers: answerArray },
        {
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeader(),
          },
        }
      );
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message || error.message || 'Failed to submit survey';
        
        // If already submitted, don't throw error - treat as success
        if (message.toLowerCase().includes('already submitted')) {
          return;
        }
        
        throw new Error(message);
      }
      throw new Error('An unexpected error occurred while submitting survey');
    }
  },

  async getSubmittedSurveys(): Promise<SubmittedSurvey[]> {
    try {
      // Call dedicated API endpoint to get user's submitted surveys
      const response = await axios.get(`${API_BASE_URL}/api/v1/surveys/submitted`, {
        headers: getAuthHeader(),
      });
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        console.error('Failed to fetch submitted surveys:', error.response?.data?.message || error.message);
      }
      return [];
    }
  },

  async getUserSurveyResponse(surveyId: number): Promise<UserSurveyResponse | null> {
    try {
      // Call dedicated API endpoint to get user's response for this survey
      const response = await axios.get(`${API_BASE_URL}/api/v1/surveys/${surveyId}/my-response`, {
        headers: getAuthHeader(),
      });
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        console.error('Failed to fetch user survey response:', error.response?.data?.message || error.message);
      }
      return null;
    }
  },
};
