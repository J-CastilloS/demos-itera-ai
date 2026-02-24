'use client';

import React from 'react';
import { Clock, TrendingUp, Info } from 'lucide-react';

interface ProcessingTimeEstimatorProps {
  videoSizeMB: number;
  videoDurationSeconds?: number;
  elapsedTimeMs: number;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
}

const ProcessingTimeEstimator: React.FC<ProcessingTimeEstimatorProps> = ({
  videoSizeMB,
  videoDurationSeconds,
  elapsedTimeMs,
  status
}) => {
  // Estimation based on AWS Rekognition documentation and real-world data
  const estimateProcessingTime = () => {
    // For AWS Rekognition, typical processing time is 1-3 seconds per second of video
    // But if we don't know the duration, use file size as a rough estimate
    let estimatedSeconds = 60; // Default minimum
    
    if (videoDurationSeconds && videoDurationSeconds > 0) {
      // Use actual video duration for better estimation
      const baseTimePerSecond = 2; // More realistic: 2 seconds per second of video
      estimatedSeconds = videoDurationSeconds * baseTimePerSecond;
    } else {
      // Fallback: estimate based on file size (rough approximation)
      // Assume ~1MB per minute of video at standard quality
      const estimatedDurationMinutes = videoSizeMB;
      estimatedSeconds = estimatedDurationMinutes * 60 * 2; // 2 seconds processing per second of video
    }
    
    // Add some buffer but keep it reasonable
    estimatedSeconds = Math.max(30, Math.min(estimatedSeconds, 300)); // Between 30s and 5 minutes
    
    return {
      min: Math.floor(estimatedSeconds * 0.5), // 50% of estimate
      max: Math.floor(estimatedSeconds * 1.5), // 150% of estimate
      average: Math.floor(estimatedSeconds)
    };
  };

  const estimate = estimateProcessingTime();
  const elapsedSeconds = Math.max(0, Math.floor(elapsedTimeMs / 1000)); // Ensure no negative time
  
  const formatTime = (seconds: number) => {
    const positiveSeconds = Math.max(0, seconds); // Ensure no negative time
    const mins = Math.floor(positiveSeconds / 60);
    const secs = positiveSeconds % 60;
    if (mins > 0) {
      return `${mins}m ${secs}s`;
    }
    return `${secs}s`;
  };

  const getProgressPercentage = () => {
    if (status === 'completed') return 100;
    if (status === 'failed') return 0;
    if (status === 'pending') return 0;
    
    // Estimate progress based on elapsed time vs estimated time
    const progress = Math.min(95, (elapsedSeconds / estimate.average) * 100);
    return Math.max(5, progress); // Minimum 5% when in progress
  };

  const getRemainingTime = () => {
    if (status !== 'in_progress') return null;
    
    const progress = getProgressPercentage();
    if (progress >= 95) return 'Almost done...';
    
    const remainingSeconds = Math.max(0, estimate.average - elapsedSeconds);
    return formatTime(remainingSeconds);
  };

  const getStatusColor = () => {
    switch (status) {
      case 'completed': return 'text-green-600';
      case 'failed': return 'text-red-600';
      case 'in_progress': return 'text-blue-600';
      default: return 'text-gray-600';
    }
  };

  const getProgressBarColor = () => {
    const progress = getProgressPercentage();
    if (progress < 30) return 'bg-red-500';
    if (progress < 70) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
      <div className="flex items-start space-x-3">
        <Clock className="w-5 h-5 text-blue-600 mt-0.5" />
        <div className="flex-1">
          <h4 className="text-sm font-semibold text-blue-800 mb-2">
            Processing Time Estimation
          </h4>
          
          {/* Progress Bar */}
          {status === 'in_progress' && (
            <div className="mb-3">
              <div className="flex justify-between text-xs text-blue-700 mb-1">
                <span>Progress</span>
                <span>{getProgressPercentage().toFixed(0)}%</span>
              </div>
              <div className="w-full bg-blue-200 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full transition-all duration-500 ${getProgressBarColor()}`}
                  style={{ width: `${getProgressPercentage()}%` }}
                />
              </div>
            </div>
          )}
          
          {/* Time Information */}
          <div className="space-y-3 text-sm">
            <div className="flex justify-between items-center">
              <span className="text-blue-600 font-medium">Elapsed Time</span>
              <span className={`font-mono ${getStatusColor()}`}>
                {formatTime(elapsedSeconds)}
              </span>
            </div>
            
            {status === 'in_progress' && (
              <div className="flex justify-between items-center">
                <span className="text-blue-600 font-medium">Remaining</span>
                <span className="font-mono text-blue-800">
                  {getRemainingTime() || 'Calculating...'}
                </span>
              </div>
            )}
            
            {status === 'pending' && (
              <div className="flex justify-between items-center">
                <span className="text-blue-600 font-medium">Estimated Time</span>
                <span className="font-mono text-blue-800">
                  {formatTime(estimate.min)} - {formatTime(estimate.max)}
                </span>
              </div>
            )}
          </div>
          
          {/* Video Information */}
          <div className="mt-3 pt-3 border-t border-blue-200">
            <div className="space-y-1 text-xs text-blue-600">
              <div className="flex items-center justify-between">
                <span>📁 File Size</span>
                <span>{videoSizeMB.toFixed(1)} MB</span>
              </div>
              {videoDurationSeconds && (
                <div className="flex items-center justify-between">
                  <span>⏱️ Duration</span>
                  <span>{formatTime(videoDurationSeconds)}</span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-1">
                  <Info className="w-3 h-3 flex-shrink-0" />
                  <span>Processing</span>
                </div>
                <span>AWS Rekognition</span>
              </div>
            </div>
          </div>
          
          {/* Performance Tips */}
          {status === 'in_progress' && elapsedSeconds > estimate.average && (
            <div className="mt-3 p-2 bg-yellow-50 border border-yellow-200 rounded text-xs">
              <div className="flex items-center space-x-1 text-yellow-700">
                <TrendingUp className="w-3 h-3" />
                <span className="font-medium">Taking longer than expected</span>
              </div>
              <p className="text-yellow-600 mt-1">
                Large or high-resolution videos may take additional time. AWS Rekognition is still processing...
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProcessingTimeEstimator;