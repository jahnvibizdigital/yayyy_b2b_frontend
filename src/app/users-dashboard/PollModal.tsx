'use client';

import { useState, useEffect } from 'react';
import { Poll, pollApi } from '@/lib/pollAndSurveyApi';

interface PollModalProps {
  poll: Poll;
  isOpen: boolean;
  onClose: () => void;
  onSubmit?: (pollId: number, responses: Record<number, string>) => Promise<void>;
  isReadOnly?: boolean;
  pollId?: number;
}

export default function PollModal({ poll, isOpen, onClose, onSubmit, isReadOnly = false, pollId }: PollModalProps) {
  const [responses, setResponses] = useState<Record<number, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && isReadOnly && pollId) {
      loadUserResponses();
    } else if (!isOpen) {
      // Reset responses when modal closes
      setResponses({});
    }
  }, [isOpen, isReadOnly, pollId]);

  const loadUserResponses = async () => {
    if (!pollId) {
      return;
    }
    
    try {
      setLoading(true);
      const userResponse = await pollApi.getUserPollResponse(pollId);
      
      if (!userResponse) {
        return;
      }
      
      // Convert response data to the format expected by the modal
      const formattedResponses: Record<number, string> = {};
      
      // Check if response has 'answer' (singular) or 'answers' (plural)
      if (userResponse.answer) {
        const answer = userResponse.answer;
        
        // Check for selectedOptionId (polls) or optionId (surveys)
        const optionId = answer.selectedOptionId || answer.optionId;
        
        if (optionId !== undefined && optionId !== null) {
          // MCQ - single option
          formattedResponses[answer.questionId] = String(optionId);
        } else if (answer.value !== undefined && answer.value !== null) {
          // TEXT or RATING
          formattedResponses[answer.questionId] = answer.value;
        }
      } else if (userResponse.answers) {
        userResponse.answers.forEach(answer => {
          const optionId = answer.selectedOptionId || answer.optionId;
          
          if (optionId !== undefined && optionId !== null) {
            // MCQ - single option
            formattedResponses[answer.questionId] = String(optionId);
          } else if (answer.value !== undefined && answer.value !== null) {
            // TEXT or RATING
            formattedResponses[answer.questionId] = answer.value;
          }
        });
      }
      
      setResponses(formattedResponses);
    } catch (error) {
      console.error('Error loading user poll responses:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const handleOptionChange = (questionId: number, optionId: string) => {
    setResponses(prev => ({
      ...prev,
      [questionId]: optionId
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isReadOnly || !onSubmit) return;
    
    // Validate all questions are answered
    const allAnswered = poll.questions?.every(q => responses[q.id]) ?? false;
    if (!allAnswered) {
      alert('Please answer all questions');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(poll.id, responses);
      onClose();
      setResponses({});
    } catch (error) {
      console.error('Failed to submit poll:', error);
      alert('Failed to submit poll. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                  {poll.title}
                </h2>
                {isReadOnly && (
                  <span className="px-3 py-1 bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 rounded-full font-semibold text-sm">
                    View Only
                  </span>
                )}
              </div>
              {poll.description && (
                <p className="text-gray-600 dark:text-gray-400 text-sm">
                  {poll.description}
                </p>
              )}
              <div className="flex items-center gap-4 mt-3 text-xs text-gray-500 dark:text-gray-400">
                <span className="flex items-center gap-1">
                  📅 Ends: {formatDate(poll.endAt)}
                </span>
                <span className="px-2 py-1 bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 rounded-full font-semibold">
                  {poll.status}
                </span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="ml-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
              aria-label="Close modal"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="text-center">
              <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600 dark:text-gray-400">Loading your response...</p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
            <div className="p-6 space-y-6">
              {isReadOnly && (
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-4">
                  <p className="text-sm text-blue-800 dark:text-blue-200 flex items-center gap-2">
                    <span>ℹ️</span>
                    <span>You have already voted in this poll. Below is your recorded response.</span>
                  </p>
                </div>
              )}
            {poll.questions?.map((question, qIndex) => (
              <div key={question.id} className="space-y-3">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {qIndex + 1}. {question.questionText}
                  {!isReadOnly && <span className="text-red-500 ml-1">*</span>}
                </h3>

                {question.responseType === 'MCQ' && (
                  <div className="space-y-2">
                    {question.options.map((option) => (
                      <label
                        key={option.id}
                        className={`flex items-center p-3 border border-gray-200 dark:border-gray-600 rounded-lg transition-colors ${
                          !isReadOnly ? 'hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer' : 'cursor-not-allowed opacity-75'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`question-${question.id}`}
                          value={option.id}
                          checked={responses[question.id] === String(option.id)}
                          onChange={(e) => handleOptionChange(question.id, e.target.value)}
                          className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                          disabled={isReadOnly}
                        />
                        <span className="ml-3 text-gray-700 dark:text-gray-300">
                          {option.value}
                        </span>
                      </label>
                    ))}
                  </div>
                )}

                {question.responseType === 'TEXT' && (
                  <textarea
                    value={responses[question.id] || ''}
                    onChange={(e) => handleOptionChange(question.id, e.target.value)}
                    className="w-full p-3 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white disabled:opacity-75 disabled:cursor-not-allowed"
                    rows={4}
                    placeholder={isReadOnly ? '' : 'Type your answer here...'}
                    disabled={isReadOnly}
                  />
                )}

                {question.responseType === 'RATING' && question.ratingScaleMax && (
                  <div className="flex gap-2 flex-wrap">
                    {Array.from({ length: question.ratingScaleMax }, (_, i) => i + 1).map((rating) => (
                      <button
                        key={rating}
                        type="button"
                        onClick={() => !isReadOnly && handleOptionChange(question.id, String(rating))}
                        className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                          responses[question.id] === String(rating)
                            ? 'bg-blue-500 text-white'
                            : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                        } ${isReadOnly ? 'cursor-not-allowed opacity-75' : ''}`}
                        disabled={isReadOnly}
                      >
                        {rating}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="p-6 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
            <div className="flex gap-3 justify-end">
              {isReadOnly ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-semibold"
                >
                  Close
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-6 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors font-semibold"
                    disabled={isSubmitting}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Submitting...' : 'Submit Poll'}
                  </button>
                </>
              )}
            </div>
          </div>
        </form>
        )}
      </div>
    </div>
  );
}
