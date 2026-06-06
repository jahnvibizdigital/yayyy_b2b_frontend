'use client';

import { useState, useEffect } from 'react';
import { Survey, SubmittedSurvey, surveyApi } from '@/lib/pollAndSurveyApi';
import SurveyModal from './SurveyModal';
import Toast from '@/components/Toast';

interface SubmittedSurveysSectionProps {
  submittedSurveys: SubmittedSurvey[];
}

export default function SubmittedSurveysSection({ submittedSurveys = [] }: SubmittedSurveysSectionProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [selectedSurvey, setSelectedSurvey] = useState<Survey | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({
    show: false,
    message: '',
    type: 'success',
  });

  useEffect(() => {
    if (!submittedSurveys || submittedSurveys.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % submittedSurveys.length);
    }, 10000);

    return () => clearInterval(interval);
  }, [submittedSurveys.length]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % submittedSurveys.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + submittedSurveys.length) % submittedSurveys.length);
  };

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };

  const handleSurveyClick = async (survey: SubmittedSurvey) => {
    try {
      // Fetch full survey details including questions
      const surveyDetails = await surveyApi.getSurveyDetails(survey.id);
      setSelectedSurvey(surveyDetails as Survey);
      setIsModalOpen(true);
    } catch (error) {
      console.error('Error fetching survey details:', error);
      setToast({
        show: true,
        message: 'Failed to load survey details',
        type: 'error',
      });
    }
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedSurvey(null);
  };

  return (
    <>
      <Toast
        show={toast.show}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ ...toast, show: false })}
      />
      
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          ✅ Submitted Surveys
          <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
            ({submittedSurveys.length})
          </span>
        </h3>
        {submittedSurveys.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-5xl mb-3">📝</div>
            <p className="text-gray-500 dark:text-gray-400">No submitted surveys yet</p>
            <p className="text-sm text-gray-400 dark:text-gray-500 mt-2">Complete active surveys to see them here!</p>
          </div>
        ) : (
          <div className="relative">
            <div className="overflow-hidden rounded-lg">
              <div
                className="flex transition-transform duration-500 ease-out"
                style={{ transform: `translateX(-${currentSlide * 100}%)` }}
              >
                {submittedSurveys.map((survey) => (
                  <div key={survey.id} className="w-full flex-shrink-0">
                    <div 
                      className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer border border-green-200 dark:border-green-800"
                      onClick={() => handleSurveyClick(survey)}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <h4 className="text-lg font-semibold text-gray-900 dark:text-white line-clamp-2 flex-1">
                          {survey.title}
                        </h4>
                        <span className="ml-2 px-2 py-1 bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 rounded-full text-xs font-semibold whitespace-nowrap">
                          Completed
                        </span>
                      </div>
                      
                      {survey.description && (
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-3 line-clamp-2">
                          {survey.description}
                        </p>
                      )}
                      
                      <div className="flex flex-col gap-2 text-xs text-gray-500 dark:text-gray-400">
                        <div className="flex items-center gap-1">
                          <span>✓</span>
                          <span>Submitted</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span>🏁</span>
                          <span>Period: {formatDate(survey.startAt)} - {formatDate(survey.endAt)}</span>
                        </div>
                      </div>
                      
                      <div className="mt-3 pt-3 border-t border-green-200 dark:border-green-800">
                        <button className="text-sm text-green-600 dark:text-green-400 hover:text-green-700 dark:hover:text-green-300 font-medium flex items-center gap-1">
                          <span>👁️</span>
                          <span>View Your Response</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {submittedSurveys.length > 1 && (
              <>
                <button
                  onClick={prevSlide}
                  className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-3 bg-white dark:bg-gray-700 rounded-full p-2 shadow-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
                  aria-label="Previous survey"
                >
                  <svg className="w-5 h-5 text-gray-600 dark:text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                
                <button
                  onClick={nextSlide}
                  className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-3 bg-white dark:bg-gray-700 rounded-full p-2 shadow-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
                  aria-label="Next survey"
                >
                  <svg className="w-5 h-5 text-gray-600 dark:text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>

                <div className="flex justify-center gap-2 mt-4">
                  {submittedSurveys.map((_, index) => (
                    <button
                      key={index}
                      onClick={() => goToSlide(index)}
                      className={`h-2 rounded-full transition-all duration-300 ${
                        index === currentSlide
                          ? 'w-8 bg-green-500'
                          : 'w-2 bg-gray-300 dark:bg-gray-600 hover:bg-gray-400 dark:hover:bg-gray-500'
                      }`}
                      aria-label={`Go to survey ${index + 1}`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {selectedSurvey && (
        <SurveyModal
          survey={selectedSurvey}
          isOpen={isModalOpen}
          onClose={handleModalClose}
          isReadOnly={true}
          surveyId={selectedSurvey.id}
        />
      )}
    </>
  );
}
