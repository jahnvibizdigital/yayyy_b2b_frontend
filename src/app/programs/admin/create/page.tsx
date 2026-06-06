'use client';

import { useState, useEffect } from 'react';
import BasicDetailsStep from './steps/BasicDetailsStep';
import BudgetVisibilityStep from './steps/BudgetVisibilityStep';
import TargetSettingsStep from './steps/TargetSettingsStep';
import NotificationsStep from './steps/NotificationsStep';
import ReviewPublishStep from './steps/ReviewPublishStep';

const STEPS = [
  'Basic Details',
  'Budget & Visibility',
  'Target Settings',
  'Notifications',
  'Review & Publish'
];

export default function CreateProgramPage() {
  const [currentStep, setCurrentStep] = useState(0);
  const [createdProgramId, setCreatedProgramId] = useState<string | null>(null);
  const [showDraftOption, setShowDraftOption] = useState(false);

  useEffect(() => {
    const draftProgramId = localStorage.getItem('draftProgramId');
    const draftProgramStatus = localStorage.getItem('draftProgramStatus');
    
    if (draftProgramId && draftProgramStatus === 'DRAFT') {
      setShowDraftOption(true);
      setCreatedProgramId(draftProgramId);
    }
  }, []);

  const handleLoadDraft = () => {
    setShowDraftOption(false);
  };

  const handleStartNew = () => {
    localStorage.removeItem('draftProgramId');
    localStorage.removeItem('draftProgramStatus');
    setShowDraftOption(false);
    setCreatedProgramId(null);
  };

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 0:
        return (
          <BasicDetailsStep
            onNext={handleNext}
            onBack={handleBack}
            createdProgramId={createdProgramId}
            setCreatedProgramId={setCreatedProgramId}
          />
        );
      case 1:
        return (
          <BudgetVisibilityStep
            onNext={handleNext}
            onBack={handleBack}
            programId={createdProgramId}
          />
        );
      case 2:
        return (
          <TargetSettingsStep
            onNext={handleNext}
            onBack={handleBack}
            programId={createdProgramId}
          />
        );
      case 3:
        return (
          <NotificationsStep
            onNext={handleNext}
            onBack={handleBack}
            programId={createdProgramId}
          />
        );
      case 4:
        return (
          <ReviewPublishStep
            onBack={handleBack}
            programId={createdProgramId}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Draft Program Modal */}
        {showDraftOption && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Draft Program Found
              </h3>
              <p className="text-gray-600 mb-6">
                You have an incomplete program (ID: {createdProgramId}). Would you like to continue editing it or start a new program?
              </p>
              <div className="flex gap-3">
                <button
                  onClick={handleLoadDraft}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Continue Draft
                </button>
                <button
                  onClick={handleStartNew}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
                >
                  Start New
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Create Program</h1>
          <p className="mt-2 text-gray-600">Set up a new reward program with targets and milestones</p>
        </div>

        {/* Progress Steps */}
        <div className="mb-8 bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between">
            {STEPS.map((step, index) => (
              <div key={step} className="flex items-center flex-1">
                <div className="flex flex-col items-center flex-2 relative">
                  {/* Step Circle with Animation */}
                  <div className={`relative w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 transform
                    ${index === currentStep ? 'bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-lg scale-110 ring-4 ring-blue-100' : 
                      index < currentStep ? 'bg-gradient-to-br from-green-500 to-green-600 text-white shadow-md' : 
                      'bg-gray-200 text-gray-500'}`}>
                    {index < currentStep ? (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <span className="text-sm">{index + 1}</span>
                    )}
                  </div>
                  
                  {/* Step Label */}
                  <span className={`mt-2 text-xs text-center font-medium transition-all duration-300 max-w-[85px] leading-tight
                    ${index === currentStep ? 'text-blue-700 font-semibold' : 
                      index < currentStep ? 'text-green-600 font-medium' : 
                      'text-gray-500'}`}>
                    {step}
                  </span>
                </div>
                
                {/* Connector Line */}
                {index < STEPS.length - 1 && (
                  <div className="flex-1 mx-2 h-1 relative">
                    <div className="absolute inset-0 bg-gray-200 rounded-full" />
                    <div 
                      className={`absolute inset-0 rounded-full transition-all duration-500 ease-out
                        ${index < currentStep ? 'bg-gradient-to-r from-green-500 to-green-600' : 'w-0'}`} 
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Step Content */}
        {renderStep()}
      </div>
    </div>
  );
}
