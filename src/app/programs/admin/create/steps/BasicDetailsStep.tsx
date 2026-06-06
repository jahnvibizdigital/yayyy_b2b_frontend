'use client';

import { useState, useEffect } from 'react';
import { getProgramTypes, ProgramType, createProgram, CreateProgramRequest, getProgramDetails, updateProgramBasicDetails, UpdateProgramBasicDetailsRequest, createProgramType } from '@/lib/programsApi';
import { fetchDepartments } from '@/lib/departmentsApi';

interface Department {
  id: string;
  name: string;
}

interface ProgramFormData {
  programName: string;
  programType: string;
  description: string;
  department: string[];
  bannerUrl: string;
  startDate: string;
  endDate: string;
}

interface BasicDetailsStepProps {
  onNext: () => void;
  onBack: () => void;
  createdProgramId: string | null;
  setCreatedProgramId: (id: string | null) => void;
}

export default function BasicDetailsStep({ onNext, onBack, createdProgramId, setCreatedProgramId }: BasicDetailsStepProps) {
  const [programTypes, setProgramTypes] = useState<ProgramType[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showTypeModal, setShowTypeModal] = useState(false);
  const [newTypeName, setNewTypeName] = useState('');
  const [typeModalError, setTypeModalError] = useState<string | null>(null);
  const [creatingType, setCreatingType] = useState(false);
  const [allDepartmentsSelected, setAllDepartmentsSelected] = useState(false);
  
  const [formData, setFormData] = useState<ProgramFormData>({
    programName: '',
    programType: '',
    description: '',
    department: [],
    bannerUrl: '',
    startDate: '',
    endDate: ''
  });

  const [formErrors, setFormErrors] = useState<Partial<Record<keyof ProgramFormData, string>>>({});
  const accessToken = typeof window !== 'undefined' ? localStorage.getItem('accessToken') || '' : '';

  // Get today's date in YYYY-MM-DD format
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const [typesData, departmentsData] = await Promise.all([
          getProgramTypes(),
          fetchDepartments(accessToken)
        ]);
        
        setProgramTypes(typesData);
        setDepartments(departmentsData.content || []);

        // Load draft if exists
        if (createdProgramId) {
          const programDetails = await getProgramDetails(parseInt(createdProgramId));
          
          // Find the programType ID by matching the name
          const matchingProgramType = typesData.find(
            type => type.name === programDetails.programType
          );
          
          const allDeptIds: string[] = (departmentsData.content || []).map((d: Department) => d.id.toString());
          const isAllSelected = programDetails.departmentIds.length === allDeptIds.length &&
            programDetails.departmentIds.every(id => allDeptIds.includes(id.toString()));
          
          setAllDepartmentsSelected(isAllSelected);
          
          setFormData({
            programName: programDetails.name,
            programType: matchingProgramType ? matchingProgramType.id.toString() : '',
            description: '', // Not returned by API, keep empty
            department: programDetails.departmentIds.map(id => id.toString()),
            bannerUrl: '', // Not returned by API, keep empty
            startDate: programDetails.startDate,
            endDate: programDetails.endDate
          });
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [createdProgramId, accessToken]);

  const handleInputChange = (field: keyof ProgramFormData, value: string | string[]) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleDepartmentChange = (selectedOptions: string[]) => {
    if (selectedOptions.includes('all')) {
      // Toggle all departments
      if (allDepartmentsSelected) {
        setAllDepartmentsSelected(false);
        handleInputChange('department', []);
      } else {
        setAllDepartmentsSelected(true);
        const allDeptIds = departments.map(dept => dept.id.toString());
        handleInputChange('department', allDeptIds);
      }
    } else {
      setAllDepartmentsSelected(false);
      handleInputChange('department', selectedOptions);
    }
  };

  const validateBasicDetails = () => {
    const errors: Partial<Record<keyof ProgramFormData, string>> = {};
    
    if (!formData.programName.trim()) {
      errors.programName = 'Program name is required';
    }
    if (!formData.programType) {
      errors.programType = 'Program type is required';
    }
    if (!formData.department || formData.department.length === 0) {
      errors.department = 'At least one department is required';
    }
    if (!formData.startDate) {
      errors.startDate = 'Start date is required';
    }
    if (!formData.endDate) {
      errors.endDate = 'End date is required';
    }
    if (formData.startDate && formData.endDate && formData.endDate < formData.startDate) {
      errors.endDate = 'End date must be after start date';
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNext = async () => {
    if (!validateBasicDetails()) {
      return;
    }
    
    try {
      setSubmitting(true);
      setError(null);
      
      if (createdProgramId) {
        // Update existing draft program
        const updateData: UpdateProgramBasicDetailsRequest = {
          name: formData.programName,
          description: formData.description || '',
          programTypeId: parseInt(formData.programType),
          departmentIds: formData.department.map(id => parseInt(id)),
          bannerUrl: formData.bannerUrl || '',
          startDate: formData.startDate,
          endDate: formData.endDate
        };
        
        await updateProgramBasicDetails(parseInt(createdProgramId), updateData);
        onNext();
      } else {
        // Create new program
        const programData: CreateProgramRequest = {
          name: formData.programName,
          programTypeId: parseInt(formData.programType),
          departmentIds: formData.department.map(id => parseInt(id)),
          description: formData.description || '',
          bannerUrl: formData.bannerUrl || '',
          startDate: formData.startDate,
          endDate: formData.endDate
        };
        
        const createdProgram = await createProgram(programData);
        
        if (createdProgram.id) {
          localStorage.setItem('draftProgramId', createdProgram.id.toString());
          localStorage.setItem('draftProgramStatus', createdProgram.status || 'DRAFT');
          setCreatedProgramId(createdProgram.id.toString());
        }
        
        onNext();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save program');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateProgramType = async () => {
    if (!newTypeName.trim()) {
      setTypeModalError('Type name is required');
      return;
    }

    try {
      setCreatingType(true);
      setTypeModalError(null);
      
      const newType = await createProgramType({ 
        name: newTypeName.trim(),
        dynamic: true
      });
      
      // Refresh program types list
      const updatedTypes = await getProgramTypes();
      setProgramTypes(updatedTypes);
      
      // Select the newly created type
      setFormData(prev => ({ ...prev, programType: newType.id.toString() }));
      
      // Close modal and reset
      setShowTypeModal(false);
      setNewTypeName('');
    } catch (err) {
      setTypeModalError(err instanceof Error ? err.message : 'Failed to create program type');
    } finally {
      setCreatingType(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white shadow rounded-lg p-6 text-center">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <div className="bg-white shadow rounded-lg p-6">
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded">
          {error}
        </div>
      )}

      <div className="space-y-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Basic Details</h2>
        
        {/* Program Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Program Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={formData.programName}
            onChange={(e) => handleInputChange('programName', e.target.value)}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500
              ${formErrors.programName ? 'border-red-500' : 'border-gray-300'}`}
            placeholder="Enter program name"
          />
          {formErrors.programName && (
            <p className="mt-1 text-sm text-red-500">{formErrors.programName}</p>
          )}
        </div>

        {/* Program Type */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Program Type <span className="text-red-500">*</span>
          </label>
          <div className="flex gap-2">
            <select
              value={formData.programType}
              onChange={(e) => handleInputChange('programType', e.target.value)}
              className={`flex-1 px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500
                ${formErrors.programType ? 'border-red-500' : 'border-gray-300'}`}
            >
              <option value="">Select program type</option>
              {programTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowTypeModal(true)}
              className="px-3 py-2 border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              title="Add new program type"
            >
              <span className="text-xl font-semibold text-gray-600">+</span>
            </button>
          </div>
          {formErrors.programType && (
            <p className="mt-1 text-sm text-red-500">{formErrors.programType}</p>
          )}
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Description <span className="text-gray-400">(optional)</span>
          </label>
          <textarea
            value={formData.description}
            onChange={(e) => handleInputChange('description', e.target.value)}
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Enter program description"
          />
        </div>

        {/* Department */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Department <span className="text-red-500">*</span>
          </label>
          <select
            multiple
            value={allDepartmentsSelected ? ['all', ...formData.department] : formData.department}
            onChange={(e) => {
              const selectedOptions = Array.from(e.target.selectedOptions, option => option.value);
              handleDepartmentChange(selectedOptions);
            }}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[120px]
              ${formErrors.department ? 'border-red-500' : 'border-gray-300'}`}
          >
            <option value="all" className="font-semibold">
              {allDepartmentsSelected ? '✓ ' : ''}All Departments
            </option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-gray-500">
            {allDepartmentsSelected 
              ? 'All departments are selected' 
              : 'Hold Ctrl (Cmd on Mac) to select multiple departments'}
          </p>
          {formErrors.department && (
            <p className="mt-1 text-sm text-red-500">{formErrors.department}</p>
          )}
        </div>

        {/* Banner URL */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Banner URL <span className="text-gray-400">(optional)</span>
          </label>
          <input
            type="url"
            value={formData.bannerUrl}
            onChange={(e) => handleInputChange('bannerUrl', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="https://example.com/banner.jpg"
          />
        </div>

        {/* Date Range */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Start Date <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={formData.startDate}
              min={today}
              onChange={(e) => handleInputChange('startDate', e.target.value)}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500
                ${formErrors.startDate ? 'border-red-500' : 'border-gray-300'}`}
            />
            {formErrors.startDate && (
              <p className="mt-1 text-sm text-red-500">{formErrors.startDate}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              End Date <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={formData.endDate}
              min={formData.startDate || today}
              onChange={(e) => handleInputChange('endDate', e.target.value)}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500
                ${formErrors.endDate ? 'border-red-500' : 'border-gray-300'}`}
            />
            {formErrors.endDate && (
              <p className="mt-1 text-sm text-red-500">{formErrors.endDate}</p>
            )}
          </div>
        </div>
      </div>

      {/* Navigation Buttons */}
      <div className="mt-8 flex justify-between">
        <button
          onClick={onBack}
          disabled={submitting}
          className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Back
        </button>
        <button
          onClick={handleNext}
          disabled={submitting}
          className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitting ? 'Creating...' : 'Next'}
        </button>
      </div>

      {/* Create Program Type Modal */}
      {showTypeModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Create Custom Program Type</h3>
            <p className="text-sm text-gray-600 mb-4">Add a new program type to use in your programs</p>
            
            {typeModalError && (
              <div className="mb-4 bg-red-50 border border-red-200 text-red-800 px-3 py-2 rounded text-sm">
                {typeModalError}
              </div>
            )}
            
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Type Name
              </label>
              <input
                type="text"
                value={newTypeName}
                onChange={(e) => {
                  setNewTypeName(e.target.value);
                  setTypeModalError(null);
                }}
                placeholder="e.g., Team Building"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={creatingType}
              />
            </div>
            
            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowTypeModal(false);
                  setNewTypeName('');
                  setTypeModalError(null);
                }}
                disabled={creatingType}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateProgramType}
                disabled={creatingType}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {creatingType ? 'Adding...' : 'Add Type'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
