'use client';

import { useState, useEffect } from 'react';
import { pollApi, Poll } from '@/lib/pollAndSurveyApi';

export default function PollsPage() {
  const [polls, setPolls] = useState<Poll[]>([]);
  const [filteredPolls, setFilteredPolls] = useState<Poll[]>([]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'COMPLETED'>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isResultsModalOpen, setIsResultsModalOpen] = useState(false);
  const [pollToDelete, setPollToDelete] = useState<Poll | null>(null);
  const [selectedPollResults, setSelectedPollResults] = useState<any>(null);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    startAt: '',
    endAt: '',
    questionText: '',
    options: ['', '']
  });
  const [loading, setLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    fetchPolls();
  }, []);

  useEffect(() => {
    // Filter polls based on status filter
    if (statusFilter === 'ALL') {
      setFilteredPolls(polls);
    } else {
      setFilteredPolls(polls.filter(poll => poll.status === statusFilter));
    }
  }, [polls, statusFilter]);

  const fetchPolls = async () => {
    try {
      setFetchLoading(true);
      const data = await pollApi.getAllPolls();
      setPolls(data);
    } catch (err) {
      console.error('Error fetching polls:', err);
    } finally {
      setFetchLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }).replace(/\//g, '-');
  };

  const formatDisplayDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const handleAddOption = () => {
    if (formData.options.length < 6) {
      setFormData({ ...formData, options: [...formData.options, ''] });
    } else {
      setError('Poll cannot have more than 6 options');
    }
  };

  const handleRemoveOption = (index: number) => {
    if (formData.options.length > 2) {
      const newOptions = formData.options.filter((_, i) => i !== index);
      setFormData({ ...formData, options: newOptions });
    }
  };

  const handleOptionChange = (index: number, value: string) => {
    const newOptions = [...formData.options];
    newOptions[index] = value;
    setFormData({ ...formData, options: newOptions });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Validation
    if (formData.options.filter(opt => opt.trim()).length < 2) {
      setError('Please provide at least 2 options');
      return;
    }

    setLoading(true);

    try {
      await pollApi.createPoll({
        title: formData.title,
        description: formData.description,
        startAt: formatDate(formData.startAt),
        endAt: formatDate(formData.endAt),
        targetAudience: 'ALL',
        question: {
          questionText: formData.questionText,
          options: formData.options.filter(opt => opt.trim())
        }
      });

      setSuccess('Poll created successfully!');
      // Reset form
      setFormData({
        title: '',
        description: '',
        startAt: '',
        endAt: '',
        questionText: '',
        options: ['', '']
      });
      
      // Close modal and refresh polls
      setTimeout(() => {
        setIsModalOpen(false);
        setSuccess('');
        fetchPolls();
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (poll: Poll) => {
    setPollToDelete(poll);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!pollToDelete) return;

    setDeleteLoading(true);
    setError('');

    try {
      await pollApi.archivePoll(pollToDelete.id);
      setSuccess('Poll deleted successfully!');
      
      // Remove from local state
      setPolls(polls.filter(p => p.id !== pollToDelete.id));
      
      setTimeout(() => {
        setIsDeleteModalOpen(false);
        setPollToDelete(null);
        setSuccess('');
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete poll');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleDeleteCancel = () => {
    setIsDeleteModalOpen(false);
    setPollToDelete(null);
    setError('');
  };

  const handleViewResults = async (pollId: number) => {
    setIsResultsModalOpen(true);
    setResultsLoading(true);
    setError('');

    try {
      const results = await pollApi.getPollResults(pollId);
      setSelectedPollResults(results);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch results');
    } finally {
      setResultsLoading(false);
    }
  };

  const handleCloseResults = () => {
    setIsResultsModalOpen(false);
    setSelectedPollResults(null);
    setError('');
  };

  return (
    <div className="container mx-auto p-6 min-h-screen bg-gray-50">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Polls Dashboard
          </h1>
          <p className="text-gray-600 mt-1">Create and manage polls for your community</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
        >
          Create Poll
        </button>
      </div>

      {/* Status Filter */}
      <div className="mb-6 bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="flex items-center gap-4">
          <label className="text-sm font-medium text-gray-700">Filter by Status:</label>
          <div className="flex gap-2">
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                statusFilter === 'ALL'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              All ({polls.length})
            </button>
            <button
              onClick={() => setStatusFilter('ACTIVE')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                statusFilter === 'ACTIVE'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Active ({polls.filter(p => p.status === 'ACTIVE').length})
            </button>
            <button
              onClick={() => setStatusFilter('COMPLETED')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                statusFilter === 'COMPLETED'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Completed ({polls.filter(p => p.status === 'COMPLETED').length})
            </button>
          </div>
        </div>
      </div>

      {fetchLoading ? (
        <div className="text-center py-16">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading polls...</p>
        </div>
      ) : filteredPolls.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-lg shadow-sm border border-gray-200">
          <p className="text-xl text-gray-700 font-medium mb-2">
            {polls.length === 0 ? 'No polls yet' : `No ${statusFilter.toLowerCase()} polls`}
          </p>
          <p className="text-gray-500 mb-6">
            {polls.length === 0 ? 'Create your first poll to get started' : 'Try selecting a different filter'}
          </p>
          {polls.length === 0 && (
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              Create Poll
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredPolls.map((poll) => (
            <div 
              key={poll.id} 
              className="bg-white rounded-lg p-6 shadow-sm border border-gray-200 hover:shadow-md hover:border-blue-300 transition-all"
            >
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-lg font-semibold text-gray-900 flex-1 pr-2">
                  {poll.title}
                </h3>
                <div className="flex items-center gap-2">
                  <span className={`px-3 py-1 text-xs font-medium rounded-full whitespace-nowrap ${
                    poll.status === 'ACTIVE' 
                      ? 'bg-blue-100 text-blue-700' 
                      : 'bg-gray-100 text-gray-600'
                  }`}>
                    {poll.status}
                  </span>
                  <button
                    onClick={() => handleDeleteClick(poll)}
                    className="w-8 h-8 flex items-center justify-center text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete poll"
                  >
                    🗑️
                  </button>
                </div>
              </div>

              <div className="space-y-2 mb-4 text-sm text-gray-600">
                <div className="flex justify-between">
                  <span>Start Date:</span>
                  <span className="font-medium text-gray-900">{formatDisplayDate(poll.startAt)}</span>
                </div>
                <div className="flex justify-between">
                  <span>End Date:</span>
                  <span className="font-medium text-gray-900">{formatDisplayDate(poll.endAt)}</span>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-200">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-gray-600">Total Votes</span>
                  <span className="text-2xl font-bold text-blue-600">
                    {poll.totalVotes}
                  </span>
                </div>
                <button
                  onClick={() => handleViewResults(poll.id)}
                  className="w-full py-2.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors font-medium flex items-center justify-center gap-2"
                >
                  📊 View Results
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-600 px-6 py-5 flex justify-between items-center rounded-t-2xl">
              <div className="flex items-center gap-3">
                <span className="text-3xl">📊</span>
                <h2 className="text-2xl font-bold text-white">Create New Poll</h2>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-white hover:bg-white/20 rounded-full w-8 h-8 flex items-center justify-center transition-all text-2xl"
                title="Close"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-semibold mb-2 text-gray-700 flex items-center gap-2">
                  <span>📝</span> Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full p-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:outline-none transition-colors"
                  placeholder="Enter poll title"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2 text-gray-700 flex items-center gap-2">
                  <span>💬</span> Description *
                </label>
                <textarea
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full p-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:outline-none transition-colors"
                  rows={3}
                  placeholder="Describe your poll"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-2 text-gray-700 flex items-center gap-2">
                    <span>📅</span> Start Date *
                  </label>
                  <input
                    type="date"
                    required
                    min={today}
                    value={formData.startAt}
                    onChange={(e) => setFormData({ ...formData, startAt: e.target.value })}
                    className="w-full p-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:outline-none transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2 text-gray-700 flex items-center gap-2">
                    <span>🏁</span> End Date *
                  </label>
                  <input
                    type="date"
                    required
                    min={formData.startAt || today}
                    value={formData.endAt}
                    onChange={(e) => setFormData({ ...formData, endAt: e.target.value })}
                    className="w-full p-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2 text-gray-700 flex items-center gap-2">
                  <span>❓</span> Question *
                </label>
                <input
                  type="text"
                  required
                  value={formData.questionText}
                  onChange={(e) => setFormData({ ...formData, questionText: e.target.value })}
                  className="w-full p-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:outline-none transition-colors"
                  placeholder="e.g., Choose your leader"
                />
              </div>

              <div className="bg-gray-50 p-4 rounded-xl">
                <label className="block text-sm font-semibold mb-3 text-gray-700 flex items-center gap-2">
                  <span>🎯</span> Options (Max 6) *
                </label>
                <div className="space-y-2">
                  {formData.options.map((option, index) => (
                    <div key={index} className="flex gap-2">
                      <div className="flex-1 relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-medium">
                          {index + 1}.
                        </span>
                        <input
                          type="text"
                          required
                          value={option}
                          onChange={(e) => handleOptionChange(index, e.target.value)}
                          className="w-full pl-10 pr-3 py-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:outline-none transition-colors bg-white"
                          placeholder={`Option ${index + 1}`}
                        />
                      </div>
                      {formData.options.length > 2 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveOption(index)}
                          className="w-12 h-12 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors flex items-center justify-center text-xl shadow-sm hover:shadow-md font-bold"
                          title="Remove option"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                {formData.options.length < 6 && (
                  <button
                    type="button"
                    onClick={handleAddOption}
                    className="mt-3 w-50 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center justify-center gap-2 font-medium shadow-sm hover:shadow-md"
                  >
                    + Add Option
                  </button>
                )}
              </div>

              {error && (
                <div className="p-4 bg-red-50 border-l-4 border-red-500 text-red-700 rounded-lg flex items-start gap-3">
                  <span className="text-xl">⚠️</span>
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="p-4 bg-green-50 border-l-4 border-green-500 text-green-700 rounded-lg flex items-start gap-3">
                  <span className="text-xl">✅</span>
                  <span>{success}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg hover:from-green-600 hover:to-emerald-700 disabled:from-gray-400 disabled:to-gray-400 transition-all font-semibold text-lg shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <span className="animate-spin">⏳</span>
                    Creating Poll...
                  </>
                ) : (
                  <>
                    <span>🚀</span>
                    Create Poll
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {isDeleteModalOpen && pollToDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl">
            <div className="bg-gradient-to-r from-red-500 to-red-600 px-6 py-5 rounded-t-2xl">
              <div className="flex items-center gap-3">
                <span className="text-3xl">⚠️</span>
                <h2 className="text-2xl font-bold text-white">Delete Poll</h2>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-gray-700">
                Are you sure you want to delete <span className="font-semibold">"{pollToDelete.title}"</span>? This action cannot be undone.
              </p>

              {error && (
                <div className="p-4 bg-red-50 border-l-4 border-red-500 text-red-700 rounded-lg flex items-start gap-3">
                  <span className="text-xl">⚠️</span>
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="p-4 bg-green-50 border-l-4 border-green-500 text-green-700 rounded-lg flex items-start gap-3">
                  <span className="text-xl">✅</span>
                  <span>{success}</span>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button
                  onClick={handleDeleteCancel}
                  disabled={deleteLoading}
                  className="flex-1 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 disabled:opacity-50 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteConfirm}
                  disabled={deleteLoading}
                  className="flex-1 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-gray-400 transition-colors font-medium flex items-center justify-center gap-2"
                >
                  {deleteLoading ? (
                    <>
                      <span className="animate-spin">⏳</span>
                      Deleting...
                    </>
                  ) : (
                    'Delete'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isResultsModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-600 px-6 py-5 flex justify-between items-center rounded-t-2xl">
              <div className="flex items-center gap-3">
                <span className="text-3xl">📊</span>
                <h2 className="text-2xl font-bold text-white">Poll Results</h2>
              </div>
              <button
                onClick={handleCloseResults}
                className="text-white hover:bg-white/20 rounded-full w-8 h-8 flex items-center justify-center transition-all text-2xl"
                title="Close"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-6">
              {resultsLoading ? (
                <div className="text-center py-16">
                  <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-gray-600">Loading results...</p>
                </div>
              ) : error ? (
                <div className="p-4 bg-red-50 border-l-4 border-red-500 text-red-700 rounded-lg flex items-start gap-3">
                  <span className="text-xl">⚠️</span>
                  <span>{error}</span>
                </div>
              ) : selectedPollResults ? (
                <>
                  <div className="bg-gradient-to-r from-blue-50 to-blue-50 p-6 rounded-xl">
                    <h3 className="text-2xl font-bold text-gray-900 mb-4">
                      {selectedPollResults.title}
                    </h3>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="bg-white p-4 rounded-lg shadow-sm">
                        <p className="text-sm text-gray-600 mb-1">Total Recipients</p>
                        <p className="text-3xl font-bold text-blue-600">
                          {selectedPollResults.totalRecipients}
                        </p>
                      </div>
                      <div className="bg-white p-4 rounded-lg shadow-sm">
                        <p className="text-sm text-gray-600 mb-1">Responses Received</p>
                        <p className="text-3xl font-bold text-green-600">
                          {selectedPollResults.responsesReceived}
                        </p>
                      </div>
                      <div className="bg-white p-4 rounded-lg shadow-sm">
                        <p className="text-sm text-gray-600 mb-1">Response Rate</p>
                        <p className="text-3xl font-bold text-blue-600">
                          {selectedPollResults.responseRate}
                        </p>
                      </div>
                    </div>
                  </div>

                  {selectedPollResults.questions.map((question: any) => (
                    <div key={question.questionId} className="bg-gray-50 p-6 rounded-xl">
                      <h4 className="text-lg font-semibold text-gray-900 mb-4">
                        {question.text}
                      </h4>

                      {question.responseType === 'MCQ' && question.mcqResults && (
                        <div className="space-y-3">
                          {question.mcqResults.map((result: any, index: number) => (
                            <div key={index} className="bg-white p-4 rounded-lg">
                              <div className="flex justify-between items-center mb-2">
                                <span className="font-medium text-gray-700">
                                  {result.option}
                                </span>
                                <div className="flex items-center gap-3">
                                  <span className="text-sm text-gray-600">
                                    {result.count} votes
                                  </span>
                                  <span className="font-bold text-blue-600">
                                    {result.percentage}
                                  </span>
                                </div>
                              </div>
                              <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                                <div
                                  className="bg-gradient-to-r from-blue-500 to-blue-600 h-full rounded-full transition-all duration-500"
                                  style={{ width: result.percentage }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {question.responseType === 'RATING' && question.ratingDistribution && (
                        <div className="space-y-4">
                          <div className="bg-white p-4 rounded-lg text-center">
                            <p className="text-sm text-gray-600 mb-2">Average Rating</p>
                            <p className="text-4xl font-bold text-yellow-500">
                              ⭐ {question.averageRating}
                            </p>
                          </div>
                          <div className="space-y-2">
                            {Object.entries(question.ratingDistribution).map(([rating, count]: [string, any]) => (
                              <div key={rating} className="bg-white p-3 rounded-lg">
                                <div className="flex justify-between items-center mb-2">
                                  <span className="font-medium text-gray-700">
                                    {rating} ⭐
                                  </span>
                                  <span className="text-sm text-gray-600">
                                    {count} responses
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
