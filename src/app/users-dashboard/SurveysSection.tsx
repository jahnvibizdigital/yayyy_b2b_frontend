'use client';

import { useState, useEffect } from 'react';
import { Survey, surveyApi } from '@/lib/pollAndSurveyApi';
import SurveyModal from './SurveyModal';
import Toast from '@/components/Toast';

interface SurveysSectionProps {
  surveys: Survey[];
  onSurveySubmitted?: () => void;
}

export default function SurveysSection({ surveys = [], onSurveySubmitted }: SurveysSectionProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [selectedSurvey, setSelectedSurvey] = useState<Survey | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({
    show: false,
    message: '',
    type: 'success',
  });

  useEffect(() => {
    if (!surveys || surveys.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % surveys.length);
    }, 10000);

    return () => clearInterval(interval);
  }, [surveys.length]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % surveys.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + surveys.length) % surveys.length);
  };

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };

  const handleSurveyClick = async (survey: Survey) => {
    // If questions are not loaded, fetch the full details
    if (!survey.questions || survey.questions.length === 0) {
      try {
        const fullDetails = await surveyApi.getSurveyDetails(survey.id);
        setSelectedSurvey(fullDetails as Survey);
      } catch (error) {
        console.error('Failed to fetch survey details:', error);
        setToast({
          show: true,
          message: 'Failed to load survey details. Please try again.',
          type: 'error',
        });
        return;
      }
    } else {
      setSelectedSurvey(survey);
    }
    setIsModalOpen(true);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedSurvey(null);
  };

  const handleSurveySubmit = async (surveyId: number, responses: Record<number, any>, questions: any[]) => {
    try {
      await surveyApi.submitSurvey(surveyId, responses, questions);
      
      setToast({ show: true, message: 'Survey submitted successfully!', type: 'success' });
      handleModalClose();
      
      // Refresh both active and submitted surveys list
      if (onSurveySubmitted) {
        onSurveySubmitted();
      }
    } catch (error) {
      console.error('Error submitting survey:', error);
      setToast({
        show: true,
        message: error instanceof Error ? error.message : 'Failed to submit survey. Please try again.',
        type: 'error',
      });
    }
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
          📋 Active Surveys
          <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
            ({surveys.length})
          </span>
        </h3>
        {surveys.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-5xl mb-3">📝</div>
            <p className="text-gray-500 dark:text-gray-400">No active surveys</p>
            <p className="text-sm text-gray-400 dark:text-gray-500 mt-2">Check back soon!</p>
          </div>
        ) : (
          <div className="relative">
            <div className="overflow-hidden rounded-lg">
              <div
                className="flex transition-transform duration-500 ease-out"
                style={{ transform: `translateX(-${currentSlide * 100}%)` }}
              >
                {surveys.map((survey) => (
                  <div key={survey.id} className="w-full flex-shrink-0">
                    <div 
                      className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                      onClick={() => handleSurveyClick(survey)}
                    >
                      <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                        {survey.title}
                      </h4>
                      {survey.description && (
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                          {survey.description}
                        </p>
                      )}
                      {survey.questions && survey.questions.length > 0 && (
                        <div className="mb-2">
                          <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                            {survey.questions.length} question{survey.questions.length > 1 ? 's' : ''}
                          </p>
                        </div>
                      )}
                      <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 pt-2 border-t border-gray-200 dark:border-gray-600">
                        <span className="flex items-center gap-1">
                          ⏰ Ends {formatDate(survey.endAt)}
                        </span>
                        <span className="px-2 py-1 bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 rounded-full text-xs font-semibold">
                          {survey.status}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {surveys.length > 1 && (
              <>
                <button
                  onClick={prevSlide}
                  className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-2 bg-white dark:bg-gray-600 rounded-full p-2 shadow-lg hover:bg-gray-100 dark:hover:bg-gray-500 transition-colors z-10"
                  aria-label="Previous survey"
                >
                  <svg
                    className="w-5 h-5 text-gray-600 dark:text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>

                <button
                  onClick={nextSlide}
                  className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-2 bg-white dark:bg-gray-600 rounded-full p-2 shadow-lg hover:bg-gray-100 dark:hover:bg-gray-500 transition-colors z-10"
                  aria-label="Next survey"
                >
                  <svg
                    className="w-5 h-5 text-gray-600 dark:text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>

                <div className="flex justify-center gap-2 mt-4">
                  {surveys.map((_, index) => (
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
          onSubmit={handleSurveySubmit}
        />
      )}
    </>
  );
}
