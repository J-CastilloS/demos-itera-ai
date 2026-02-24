'use client';

import React from 'react';
import { CheckCircle, Clock, Loader2, AlertCircle } from 'lucide-react';

export type ProgressStep = {
  id: string;
  title: string;
  description?: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  duration?: string;
};

interface ProgressIndicatorProps {
  steps: ProgressStep[];
  currentStep?: string;
  className?: string;
}

const ProgressIndicator: React.FC<ProgressIndicatorProps> = ({
  steps,
  currentStep,
  className = ''
}) => {
  const getStepIcon = (step: ProgressStep) => {
    switch (step.status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'in_progress':
        return <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />;
      case 'failed':
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      case 'pending':
      default:
        return <Clock className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStepStyles = (step: ProgressStep, index: number) => {
    const isLast = index === steps.length - 1;
    let styles = "relative flex items-start";
    
    if (!isLast) {
      styles += " pb-8";
    }
    
    return styles;
  };

  const getConnectorStyles = (step: ProgressStep, nextStep?: ProgressStep) => {
    if (!nextStep) return "";
    
    let color = "bg-gray-300";
    if (step.status === 'completed') {
      color = "bg-green-500";
    } else if (step.status === 'in_progress') {
      color = "bg-blue-500";
    } else if (step.status === 'failed') {
      color = "bg-red-500";
    }
    
    return `absolute left-2.5 top-8 w-0.5 h-6 ${color}`;
  };

  const getTextStyles = (step: ProgressStep) => {
    switch (step.status) {
      case 'completed':
        return "text-green-700";
      case 'in_progress':
        return "text-blue-700";
      case 'failed':
        return "text-red-700";
      case 'pending':
      default:
        return "text-gray-500";
    }
  };

  return (
    <div className={`flow-root ${className}`}>
      <ul className="-mb-8">
        {steps.map((step, index) => {
          const nextStep = steps[index + 1];
          const isLast = index === steps.length - 1;
          
          return (
            <li key={step.id} className={getStepStyles(step, index)}>
              <div className="relative flex space-x-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-white shadow">
                  {getStepIcon(step)}
                </div>
                <div className="flex min-w-0 flex-1 justify-between space-x-4 pt-1.5">
                  <div>
                    <p className={`text-sm font-medium ${getTextStyles(step)}`}>
                      {step.title}
                      {step.status === 'in_progress' && currentStep === step.id && (
                        <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          Current
                        </span>
                      )}
                    </p>
                    {step.description && (
                      <p className="text-sm text-gray-500 mt-1">
                        {step.description}
                      </p>
                    )}
                  </div>
                  {step.duration && (
                    <div className="whitespace-nowrap text-right text-sm text-gray-500">
                      {step.duration}
                    </div>
                  )}
                </div>
              </div>
              {!isLast && (
                <div className={getConnectorStyles(step, nextStep)} />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default ProgressIndicator;