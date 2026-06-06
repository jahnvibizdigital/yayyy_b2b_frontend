'use client';

import LoadingOverlay from '@/components/LoadingOverlay';
import { useState, useEffect } from 'react';
import { fetchAnnouncements } from '@/lib/announcementsApi';
import { Announcement } from '@/types/announcement';
import { pollApi, surveyApi, Poll, Survey, SubmittedSurvey, SubmittedPoll } from '@/lib/pollAndSurveyApi';
import AnnouncementsCarousel from './AnnouncementsCarousel';
import PollsList from './PollsList';
import SurveysSection from './SurveysSection';
import SubmittedSurveysSection from './SubmittedSurveysSection';
import SubmittedPollsSection from './SubmittedPollsSection';

export default function UsersDashboard() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [polls, setPolls] = useState<Poll[]>([]);
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [submittedSurveys, setSubmittedSurveys] = useState<SubmittedSurvey[]>([]);
  const [submittedPolls, setSubmittedPolls] = useState<SubmittedPoll[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadAnnouncements();
    loadPolls();
    loadSurveys();
  }, []);

  const loadAnnouncements = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('accessToken');

      if (!token) {
        throw new Error('No access token found');
      }

      const data = await fetchAnnouncements(token);
      setAnnouncements(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const loadPolls = async () => {
    try {
      const [pollsList, submittedPollsList] = await Promise.all([
        pollApi.getAllPolls('ACTIVE'), // Fetch only ACTIVE polls from backend
        pollApi.getSubmittedPolls()
      ]);
    
      // Filter out polls that user has already voted on using backend flag
      const activePolls = pollsList.filter(poll => poll.votedByMe !== true);
      
      setPolls(activePolls);
      
      // Set submitted polls for the "Submitted Polls" section
      const activeSubmittedPolls = submittedPollsList.filter(poll => poll.status === 'ACTIVE');
      setSubmittedPolls(activeSubmittedPolls);
    } catch (err) {
      console.error('Failed to load polls:', err);
    }
  };

  const loadSurveys = async () => {
    try {
      const [surveysList, submittedSurveysList] = await Promise.all([
        surveyApi.getAllSurveys('ACTIVE'), // Fetch only ACTIVE surveys from backend
        surveyApi.getSubmittedSurveys()
      ]);
    
      // Filter out surveys that user has already submitted using backend flag
      const activeSurveys = surveysList.filter(survey => survey.submittedByMe !== true);
      
      setSurveys(activeSurveys);
      
      // Set submitted surveys for the "Submitted Surveys" section
      const activeSubmittedSurveys = submittedSurveysList.filter(survey => survey.status === 'ACTIVE');
      setSubmittedSurveys(activeSubmittedSurveys);
    } catch (err) {
      console.error('Failed to load surveys:', err);
    }
  };

  const handleSurveySubmitted = () => {
    // Reload both active and submitted surveys after submission
    loadSurveys();
  };

  const handlePollSubmitted = () => {
    // Reload both active and submitted polls after voting
    loadPolls();
  };

  if (loading) {
    return <LoadingOverlay />;
  }

  if (error) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-red-500 text-center">
          <h2 className="text-2xl font-bold mb-2">Error</h2>
          <p>{error}</p>
          <button
            onClick={loadAnnouncements}
            className="mt-4 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
            Welcome Back! 👋
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Stay updated with the latest news, participate in polls, and share your feedback
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-6">
            <AnnouncementsCarousel announcements={announcements} />
          </div>

          <div className="space-y-6">
            <PollsList polls={polls} onPollSubmitted={handlePollSubmitted} />
            <SubmittedPollsSection submittedPolls={submittedPolls} />
          </div>

          <div className="space-y-6">
            <SurveysSection surveys={surveys} onSurveySubmitted={handleSurveySubmitted} />
            <SubmittedSurveysSection submittedSurveys={submittedSurveys} />
          </div>
        </div>
      </div>
    </div>
  );
}
