'use client';

import React, { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ScatterChart, Scatter, Cell } from 'recharts';
import { Play, Pause, SkipBack, SkipForward, ZoomIn, ZoomOut, Filter } from 'lucide-react';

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

interface TimelineVisualizationProps {
  detectedObjects: DetectedObject[];
  videoDuration: number;
}

interface TimelineDataPoint {
  timestamp: number;
  objects: DetectedObject[];
  objectCount: number;
}

const TimelineVisualization: React.FC<TimelineVisualizationProps> = ({
  detectedObjects,
  videoDuration
}) => {
  const [selectedObject, setSelectedObject] = useState<string>('all');
  const [currentTime, setCurrentTime] = useState(0);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);

  // Get unique object names
  const objectNames = useMemo(() => {
    const names = new Set(detectedObjects.map(obj => obj.name));
    return Array.from(names).sort();
  }, [detectedObjects]);

  // Create timeline data points (group by second)
  const timelineData = useMemo(() => {
    const dataPoints: TimelineDataPoint[] = [];
    const secondsCount = Math.ceil(videoDuration) || 10;
    
    for (let i = 0; i <= secondsCount; i++) {
      const objectsAtTime = detectedObjects.filter(obj => 
        Math.floor(obj.timestamp) === i &&
        (selectedObject === 'all' || obj.name === selectedObject)
      );
      
      dataPoints.push({
        timestamp: i,
        objects: objectsAtTime,
        objectCount: objectsAtTime.length
      });
    }
    
    return dataPoints;
  }, [detectedObjects, videoDuration, selectedObject]);

  // Create scatter plot data for object appearances
  const scatterData = useMemo(() => {
    return detectedObjects
      .filter(obj => selectedObject === 'all' || obj.name === selectedObject)
      .map((obj, index) => ({
        x: obj.timestamp,
        y: objectNames.indexOf(obj.name),
        confidence: obj.confidence,
        name: obj.name,
        index
      }));
  }, [detectedObjects, selectedObject, objectNames]);

  // Color palette for different objects
  const getObjectColor = (objectName: string) => {
    const colors = [
      '#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6',
      '#EC4899', '#06B6D4', '#84CC16', '#F97316', '#6366F1'
    ];
    const index = objectNames.indexOf(objectName);
    return colors[index % colors.length];
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleTimelineClick = (data: any) => {
    if (data && data.activePayload && data.activePayload[0]) {
      setCurrentTime(data.activePayload[0].payload.timestamp);
    }
  };

  const handleScatterClick = (data: any) => {
    if (data && data.x !== undefined) {
      setCurrentTime(data.x);
    }
  };

  const zoomIn = () => setZoomLevel(Math.min(zoomLevel * 1.5, 5));
  const zoomOut = () => setZoomLevel(Math.max(zoomLevel / 1.5, 0.5));

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-3 border border-gray-300 rounded-lg shadow-lg">
          <p className="font-semibold">{`Time: ${formatTime(label)}`}</p>
          <p className="text-blue-600">{`Objects: ${data.objectCount}`}</p>
          {data.objects.slice(0, 3).map((obj: DetectedObject, idx: number) => (
            <p key={idx} className="text-sm text-gray-600">
              {obj.name} ({(obj.confidence * 100).toFixed(1)}%)
            </p>
          ))}
          {data.objects.length > 3 && (
            <p className="text-sm text-gray-500">+{data.objects.length - 3} more</p>
          )}
        </div>
      );
    }
    return null;
  };

  const ScatterTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-3 border border-gray-300 rounded-lg shadow-lg">
          <p className="font-semibold">{data.name}</p>
          <p className="text-blue-600">{`Time: ${formatTime(data.x)}`}</p>
          <p className="text-green-600">{`Confidence: ${(data.confidence * 100).toFixed(1)}%`}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="mb-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Timeline Visualization</h3>
        
        {/* Controls */}
        <div className="flex flex-wrap items-center gap-4 mb-4">
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setCurrentTime(Math.max(0, currentTime - 1))}
              className="p-2 bg-gray-100 hover:bg-gray-200 rounded-lg"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className="p-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setCurrentTime(Math.min(videoDuration, currentTime + 1))}
              className="p-2 bg-gray-100 hover:bg-gray-200 rounded-lg"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>
          
          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-600">Current: {formatTime(currentTime)}</span>
          </div>
          
          <div className="flex items-center space-x-2">
            <button onClick={zoomOut} className="p-2 bg-gray-100 hover:bg-gray-200 rounded-lg">
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-sm text-gray-600">{(zoomLevel * 100).toFixed(0)}%</span>
            <button onClick={zoomIn} className="p-2 bg-gray-100 hover:bg-gray-200 rounded-lg">
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
          
          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-gray-500" />
            <select
              value={selectedObject}
              onChange={(e) => setSelectedObject(e.target.value)}
              className="px-3 py-1 border border-gray-300 rounded-lg text-sm"
            >
              <option value="all">All Objects</option>
              {objectNames.map(name => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Timeline Bar Chart */}
      <div className="mb-8">
        <h4 className="text-lg font-semibold text-gray-800 mb-3">Object Count Over Time</h4>
        <div style={{ width: '100%', height: '200px' }}>
          <ResponsiveContainer>
            <BarChart
              data={timelineData}
              onClick={handleTimelineClick}
              margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="timestamp" 
                tickFormatter={formatTime}
                domain={[0, videoDuration]}
              />
              <YAxis />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="objectCount" fill="#3B82F6" />
              {/* Current time indicator */}
              <Bar
                dataKey={(entry: TimelineDataPoint) => entry.timestamp === Math.floor(currentTime) ? entry.objectCount : 0}
                fill="#EF4444"
                fillOpacity={0.7}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Object Appearance Scatter Plot */}
      <div className="mb-6">
        <h4 className="text-lg font-semibold text-gray-800 mb-3">Object Appearances Timeline</h4>
        <div style={{ width: '100%', height: '300px' }}>
          <ResponsiveContainer>
            <ScatterChart
              data={scatterData}
              onClick={handleScatterClick}
              margin={{ top: 20, right: 20, bottom: 20, left: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                type="number" 
                dataKey="x" 
                domain={[0, videoDuration]}
                tickFormatter={formatTime}
                name="Time"
              />
              <YAxis 
                type="number" 
                dataKey="y" 
                domain={[0, objectNames.length - 1]}
                tickFormatter={(value) => objectNames[value] || ''}
                name="Object"
              />
              <Tooltip content={<ScatterTooltip />} />
              <Scatter dataKey="confidence" fill="#8884d8">
                {scatterData.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={getObjectColor(entry.name)}
                    fillOpacity={entry.confidence}
                  />
                ))}
              </Scatter>
              {/* Current time line */}
              <Scatter 
                data={[{ x: currentTime, y: -0.5 }, { x: currentTime, y: objectNames.length - 0.5 }]}
                fill="#EF4444"
              />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Legend */}
      <div className="border-t pt-4">
        <h5 className="text-sm font-semibold text-gray-700 mb-2">Object Legend</h5>
        <div className="flex flex-wrap gap-3">
          {objectNames.map(name => (
            <div key={name} className="flex items-center space-x-2">
              <div 
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: getObjectColor(name) }}
              />
              <span className="text-sm text-gray-600">{name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Current Time Objects */}
      {(() => {
        const currentData = timelineData.find(d => d.timestamp === Math.floor(currentTime));
        return currentData && currentData.objects.length > 0 && (
          <div className="mt-4 p-4 bg-blue-50 rounded-lg">
            <h5 className="text-sm font-semibold text-blue-800 mb-2">
              Objects at {formatTime(currentTime)}:
            </h5>
            <div className="flex flex-wrap gap-2">
              {currentData.objects.map((obj, idx) => (
                <span 
                  key={idx}
                  className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                >
                  {obj.name} ({(obj.confidence * 100).toFixed(1)}%)
                </span>
              ))}
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default TimelineVisualization;