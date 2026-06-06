'use client';

import { useState, useEffect } from 'react';
import { Poll, SubmittedPoll, pollApi } from '@/lib/pollAndSurveyApi';
import PollModal from './PollModal';
import Toast from '@/components/Toast';

interface SubmittedPollsSectionProps {
  submittedPolls: SubmittedPoll[];
}

export default function SubmittedPollsSection({ submittedPolls = [] }: SubmittedPollsSectionProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [selectedPoll, setSelectedPoll] = useState<Poll | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({
    show: false,
    message: '',
    type: 'success',
  });

  useEffect(() => {
    if (!submittedPolls || submittedPolls.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % submittedPolls.length);
    }, 10000);

    return () => clearInterval(interval);
  }, [submittedPolls.length]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % submittedPolls.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + submittedPolls.length) % submittedPolls.length);
  };

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };

  const handlePollClick = async (poll: SubmittedPoll) => {
    try {
      // Fetch full poll details including questions
      const pollDetails = await pollApi.getPollDetails(poll.id);
      setSelectedPoll(pollDetails as Poll);
      setIsModalOpen(true);
    } catch (error) {
      console.error('Error fetching poll details:', error);
      setToast({
        show: true,
        message: 'Failed to load poll details',
        type: 'error',
      });
    }
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedPoll(null);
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
          ✅ Submitted Polls
          <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
            ({submittedPolls.length})
          </span>
        </h3>
        {submittedPolls.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-5xl mb-3">🗳️</div>
            <p className="text-gray-500 dark:text-gray-400">No submitted polls yet</p>
            <p className="text-sm text-gray-400 dark:text-gray-500 mt-2">Vote on active polls to see them here!</p>
          </div>
        ) : (
          <div className="relative">
            <div className="overflow-hidden rounded-lg">
              <div
                className="flex transition-transform duration-500 ease-out"
                style={{ transform: `translateX(-${currentSlide * 100}%)` }}
              >
                {submittedPolls.map((poll) => (
                  <div key={poll.id} className="w-full flex-shrink-0">
                    <div 
                      className="bg-gradient-to-br from-blue-50 to-green-50 dark:from-blue-900/20 dark:to-green-900/20 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer border-2 border-blue-200 dark:border-blue-700"
                      onClick={() => handlePollClick(poll)}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-semibold text-gray-900 dark:text-white flex-1">
                          {poll.title}
                        </h4>
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 rounded-full text-xs font-semibold ml-2">
                          Voted
                        </span>
                      </div>
                      {poll.description && (
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                          {poll.description}
                        </p>
                      )}
                      <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 pt-2 border-t border-blue-200 dark:border-blue-700">
                        <span className="flex items-center gap-1">
                          ✓ Voted
                        </span>
                        <span className="flex items-center gap-1">
                          ⏰ Ends {formatDate(poll.endAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {submittedPolls.length > 1 && (
              <>
                <button
                  onClick={prevSlide}
                  className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-3 bg-white dark:bg-gray-700 rounded-full p-2 shadow-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
                  aria-label="Previous poll"
                >
                  <svg className="w-5 h-5 text-gray-600 dark:text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                
                <button
                  onClick={nextSlide}
                  className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-3 bg-white dark:bg-gray-700 rounded-full p-2 shadow-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
                  aria-label="Next poll"
                >
                  <svg className="w-5 h-5 text-gray-600 dark:text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>

                <div className="flex justify-center gap-2 mt-4">
                  {submittedPolls.map((_, index) => (
                    <button
                      key={index}
                      onClick={() => goToSlide(index)}
                      className={`h-2 rounded-full transition-all duration-300 ${
                        index === currentSlide
                          ? 'w-8 bg-blue-500'
                          : 'w-2 bg-gray-300 dark:bg-gray-600 hover:bg-gray-400 dark:hover:bg-gray-500'
                      }`}
                      aria-label={`Go to poll ${index + 1}`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {selectedPoll && (
        <PollModal
          poll={selectedPoll}
          isOpen={isModalOpen}
          onClose={handleModalClose}
          isReadOnly={true}
          pollId={selectedPoll.id}
        />
      )}
    </>
  );
}
