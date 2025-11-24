import React from 'react';
import { Clock, Hash } from 'lucide-react';
import type { AlgorithmQueryResult } from '../../types/comparison';

interface ComparisonBarProps {
    results: AlgorithmQueryResult[] | null;
}

export const ComparisonBar: React.FC<ComparisonBarProps> = ({ results }) => {
    if (!results || results.length === 0) {
        return null;
    }

    // Find fastest algorithm
    const fastestTime = Math.min(...results.map(r => r.queryTime));
    const leastNodes = Math.min(...results.map(r => r.visitedNodes));

    return (
        <div className="w-full bg-white border-t-2 border-gray-300 p-4 z-[1000]" style={{ backgroundColor: 'white' }}>

            <div className="grid grid-cols-4 gap-4">
                {results.map((result) => {
                    const isFastest = result.queryTime === fastestTime;
                    const isLeastNodes = result.visitedNodes === leastNodes;

                    return (
                        <div
                            key={result.algorithmName}
                            className={`p-3 rounded-lg border-2 ${isFastest ? 'border-green-500 bg-green-50' : 'border-gray-200 bg-gray-50'
                                }`}
                        >
                            <div className="font-bold text-sm mb-2">{result.algorithmName}</div>
                            <div className="space-y-1 text-xs">
                                <div className="flex items-center gap-2">
                                    <Clock size={12} className={isFastest ? 'text-green-600' : 'text-gray-600'} />
                                    <span className={isFastest ? 'font-bold text-green-700' : ''}>
                                        {result.queryTime.toFixed(2)}ms
                                    </span>
                                    {isFastest && <span className="text-green-600 text-xs">⚡ Fastest</span>}
                                </div>
                                <div className="flex items-center gap-2">
                                    <Hash size={12} className={isLeastNodes ? 'text-blue-600' : 'text-gray-600'} />
                                    <span className={isLeastNodes ? 'font-bold text-blue-700' : ''}>
                                        {result.visitedNodes} nodes
                                    </span>
                                    {isLeastNodes && <span className="text-blue-600 text-xs">✓ Efficient</span>}
                                </div>
                                <div className="text-gray-600">
                                    Results: {result.resultCount}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
