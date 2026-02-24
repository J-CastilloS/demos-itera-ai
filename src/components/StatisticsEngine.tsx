'use client';

import React, { useMemo } from 'react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { TrendingUp, Clock, Target, Award, Percent } from 'lucide-react';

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

interface StatisticsEngineProps {
  detectedObjects: DetectedObject[];
  videoDuration: number;
}

interface ObjectStatistics {
  name: string;
  count: number;
  totalDuration: number;
  percentageOfVideo: number;
  avgConfidence: number;
  firstAppearance: number;
  lastAppearance: number;
  categories: string[];
  appearances: { timestamp: number; confidence: number }[];
}

interface CategoryStatistics {
  category: string;
  count: number;
  percentage: number;
  avgConfidence: number;
}

const StatisticsEngine: React.FC<StatisticsEngineProps> = ({
  detectedObjects,
  videoDuration
}) => {
  // Calculate comprehensive object statistics
  const objectStatistics = useMemo((): ObjectStatistics[] => {
    const statsMap = new Map<string, ObjectStatistics>();

    detectedObjects.forEach(obj => {
      if (!statsMap.has(obj.name)) {
        statsMap.set(obj.name, {
          name: obj.name,
          count: 0,
          totalDuration: 0,
          percentageOfVideo: 0,
          avgConfidence: 0,
          firstAppearance: obj.timestamp,
          lastAppearance: obj.timestamp,
          categories: [],
          appearances: []
        });
      }

      const stats = statsMap.get(obj.name)!;
      stats.count += 1;
      stats.avgConfidence = (stats.avgConfidence * (stats.count - 1) + obj.confidence) / stats.count;
      stats.firstAppearance = Math.min(stats.firstAppearance, obj.timestamp);
      stats.lastAppearance = Math.max(stats.lastAppearance, obj.timestamp);
      stats.appearances.push({ timestamp: obj.timestamp, confidence: obj.confidence });
    });

    // Calculate duration and percentage for each object
    statsMap.forEach(stats => {
      // Simple duration calculation: last appearance - first appearance + 1 second
      stats.totalDuration = Math.max(1, stats.lastAppearance - stats.firstAppearance + 1);
      stats.percentageOfVideo = videoDuration > 0 ? (stats.totalDuration / videoDuration) * 100 : 0;
    });

    return Array.from(statsMap.values()).sort((a, b) => b.count - a.count);
  }, [detectedObjects, videoDuration]);

  // Calculate category statistics
  const categoryStatistics = useMemo((): CategoryStatistics[] => {
    return [];
  }, [detectedObjects]);

  // Top objects for charts
  const topObjects = objectStatistics.slice(0, 10);
  const topCategories = categoryStatistics.slice(0, 8);

  // Color palettes
  const objectColors = [
    '#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6',
    '#EC4899', '#06B6D4', '#84CC16', '#F97316', '#6366F1'
  ];

  const categoryColors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
    '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9'
  ];

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatPercentage = (value: number) => `${value.toFixed(1)}%`;

  // Custom tooltips
  const ObjectTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-3 border border-gray-300 rounded-lg shadow-lg">
          <p className="font-semibold">{label}</p>
          <p className="text-blue-600">{`Count: ${data.count}`}</p>
          <p className="text-green-600">{`Duration: ${formatTime(data.totalDuration)}`}</p>
          <p className="text-purple-600">{`Confidence: ${(data.avgConfidence * 100).toFixed(1)}%`}</p>
        </div>
      );
    }
    return null;
  };

  const CategoryTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-3 border border-gray-300 rounded-lg shadow-lg">
          <p className="font-semibold">{label}</p>
          <p className="text-blue-600">{`Count: ${data.count}`}</p>
          <p className="text-green-600">{`Percentage: ${data.percentage.toFixed(1)}%`}</p>
          <p className="text-purple-600">{`Avg Confidence: ${(data.avgConfidence * 100).toFixed(1)}%`}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8">
      {/* Summary Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-6 rounded-lg text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm">Most Frequent Object</p>
              <p className="text-2xl font-bold">{topObjects[0]?.name || 'None'}</p>
              <p className="text-blue-100 text-sm">{topObjects[0]?.count || 0} appearances</p>
            </div>
            <Target className="w-8 h-8 text-blue-200" />
          </div>
        </div>

        <div className="bg-gradient-to-r from-green-500 to-green-600 p-6 rounded-lg text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm">Longest Duration</p>
              <p className="text-2xl font-bold">
                {topObjects.reduce((max, obj) => obj.totalDuration > max.totalDuration ? obj : max, topObjects[0] || { name: 'None', totalDuration: 0 }).name}
              </p>
              <p className="text-green-100 text-sm">
                {formatTime(topObjects.reduce((max, obj) => Math.max(max, obj.totalDuration), 0))}
              </p>
            </div>
            <Clock className="w-8 h-8 text-green-200" />
          </div>
        </div>

        <div className="bg-gradient-to-r from-purple-500 to-purple-600 p-6 rounded-lg text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm">Highest Confidence</p>
              <p className="text-2xl font-bold">
                {topObjects.reduce((max, obj) => obj.avgConfidence > max.avgConfidence ? obj : max, topObjects[0] || { name: 'None', avgConfidence: 0 }).name}
              </p>
              <p className="text-purple-100 text-sm">
                {(topObjects.reduce((max, obj) => Math.max(max, obj.avgConfidence), 0) * 100).toFixed(1)}%
              </p>
            </div>
            <Award className="w-8 h-8 text-purple-200" />
          </div>
        </div>

        <div className="bg-gradient-to-r from-orange-500 to-orange-600 p-6 rounded-lg text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-100 text-sm">Coverage</p>
              <p className="text-2xl font-bold">
                {formatPercentage(topObjects.reduce((sum, obj) => sum + obj.percentageOfVideo, 0) / topObjects.length || 0)}
              </p>
              <p className="text-orange-100 text-sm">Average per object</p>
            </div>
            <Percent className="w-8 h-8 text-orange-200" />
          </div>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Object Count Chart */}
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Object Detection Count</h3>
          <div style={{ width: '100%', height: '300px' }}>
            <ResponsiveContainer>
              <BarChart data={topObjects} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="name" 
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis />
                <Tooltip content={<ObjectTooltip />} />
                <Bar dataKey="count" fill="#3B82F6">
                  {topObjects.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={objectColors[index % objectColors.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Duration Chart */}
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Object Duration (seconds)</h3>
          <div style={{ width: '100%', height: '300px' }}>
            <ResponsiveContainer>
              <BarChart data={topObjects} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="name" 
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis />
                <Tooltip content={<ObjectTooltip />} />
                <Bar dataKey="totalDuration" fill="#10B981">
                  {topObjects.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={objectColors[index % objectColors.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Category Distribution Pie Chart */}
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Category Distribution</h3>
          <div style={{ width: '100%', height: '300px' }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={topCategories}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ category, percentage }) => `${category} (${percentage.toFixed(1)}%)`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="count"
                >
                  {topCategories.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={categoryColors[index % categoryColors.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CategoryTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Confidence Distribution */}
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Average Confidence by Object</h3>
          <div style={{ width: '100%', height: '300px' }}>
            <ResponsiveContainer>
              <BarChart data={topObjects} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="name" 
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis 
                  domain={[0, 1]}
                  tickFormatter={(value) => `${(value * 100).toFixed(0)}%`}
                />
                <Tooltip 
                  formatter={(value: number) => [`${(value * 100).toFixed(1)}%`, 'Confidence']}
                />
                <Bar dataKey="avgConfidence" fill="#8B5CF6">
                  {topObjects.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={objectColors[index % objectColors.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Detailed Statistics Table */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Detailed Object Statistics</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Object</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Count</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Duration</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">% of Video</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Avg Confidence</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">First/Last Seen</th>
              </tr>
            </thead>
            <tbody>
              {objectStatistics.map((stats, index) => (
                <tr key={stats.name} className={index % 2 === 0 ? 'bg-gray-50' : 'bg-white'}>
                  <td className="py-3 px-4 font-medium text-gray-900">{stats.name}</td>
                  <td className="py-3 px-4">{stats.count}</td>
                  <td className="py-3 px-4">{formatTime(stats.totalDuration)}</td>
                  <td className="py-3 px-4">{formatPercentage(stats.percentageOfVideo)}</td>
                  <td className="py-3 px-4">{(stats.avgConfidence * 100).toFixed(1)}%</td>
                  <td className="py-3 px-4 text-sm">
                    {formatTime(stats.firstAppearance)} - {formatTime(stats.lastAppearance)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default StatisticsEngine;