'use client';

import { useState, useEffect } from 'react';
import { surveyApi, Survey, SurveyQuestion } from '@/lib/pollAndSurveyApi';

export default function SurveysPage() {
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [filteredSurveys, setFilteredSurveys] = useState<Survey[]>([]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'COMPLETED'>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isResultsModalOpen, setIsResultsModalOpen] = useState(false);
  const [surveyToDelete, setSurveyToDelete] = useState<Survey | null>(null);
  const [selectedSurveyResults, setSelectedSurveyResults] = useState<any>(null);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    startAt: '',
    endAt: '',
  });
  const [questions, setQuestions] = useState<SurveyQuestion[]>([
    { questionText: '', responseType: 'MCQ' as const, options: ['', ''] }
  ]);
  const [loading, setLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    fetchSurveys();
  }, []);

  useEffect(() => {
    // Filter surveys based on status filter
    if (statusFilter === 'ALL') {
      setFilteredSurveys(surveys);
    } else {
      setFilteredSurveys(surveys.filter(survey => survey.status === statusFilter));
    }
  }, [surveys, statusFilter]);

  const fetchSurveys = async () => {
    try {
      setFetchLoading(true);
      const data = await surveyApi.getAllSurveys();
      setSurveys(data);
    } catch (err) {
      console.error('Error fetching surveys:', err);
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

  const handleAddQuestion = () => {
    setQuestions([...questions, { questionText: '', responseType: 'MCQ', options: ['', ''] }]);
  };

  const handleRemoveQuestion = (index: number) => {
    if (questions.length > 1) {
      setQuestions(questions.filter((_, i) => i !== index));
    }
  };

  const handleQuestionChange = (index: number, field: keyof SurveyQuestion, value: any) => {
    const newQuestions = [...questions];
    newQuestions[index] = { ...newQuestions[index], [field]: value };
    
    // When changing to RATING, add ratingScaleMax
    if (field === 'responseType' && value === 'RATING') {
      newQuestions[index].ratingScaleMax = 5;
      delete newQuestions[index].options;
    }
    // When changing to TEXT, remove options and ratingScaleMax
    else if (field === 'responseType' && value === 'TEXT') {
      delete newQuestions[index].options;
      delete newQuestions[index].ratingScaleMax;
    }
    // When changing to MCQ or CHECKBOX, add options
    else if (field === 'responseType' && (value === 'MCQ' || value === 'CHECKBOX')) {
      newQuestions[index].options = ['', ''];
      delete newQuestions[index].ratingScaleMax;
    }
    
    setQuestions(newQuestions);
  };

  const handleAddOption = (questionIndex: number) => {
    const newQuestions = [...questions];
    if (newQuestions[questionIndex].options && newQuestions[questionIndex].options!.length < 6) {
      newQuestions[questionIndex].options = [...(newQuestions[questionIndex].options || []), ''];
      setQuestions(newQuestions);
    } else {
      setError('Cannot have more than 6 options');
    }
  };

  const handleRemoveOption = (questionIndex: number, optionIndex: number) => {
    const newQuestions = [...questions];
    if (newQuestions[questionIndex].options && newQuestions[questionIndex].options!.length > 2) {
      newQuestions[questionIndex].options = newQuestions[questionIndex].options!.filter((_, i) => i !== optionIndex);
      setQuestions(newQuestions);
    }
  };

  const handleOptionChange = (questionIndex: number, optionIndex: number, value: string) => {
    const newQuestions = [...questions];
    newQuestions[questionIndex].options![optionIndex] = value;
    setQuestions(newQuestions);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Validation
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.questionText.trim()) {
        setError(`Question ${i + 1}: Please provide question text`);
        return;
      }
      if ((q.responseType === 'MCQ' || q.responseType === 'CHECKBOX') && 
          (!q.options || q.options.filter(opt => opt.trim()).length < 2)) {
        setError(`Question ${i + 1}: Please provide at least 2 options`);
        return;
      }
    }

    setLoading(true);

    try {
      // Prepare questions for API
      const preparedQuestions = questions.map(q => {
        const question: any = {
          questionText: q.questionText,
          responseType: q.responseType
        };
        
        if (q.responseType === 'MCQ' || q.responseType === 'CHECKBOX') {
          question.options = q.options!.filter(opt => opt.trim());
        } else if (q.responseType === 'RATING') {
          question.ratingScaleMax = q.ratingScaleMax || 5;
        }
        
        return question;
      });

      await surveyApi.createSurvey({
        title: formData.title,
        description: formData.description,
        startAt: formatDate(formData.startAt),
        endAt: formatDate(formData.endAt),
        targetAudience: 'ALL',
        targetTeamIds: [],
        targetDepartmentIds: [],
        questions: preparedQuestions
      });

      setSuccess('Survey created successfully!');
      // Reset form
      setFormData({
        title: '',
        description: '',
        startAt: '',
        endAt: '',
      });
      setQuestions([{ questionText: '', responseType: 'MCQ', options: ['', ''] }]);
      
      // Close modal and refresh surveys
      setTimeout(() => {
        setIsModalOpen(false);
        setSuccess('');
        fetchSurveys();
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (survey: Survey) => {
    setSurveyToDelete(survey);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!surveyToDelete) return;

    setDeleteLoading(true);
    setError('');

    try {
      await surveyApi.archiveSurvey(surveyToDelete.id);
      setSuccess('Survey deleted successfully!');
      
      // Remove from local state
      setSurveys(surveys.filter(s => s.id !== surveyToDelete.id));
      
      setTimeout(() => {
        setIsDeleteModalOpen(false);
        setSurveyToDelete(null);
        setSuccess('');
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete survey');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleDeleteCancel = () => {
    setIsDeleteModalOpen(false);
    setSurveyToDelete(null);
    setError('');
  };

  const handleViewResults = async (surveyId: number) => {
    setIsResultsModalOpen(true);
    setResultsLoading(true);
    setError('');

    try {
      const results = await surveyApi.getSurveyResults(surveyId);
      setSelectedSurveyResults(results);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch results');
    } finally {
      setResultsLoading(false);
    }
  };

  const handleCloseResults = () => {
    setIsResultsModalOpen(false);
    setSelectedSurveyResults(null);
    setError('');
  };

  return (
    <div className="container mx-auto p-6 min-h-screen bg-gray-50">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Surveys Dashboard
          </h1>
          <p className="text-gray-600 mt-1">Create and manage surveys for your community</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
        >
          Create Survey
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
              All ({surveys.length})
            </button>
            <button
              onClick={() => setStatusFilter('ACTIVE')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                statusFilter === 'ACTIVE'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Active ({surveys.filter(s => s.status === 'ACTIVE').length})
            </button>
            <button
              onClick={() => setStatusFilter('COMPLETED')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                statusFilter === 'COMPLETED'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Completed ({surveys.filter(s => s.status === 'COMPLETED').length})
            </button>
          </div>
        </div>
      </div>

      {fetchLoading ? (
        <div className="text-center py-16">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading surveys...</p>
        </div>
      ) : filteredSurveys.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-lg shadow-sm border border-gray-200">
          <p className="text-xl text-gray-700 font-medium mb-2">
            {surveys.length === 0 ? 'No surveys yet' : `No ${statusFilter.toLowerCase()} surveys`}
          </p>
          <p className="text-gray-500 mb-6">
            {surveys.length === 0 ? 'Create your first survey to get started' : 'Try selecting a different filter'}
          </p>
          {surveys.length === 0 && (
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              Create Survey
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredSurveys.map((survey) => (
            <div 
              key={survey.id} 
              className="bg-white rounded-lg p-6 shadow-sm border border-gray-200 hover:shadow-md hover:border-blue-300 transition-all"
            >
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-lg font-semibold text-gray-900 flex-1 pr-2">
                  {survey.title}
                </h3>
                <div className="flex items-center gap-2">
                  <span className={`px-3 py-1 text-xs font-medium rounded-full whitespace-nowrap ${
                    survey.status === 'ACTIVE' 
                      ? 'bg-blue-100 text-blue-700' 
                      : 'bg-gray-100 text-gray-600'
                  }`}>
                    {survey.status}
                  </span>
                  <button
                    onClick={() => handleDeleteClick(survey)}
                    className="w-8 h-8 flex items-center justify-center text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete survey"
                  >
                    🗑️
                  </button>
                </div>
              </div>

              <div className="space-y-2 mb-4 text-sm text-gray-600">
                <div className="flex justify-between">
                  <span>Start Date:</span>
                  <span className="font-medium text-gray-900">{formatDisplayDate(survey.startAt)}</span>
                </div>
                <div className="flex justify-between">
                  <span>End Date:</span>
                  <span className="font-medium text-gray-900">{formatDisplayDate(survey.endAt)}</span>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-200">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-gray-600">Total Responses</span>
                  <span className="text-2xl font-bold text-blue-600">
                    {survey.totalVotes}
                  </span>
                </div>
                <button
                  onClick={() => handleViewResults(survey.id)}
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
            <div className="sticky top-0 z-10 bg-gradient-to-r from-blue-600 to-blue-600 px-6 py-5 flex justify-between items-center rounded-t-2xl">
              <div className="flex items-center gap-3">
                <span className="text-3xl">📋</span>
                <h2 className="text-2xl font-bold text-white">Create New Survey</h2>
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
                  placeholder="Enter survey title"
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
                  placeholder="Describe your survey"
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
                <div className="flex justify-between items-center mb-3">
                  <label className="block text-sm font-semibold text-gray-700 flex items-center gap-2">
                    <span>❓</span> Questions *
                  </label>
                  <button
                    type="button"
                    onClick={handleAddQuestion}
                    className="px-4 py-2 bg-blue-500 text-white text-sm rounded-lg hover:bg-blue-600 transition-colors"
                  >
                    + Add Question
                  </button>
                </div>

                <div className="space-y-4">
                  {questions.map((question, qIndex) => (
                    <div key={qIndex} className="bg-gray-50 p-4 rounded-xl border-2 border-gray-200">
                      <div className="flex justify-between items-center mb-3">
                        <span className="font-semibold text-gray-700">Question {qIndex + 1}</span>
                        {questions.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveQuestion(qIndex)}
                            className="text-red-500 hover:bg-red-50 px-3 py-1 rounded-lg transition-colors text-sm"
                          >
                            Remove
                          </button>
                        )}
                      </div>

                      <div className="space-y-3">
                        <input
                          type="text"
                          required
                          value={question.questionText}
                          onChange={(e) => handleQuestionChange(qIndex, 'questionText', e.target.value)}
                          className="w-full p-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:outline-none transition-colors bg-white"
                          placeholder="Enter question text"
                        />

                        <select
                          value={question.responseType}
                          onChange={(e) => handleQuestionChange(qIndex, 'responseType', e.target.value)}
                          className="w-full p-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:outline-none transition-colors bg-white"
                        >
                          <option value="MCQ">Multiple Choice (Single Select)</option>
                          <option value="CHECKBOX">Multiple Choice (Multi Select)</option>
                          <option value="RATING">Rating Scale</option>
                          <option value="TEXT">Text Response</option>
                        </select>

                        {question.responseType === 'RATING' && (
                          <div>
                            <label className="block text-sm font-medium mb-2 text-gray-600">
                              Rating Scale Max
                            </label>
                            <input
                              type="number"
                              min="1"
                              max="10"
                              value={question.ratingScaleMax || 5}
                              onChange={(e) => handleQuestionChange(qIndex, 'ratingScaleMax', parseInt(e.target.value))}
                              className="w-full p-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:outline-none transition-colors bg-white"
                            />
                          </div>
                        )}

                        {(question.responseType === 'MCQ' || question.responseType === 'CHECKBOX') && (
                          <div className="space-y-2">
                            <label className="block text-sm font-medium text-gray-600">Options (Max 6)</label>
                            {question.options?.map((option, oIndex) => (
                              <div key={oIndex} className="flex gap-2">
                                <div className="flex-1 relative">
                                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-medium">
                                    {oIndex + 1}.
                                  </span>
                                  <input
                                    type="text"
                                    required
                                    value={option}
                                    onChange={(e) => handleOptionChange(qIndex, oIndex, e.target.value)}
                                    className="w-full pl-10 pr-3 py-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:outline-none transition-colors bg-white"
                                    placeholder={`Option ${oIndex + 1}`}
                                  />
                                </div>
                                {question.options && question.options.length > 2 && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveOption(qIndex, oIndex)}
                                    className="w-10 h-10 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors flex items-center justify-center text-lg font-bold"
                                  >
                                    ×
                                  </button>
                                )}
                              </div>
                            ))}
                            {question.options && question.options.length < 6 && (
                              <button
                                type="button"
                                onClick={() => handleAddOption(qIndex)}
                                className="w-full py-2 bg-blue-500 text-white text-sm rounded-lg hover:bg-blue-600 transition-colors"
                              >
                                + Add Option
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {error && (
                <div className="p-4 bg-red-50 border-l-4 border-red-500 text-red-700 rounded-lg flex items-start gap-3">
                  <span className="text-xl">⚠️</span>
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="p-4 bg-blue-50 border-l-4 border-blue-500 text-blue-700 rounded-lg flex items-start gap-3">
                  <span className="text-xl">✅</span>
                  <span>{success}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:from-blue-600 hover:to-blue-700 disabled:from-gray-400 disabled:to-gray-400 transition-all font-semibold text-lg shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <span className="animate-spin">⏳</span>
                    Creating Survey...
                  </>
                ) : (
                  <>
                    <span>🚀</span>
                    Create Survey
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {isDeleteModalOpen && surveyToDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl">
            <div className="bg-gradient-to-r from-red-500 to-red-600 px-6 py-5 rounded-t-2xl">
              <div className="flex items-center gap-3">
                <span className="text-3xl">⚠️</span>
                <h2 className="text-2xl font-bold text-white">Delete Survey</h2>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-gray-700">
                Are you sure you want to delete <span className="font-semibold">"{surveyToDelete.title}"</span>? This action cannot be undone.
              </p>

              {error && (
                <div className="p-4 bg-red-50 border-l-4 border-red-500 text-red-700 rounded-lg flex items-start gap-3">
                  <span className="text-xl">⚠️</span>
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="p-4 bg-blue-50 border-l-4 border-blue-500 text-blue-700 rounded-lg flex items-start gap-3">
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
                <h2 className="text-2xl font-bold text-white">Survey Results</h2>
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
              ) : selectedSurveyResults ? (
                <>
                  <div className="bg-gradient-to-r from-blue-50 to-blue-50 p-6 rounded-xl">
                    <h3 className="text-2xl font-bold text-gray-900 mb-4">
                      {selectedSurveyResults.title}
                    </h3>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="bg-white p-4 rounded-lg shadow-sm">
                        <p className="text-sm text-gray-600 mb-1">Total Recipients</p>
                        <p className="text-3xl font-bold text-blue-600">
                          {selectedSurveyResults.totalRecipients}
                        </p>
                      </div>
                      <div className="bg-white p-4 rounded-lg shadow-sm">
                        <p className="text-sm text-gray-600 mb-1">Responses Received</p>
                        <p className="text-3xl font-bold text-blue-600">
                          {selectedSurveyResults.responsesReceived}
                        </p>
                      </div>
                      <div className="bg-white p-4 rounded-lg shadow-sm">
                        <p className="text-sm text-gray-600 mb-1">Response Rate</p>
                        <p className="text-3xl font-bold text-blue-600">
                          {selectedSurveyResults.responseRate}
                        </p>
                      </div>
                    </div>
                  </div>

                  {selectedSurveyResults.questions.map((question: any) => (
                    <div key={question.questionId} className="bg-gray-50 p-6 rounded-xl">
                      <h4 className="text-lg font-semibold text-gray-900 mb-4">
                        {question.text}
                      </h4>

                      {(question.responseType === 'MCQ' || question.responseType === 'CHECKBOX') && question.mcqResults && (
                        <div className="space-y-3">
                          {question.mcqResults.map((result: any, index: number) => (
                            <div key={index} className="bg-white p-4 rounded-lg">
                              <div className="flex justify-between items-center mb-2">
                                <span className="font-medium text-gray-700">
                                  {result.option}
                                </span>
                                <div className="flex items-center gap-3">
                                  <span className="text-sm text-gray-600">
                                    {result.count} {question.responseType === 'CHECKBOX' ? 'selections' : 'votes'}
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

                      {(question.responseType === 'MCQ' || question.responseType === 'CHECKBOX') && !question.mcqResults && (
                        <div className="bg-white p-4 rounded-lg text-center text-gray-500">
                          No responses yet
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

                      {question.responseType === 'RATING' && !question.ratingDistribution && (
                        <div className="bg-white p-4 rounded-lg text-center text-gray-500">
                          No responses yet
                        </div>
                      )}

                      {question.responseType === 'TEXT' && question.textAnswers && (
                        <div className="space-y-3">
                          {question.textAnswers.map((response: any, index: number) => (
                            <div key={index} className="bg-white p-4 rounded-lg border-l-4 border-blue-500">
                              <p className="text-gray-800">{response}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      {question.responseType === 'TEXT' && !question.textAnswers && (
                        <div className="bg-white p-4 rounded-lg text-center text-gray-500">
                          No responses yet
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
