import React from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import type { BuildTimeStats, QueryHistory } from '../../types/comparison';

interface PerformanceChartsProps {
    buildTimes: BuildTimeStats;
    queryHistory: QueryHistory[];
    isOpen: boolean;
    onToggle: () => void;
}

export const PerformanceCharts: React.FC<PerformanceChartsProps> = ({ buildTimes, queryHistory, isOpen, onToggle }) => {
    // Prepare build time data
    const buildData = [
        { name: 'KD-Tree', time: buildTimes.kdtree },
        { name: 'QuadTree', time: buildTimes.quadtree },
        { name: 'Grid File', time: buildTimes.gridfile },
        { name: 'R-Tree', time: buildTimes.rtree },
    ];

    // Prepare query time data (last 10 queries)
    const recentQueries = queryHistory.slice(-10);
    const queryData = recentQueries.map((query, idx) => {
        const dataPoint: any = { name: `Q${idx + 1}` };
        query.results.forEach(result => {
            dataPoint[result.algorithmName] = result.queryTime;
        });
        return dataPoint;
    });

    // Prepare nodes visited data
    const nodesData = recentQueries.map((query, idx) => {
        const dataPoint: any = { name: `Q${idx + 1}` };
        query.results.forEach(result => {
            dataPoint[result.algorithmName] = result.visitedNodes;
        });
        return dataPoint;
    });

    const hasQueryData = queryHistory.length > 0;

    return (
        <div
            className={`relative h-full bg-white shadow-2xl border-l-2 border-gray-300 transition-all duration-300 z-[1500] ${isOpen ? 'w-[500px]' : 'w-0'
                }`}
            style={{ backgroundColor: 'white' }}
        >
            {/* Toggle Button */}
            <button
                onClick={onToggle}
                className="absolute left-0 top-1/2 -translate-x-full -translate-y-1/2 bg-blue-600 text-white p-2 rounded-l-lg shadow-lg hover:bg-blue-700 z-[1400]"
                style={{ backgroundColor: '#2563eb' }}
            >
                {isOpen ? <ChevronRight size={24} /> : <ChevronLeft size={24} />}
            </button>

            {/* Content */}
            <div className="h-full overflow-auto">
                {isOpen && (
                    <div className="p-6">
                        <h2 className="text-xl font-bold mb-6">Performance Analysis</h2>

                        {/* Build Time Chart */}
                        <div className="mb-8">
                            <h3 className="text-base font-semibold mb-3">Index Build Time</h3>
                            <ResponsiveContainer width="100%" height={200}>
                                <BarChart data={buildData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                                    <YAxis tick={{ fontSize: 11 }} />
                                    <Tooltip
                                        contentStyle={{ fontSize: 12 }}
                                        formatter={(value: any) => `${value.toFixed(2)}ms`}
                                    />
                                    <Bar dataKey="time" fill="#3b82f6" name="Time (ms)" />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>

                        {/* Query Time Chart */}
                        {hasQueryData ? (
                            <div className="mb-8">
                                <h3 className="text-base font-semibold mb-3">Query Time Trends</h3>
                                <ResponsiveContainer width="100%" height={250}>
                                    <LineChart data={queryData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                                        <YAxis tick={{ fontSize: 11 }} />
                                        <Tooltip
                                            contentStyle={{ fontSize: 12 }}
                                            formatter={(value: any) => `${value.toFixed(2)}ms`}
                                        />
                                        <Legend wrapperStyle={{ fontSize: 11 }} />
                                        <Line type="monotone" dataKey="KD-Tree" stroke="#ef4444" strokeWidth={2} dot={{ r: 4 }} />
                                        <Line type="monotone" dataKey="QuadTree" stroke="#3b82f6" strokeWidth={2} dot={{ r: 4 }} />
                                        <Line type="monotone" dataKey="Grid File" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} />
                                        <Line type="monotone" dataKey="R-Tree" stroke="#f59e0b" strokeWidth={2} dot={{ r: 4 }} />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        ) : (
                            <div className="mb-8 p-6 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                                <p className="text-center text-gray-500 text-sm">
                                    No query data yet. Perform a query to see performance trends.
                                </p>
                            </div>
                        )}

                        {/* Nodes Visited Chart */}
                        {hasQueryData ? (
                            <div className="mb-8">
                                <h3 className="text-base font-semibold mb-3">Nodes Visited Efficiency</h3>
                                <ResponsiveContainer width="100%" height={250}>
                                    <LineChart data={nodesData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                                        <YAxis tick={{ fontSize: 11 }} />
                                        <Tooltip
                                            contentStyle={{ fontSize: 12 }}
                                            formatter={(value: any) => `${value} nodes`}
                                        />
                                        <Legend wrapperStyle={{ fontSize: 11 }} />
                                        <Line type="monotone" dataKey="KD-Tree" stroke="#ef4444" strokeWidth={2} dot={{ r: 4 }} />
                                        <Line type="monotone" dataKey="QuadTree" stroke="#3b82f6" strokeWidth={2} dot={{ r: 4 }} />
                                        <Line type="monotone" dataKey="Grid File" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} />
                                        <Line type="monotone" dataKey="R-Tree" stroke="#f59e0b" strokeWidth={2} dot={{ r: 4 }} />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        ) : null}
                    </div>
                )}
            </div>
        </div>
    );
};
