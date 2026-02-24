'use client';

import React, { useState, useMemo } from 'react';
import { Search, Filter, SortAsc, SortDesc, Eye, Clock, Target, TrendingUp, BarChart3, PieChart } from 'lucide-react';
import TimelineVisualization from './TimelineVisualization';
import StatisticsEngine from './StatisticsEngine';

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

interface ResultsDashboardProps {
  detectedObjects: DetectedObject[];
  videoDuration?: number;
}

interface ObjectSummary {
  name: string;
  count: number;
  avgConfidence: number;
  firstAppearance: number;
  lastAppearance: number;
  totalDuration: number;
  categories: string[];
}

const ResultsDashboard: React.FC<ResultsDashboardProps> = ({
  detectedObjects,
  videoDuration = 0
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'count' | 'confidence' | 'duration'>('count');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showTimeline, setShowTimeline] = useState(false);
  const [showStatistics, setShowStatistics] = useState(false);

  // Calculate object summaries
  const objectSummaries = useMemo(() => {
    const summaryMap = new Map<string, ObjectSummary>();

    detectedObjects.forEach(obj => {
      if (!summaryMap.has(obj.name)) {
        summaryMap.set(obj.name, {
          name: obj.name,
          count: 0,
          avgConfidence: 0,
          firstAppearance: obj.timestamp,
          lastAppearance: obj.timestamp,
          totalDuration: 0,
          categories: []
        });
      }

      const summary = summaryMap.get(obj.name)!;
      summary.count += 1;
      summary.avgConfidence = (summary.avgConfidence * (summary.count - 1) + obj.confidence) / summary.count;
      summary.firstAppearance = Math.min(summary.firstAppearance, obj.timestamp);
      summary.lastAppearance = Math.max(summary.lastAppearance, obj.timestamp);
    });

    // Calculate total duration for each object (simplified)
    summaryMap.forEach(summary => {
      summary.totalDuration = summary.lastAppearance - summary.firstAppearance;
    });

    return Array.from(summaryMap.values());
  }, [detectedObjects]);

  // Get unique categories
  const categories = useMemo(() => {
    return [];
  }, [detectedObjects]);

  // Filter and sort summaries
  const filteredSummaries = useMemo(() => {
    const filtered = objectSummaries.filter(summary => {
      const matchesSearch = summary.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'all' || 
        summary.categories.some(cat => cat.toLowerCase() === selectedCategory.toLowerCase());
      return matchesSearch && matchesCategory;
    });

    // Sort
    filtered.sort((a, b) => {
      let aValue: number, bValue: number;
      
      switch (sortBy) {
        case 'name':
          return sortOrder === 'asc' 
            ? a.name.localeCompare(b.name)
            : b.name.localeCompare(a.name);
        case 'count':
          aValue = a.count;
          bValue = b.count;
          break;
        case 'confidence':
          aValue = a.avgConfidence;
          bValue = b.avgConfidence;
          break;
        case 'duration':
          aValue = a.totalDuration;
          bValue = b.totalDuration;
          break;
        default:
          return 0;
      }
      
      return sortOrder === 'asc' ? aValue - bValue : bValue - aValue;
    });

    return filtered;
  }, [objectSummaries, searchTerm, selectedCategory, sortBy, sortOrder]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600 bg-green-100';
    if (confidence >= 0.6) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  const toggleSort = (field: typeof sortBy) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">
          Detection Results Dashboard
        </h2>
        
        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3 mb-6">
          <button
            onClick={() => setShowTimeline(!showTimeline)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium ${
              showTimeline 
                ? 'bg-blue-600 text-white' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>{showTimeline ? 'Hide Timeline' : 'Show Timeline'}</span>
          </button>
          
          <button
            onClick={() => setShowStatistics(!showStatistics)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium ${
              showStatistics 
                ? 'bg-purple-600 text-white' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <PieChart className="w-4 h-4" />
            <span>{showStatistics ? 'Hide Statistics' : 'Show Statistics'}</span>
          </button>
        </div>
        
        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="flex items-center">
              <Target className="w-8 h-8 text-blue-600 mr-3" />
              <div>
                <p className="text-2xl font-bold text-blue-600">{detectedObjects.length}</p>
                <p className="text-sm text-gray-600">Total Detections</p>
              </div>
            </div>
          </div>
          
          <div className="bg-green-50 p-4 rounded-lg">
            <div className="flex items-center">
              <Eye className="w-8 h-8 text-green-600 mr-3" />
              <div>
                <p className="text-2xl font-bold text-green-600">{objectSummaries.length}</p>
                <p className="text-sm text-gray-600">Unique Objects</p>
              </div>
            </div>
          </div>
          
          <div className="bg-purple-50 p-4 rounded-lg">
            <div className="flex items-center">
              <Filter className="w-8 h-8 text-purple-600 mr-3" />
              <div>
                <p className="text-2xl font-bold text-purple-600">{categories.length}</p>
                <p className="text-sm text-gray-600">Categories</p>
              </div>
            </div>
          </div>
          
          <div className="bg-orange-50 p-4 rounded-lg">
            <div className="flex items-center">
              <Clock className="w-8 h-8 text-orange-600 mr-3" />
              <div>
                <p className="text-2xl font-bold text-orange-600">
                  {videoDuration ? formatTime(videoDuration) : '--:--'}
                </p>
                <p className="text-sm text-gray-600">Video Duration</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search objects..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
          </div>
          
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          >
            <option value="all">All Categories</option>
            {categories.map(category => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Statistics Engine */}
      {showStatistics && (
        <div className="mb-8">
          <StatisticsEngine 
            detectedObjects={detectedObjects}
            videoDuration={videoDuration || 0}
          />
        </div>
      )}

      {/* Timeline Visualization */}
      {showTimeline && (
        <div className="mb-8">
          <TimelineVisualization 
            detectedObjects={detectedObjects}
            videoDuration={videoDuration || 0}
          />
        </div>
      )}

      {/* Results Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200">
              <th 
                className="text-left py-3 px-4 font-semibold text-gray-700 cursor-pointer hover:bg-gray-50"
                onClick={() => toggleSort('name')}
              >
                <div className="flex items-center">
                  Object Name
                  {sortBy === 'name' && (
                    sortOrder === 'asc' ? <SortAsc className="w-4 h-4 ml-1" /> : <SortDesc className="w-4 h-4 ml-1" />
                  )}
                </div>
              </th>
              <th 
                className="text-left py-3 px-4 font-semibold text-gray-700 cursor-pointer hover:bg-gray-50"
                onClick={() => toggleSort('count')}
              >
                <div className="flex items-center">
                  Count
                  {sortBy === 'count' && (
                    sortOrder === 'asc' ? <SortAsc className="w-4 h-4 ml-1" /> : <SortDesc className="w-4 h-4 ml-1" />
                  )}
                </div>
              </th>
              <th 
                className="text-left py-3 px-4 font-semibold text-gray-700 cursor-pointer hover:bg-gray-50"
                onClick={() => toggleSort('confidence')}
              >
                <div className="flex items-center">
                  Avg Confidence
                  {sortBy === 'confidence' && (
                    sortOrder === 'asc' ? <SortAsc className="w-4 h-4 ml-1" /> : <SortDesc className="w-4 h-4 ml-1" />
                  )}
                </div>
              </th>
              <th className="text-left py-3 px-4 font-semibold text-gray-700">First Seen</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-700">Last Seen</th>
              <th 
                className="text-left py-3 px-4 font-semibold text-gray-700 cursor-pointer hover:bg-gray-50"
                onClick={() => toggleSort('duration')}
              >
                <div className="flex items-center">
                  Duration
                  {sortBy === 'duration' && (
                    sortOrder === 'asc' ? <SortAsc className="w-4 h-4 ml-1" /> : <SortDesc className="w-4 h-4 ml-1" />
                  )}
                </div>
              </th>
              <th className="text-left py-3 px-4 font-semibold text-gray-700">Categories</th>
            </tr>
          </thead>
          <tbody>
            {filteredSummaries.map((summary, index) => (
              <tr key={summary.name} className={index % 2 === 0 ? 'bg-gray-50' : 'bg-white'}>
                <td className="py-3 px-4">
                  <div className="font-medium text-gray-900">{summary.name}</div>
                </td>
                <td className="py-3 px-4">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    {summary.count}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getConfidenceColor(summary.avgConfidence)}`}>
                    {(summary.avgConfidence * 100).toFixed(1)}%
                  </span>
                </td>
                <td className="py-3 px-4 text-sm text-gray-600">
                  {formatTime(summary.firstAppearance)}
                </td>
                <td className="py-3 px-4 text-sm text-gray-600">
                  {formatTime(summary.lastAppearance)}
                </td>
                <td className="py-3 px-4 text-sm text-gray-600">
                  {formatTime(summary.totalDuration)}
                </td>
                <td className="py-3 px-4">
                  <div className="flex flex-wrap gap-1">
                    {summary.categories.slice(0, 2).map(category => (
                      <span key={category} className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        {category}
                      </span>
                    ))}
                    {summary.categories.length > 2 && (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        +{summary.categories.length - 2}
                      </span>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        
        {filteredSummaries.length === 0 && (
          <div className="text-center py-8">
            <div className="text-gray-500">
              {searchTerm || selectedCategory !== 'all' 
                ? 'No objects match your filters' 
                : 'No objects detected in this video'
              }
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResultsDashboard;