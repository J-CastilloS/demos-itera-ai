'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize, RotateCcw } from 'lucide-react';

interface DetectedObject {
  name: string;
  confidence: number;
  timestamp: number;
  bounding_box: {
    left: number;
    top: number;
    width: number;
    height: number;
  };
  categories: string[];
}

interface VideoPreviewProps {
  videoId: string;
  detectedObjects: DetectedObject[];
  videoDuration?: number;
  className?: string;
}

const VideoPreview: React.FC<VideoPreviewProps> = ({
  videoId,
  detectedObjects,
  videoDuration,
  className = ''
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(videoDuration || 0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [enabledObjectTypes, setEnabledObjectTypes] = useState<Set<string>>(new Set());

  // Filter out generic/basic labels that are not interesting
  const filterGenericLabels = (objects: DetectedObject[]) => {
    const genericLabels = new Set([
      // People and body parts
      'person', 'adult', 'human', 'people', 'man', 'woman', 'male', 'female',
      'face', 'head', 'hand', 'finger', 'body', 'arm', 'leg', 'child', 'baby',
      'boy', 'girl', 'senior', 'teen', 'teenager', 'crowd', 'group',
      
      // Basic furniture and room elements
      'desk', 'table', 'chair', 'furniture', 'room', 'indoor', 'outdoor',
      'wall', 'floor', 'ceiling', 'door', 'window', 'building', 'house',
      'office', 'home', 'interior', 'exterior',
      
      // Basic clothing
      'clothing', 'apparel', 'shirt', 'pants', 'shoe', 'footwear', 'dress',
      'jacket', 'coat', 'hat', 'cap', 'glasses', 'sunglasses',
      
      // Basic actions and positions
      'sitting', 'standing', 'walking', 'holding', 'wearing', 'looking',
      'smiling', 'talking', 'eating', 'drinking', 'sleeping', 'lying',
      
      // Generic scene elements
      'background', 'foreground', 'scene', 'image', 'photo', 'picture',
      'light', 'shadow', 'color', 'texture', 'pattern', 'surface',
      
      // Basic documents and text
      'text', 'document', 'paper', 'page', 'book', 'reading', 'writing',
      'letter', 'word', 'number', 'symbol', 'sign',
      
      // Very generic categories
      'object', 'thing', 'item', 'stuff', 'material', 'product',
      'equipment', 'tool', 'device', 'machine', 'technology',
      
      // Basic spatial relationships
      'left', 'right', 'center', 'middle', 'top', 'bottom', 'front', 'back',
      'near', 'far', 'close', 'distant', 'inside', 'outside', 'above', 'below',
      
      // Generic qualities
      'large', 'small', 'big', 'little', 'tall', 'short', 'wide', 'narrow',
      'thick', 'thin', 'heavy', 'light', 'soft', 'hard', 'smooth', 'rough',
      
      // Basic colors (too generic)
      'white', 'black', 'red', 'blue', 'green', 'yellow', 'orange', 'purple',
      'pink', 'brown', 'gray', 'grey', 'dark', 'bright', 'colorful'
    ]);
    
    return objects.filter(obj => {
      const name = obj.name.toLowerCase();
      // Filter out generic labels and very low confidence detections
      return !genericLabels.has(name) && obj.confidence > 0.7;
    });
  };

  // Get unique object types (filtered)
  const filteredObjects = filterGenericLabels(detectedObjects);
  const objectTypes = Array.from(new Set(filteredObjects.map(obj => obj.name)));

  // Initialize enabled object types
  useEffect(() => {
    setEnabledObjectTypes(new Set(objectTypes));
  }, [detectedObjects]);

  // Get objects visible at current time (filtered) with smart positioning
  const getCurrentObjects = () => {
    const tolerance = 0.5; // 0.5 second tolerance
    const currentObjs = filteredObjects.filter(obj => 
      Math.abs(obj.timestamp - currentTime) <= tolerance &&
      enabledObjectTypes.has(obj.name)
    );

    // Sort by position to avoid overlaps
    return currentObjs.map((obj, index) => ({
      ...obj,
      displayIndex: index
    }));
  };

  // Video event handlers
  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
      setIsLoading(false);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const handlePlay = () => setIsPlaying(true);
  const handlePause = () => setIsPlaying(false);

  const handleError = () => {
    setError('Error loading video. Please try again.');
    setIsLoading(false);
  };

  // Control handlers
  const togglePlayPause = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
    }
  };

  const handleSeek = (time: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const handleVolumeChange = (newVolume: number) => {
    if (videoRef.current) {
      videoRef.current.volume = newVolume;
      setVolume(newVolume);
      setIsMuted(newVolume === 0);
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      const newMuted = !isMuted;
      videoRef.current.muted = newMuted;
      setIsMuted(newMuted);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement && containerRef.current) {
      containerRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const restart = () => {
    handleSeek(0);
    if (videoRef.current && !isPlaying) {
      videoRef.current.play();
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Auto-hide controls
  useEffect(() => {
    let timeout: NodeJS.Timeout;
    
    const resetTimeout = () => {
      clearTimeout(timeout);
      setShowControls(true);
      timeout = setTimeout(() => {
        if (isPlaying) {
          setShowControls(false);
        }
      }, 3000);
    };

    const handleMouseMove = () => resetTimeout();
    
    if (containerRef.current) {
      containerRef.current.addEventListener('mousemove', handleMouseMove);
      resetTimeout();
    }

    return () => {
      clearTimeout(timeout);
      if (containerRef.current) {
        containerRef.current.removeEventListener('mousemove', handleMouseMove);
      }
    };
  }, [isPlaying]);

  const currentObjects = getCurrentObjects();
  const videoStreamUrl = `/api/videos/${videoId}/stream`;

  return (
    <div 
      ref={containerRef}
      className={`relative bg-black rounded-lg overflow-hidden ${className}`}
      style={{ aspectRatio: '16/9' }}
    >
      {/* Video Element */}
      <video
        ref={videoRef}
        src={videoStreamUrl}
        className="w-full h-full object-contain"
        onLoadedMetadata={handleLoadedMetadata}
        onTimeUpdate={handleTimeUpdate}
        onPlay={handlePlay}
        onPause={handlePause}
        onError={handleError}
        preload="metadata"
      />

      {/* Loading State */}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50">
          <div className="text-white text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
            <p>Loading video...</p>
          </div>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-75">
          <div className="text-white text-center">
            <p className="mb-4">{error}</p>
            <button 
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Object Overlays */}
      {!isLoading && !error && currentObjects.map((obj, index) => {
        const labelOffset = (index % 3) * 25;
        const labelTop = Math.max(-30 - labelOffset, -80);
        
        const bbox = obj.boundingBox || obj.bounding_box || { Left: 0, Top: 0, Width: 1, Height: 1 };
        
        return (
          <div
            key={`${obj.name}-${obj.timestamp}-${index}`}
            className="absolute border-2 border-blue-500 bg-blue-500 bg-opacity-10 pointer-events-none"
            style={{
              left: `${(bbox.Left || bbox.left || 0) * 100}%`,
              top: `${(bbox.Top || bbox.top || 0) * 100}%`,
              width: `${(bbox.Width || bbox.width || 1) * 100}%`,
              height: `${(bbox.Height || bbox.height || 1) * 100}%`,
            }}
          >
            <div 
              className="absolute bg-blue-600 text-white text-xs px-2 py-1 rounded shadow-lg whitespace-nowrap z-10 font-medium"
              style={{
                top: `${labelTop}px`,
                left: '0px'
              }}
            >
              {obj.name} ({(obj.confidence * 100).toFixed(0)}%)
            </div>
          </div>
        );
      })}

      {/* Controls Overlay */}
      {showControls && !isLoading && !error && (
        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent">
          {/* Top Controls */}
          <div className="absolute top-4 right-4 flex space-x-2">
            <button
              onClick={toggleFullscreen}
              className="p-2 bg-black bg-opacity-50 text-white rounded hover:bg-opacity-75"
            >
              <Maximize className="w-4 h-4" />
            </button>
          </div>

          {/* Center Play Button */}
          {!isPlaying && (
            <div className="absolute inset-0 flex items-center justify-center">
              <button
                onClick={togglePlayPause}
                className="p-4 bg-black bg-opacity-50 text-white rounded-full hover:bg-opacity-75"
              >
                <Play className="w-8 h-8" />
              </button>
            </div>
          )}

          {/* Bottom Controls */}
          <div className="absolute bottom-0 left-0 right-0 p-4">
            {/* Progress Bar */}
            <div className="mb-4">
              <input
                type="range"
                min="0"
                max={duration}
                value={currentTime}
                onChange={(e) => handleSeek(Number(e.target.value))}
                className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer slider"
              />
            </div>

            {/* Control Buttons */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <button
                  onClick={togglePlayPause}
                  className="p-2 text-white hover:text-gray-300"
                >
                  {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                </button>

                <button
                  onClick={restart}
                  className="p-2 text-white hover:text-gray-300"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={toggleMute}
                    className="p-2 text-white hover:text-gray-300"
                  >
                    {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.1"
                    value={isMuted ? 0 : volume}
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    className="w-20 h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer"
                  />
                </div>

                <span className="text-white text-sm">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>

              <div className="text-white text-sm">
                {currentObjects.length > 0 ? (
                  <span className="bg-blue-600 px-2 py-1 rounded text-xs">
                    {currentObjects.length} objeto{currentObjects.length !== 1 ? 's' : ''} detectado{currentObjects.length !== 1 ? 's' : ''}
                  </span>
                ) : (
                  <span className="text-gray-400 text-xs">Sin objetos específicos</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Object Type Filter - Simplified */}
      {objectTypes.length > 0 && (
        <div className="absolute top-4 left-4 bg-black bg-opacity-90 text-white p-2 rounded-lg max-w-48 shadow-lg">
          <h4 className="text-xs font-semibold mb-1 text-blue-300">
            Objetos ({objectTypes.length})
          </h4>
          <div className="space-y-0.5 max-h-32 overflow-y-auto text-xs">
            {objectTypes.slice(0, 6).map(type => (
              <label key={type} className="flex items-center space-x-1 hover:bg-white hover:bg-opacity-10 px-1 rounded">
                <input
                  type="checkbox"
                  checked={enabledObjectTypes.has(type)}
                  onChange={(e) => {
                    const newEnabled = new Set(enabledObjectTypes);
                    if (e.target.checked) {
                      newEnabled.add(type);
                    } else {
                      newEnabled.delete(type);
                    }
                    setEnabledObjectTypes(newEnabled);
                  }}
                  className="w-3 h-3 rounded text-blue-500 focus:ring-blue-500"
                />
                <span className="capitalize text-xs truncate">{type}</span>
              </label>
            ))}
            {objectTypes.length > 6 && (
              <p className="text-xs text-gray-400 italic">+{objectTypes.length - 6} más</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default VideoPreview;