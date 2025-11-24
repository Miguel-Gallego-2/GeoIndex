import React from 'react';
import type { IndexStats } from '../../algorithms/interfaces';
import { Settings, Database, Trash2, MapPin } from 'lucide-react';

interface ControlPanelProps {
    algorithm: string;
    setAlgorithm: (algo: string) => void;
    stats: IndexStats | null;
    onLoadData: (realData?: boolean) => void;
    onClear: () => void;
    queryMode: 'none' | 'range' | 'knn' | 'polygon';
    setQueryMode: (mode: 'none' | 'range' | 'knn' | 'polygon') => void;

}

export const ControlPanel: React.FC<ControlPanelProps> = ({
    algorithm,
    setAlgorithm,
    stats,
    onLoadData,
    onClear,
    queryMode,
    setQueryMode
}) => {
    return (
        <div className="bg-white p-4 rounded-lg shadow-2xl border border-gray-200 w-80 flex flex-col gap-4" style={{ backgroundColor: 'white' }}>
            <h2 className="text-lg font-bold flex items-center gap-2">
                <Settings size={20} /> Controls
            </h2>

            <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-gray-700">Algorithm</label>
                <select
                    value={algorithm}
                    onChange={(e) => setAlgorithm(e.target.value)}
                    className="border rounded p-2"
                >
                    <option value="kdtree">KD-Tree</option>
                    <option value="quadtree">Quadtree</option>
                    <option value="gridfile">Grid File</option>
                    <option value="rtree">R-Tree</option>
                </select>
            </div>

            <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-gray-700">Query Mode</label>
                <select
                    value={queryMode}
                    onChange={(e) => setQueryMode(e.target.value as any)}
                    className="border rounded p-2"
                >
                    <option value="none">None (Navigate)</option>
                    <option value="range">Range Search (Drag)</option>
                    <option value="knn">Nearest Neighbor (Click)</option>
                    <option value="polygon">Polygon (Click points, DblClick finish)</option>
                </select>
            </div>

            <div className="flex gap-2">
                <button
                    onClick={() => onLoadData(false)}
                    className="flex-1 bg-blue-600 text-white p-2 rounded hover:bg-blue-700 flex items-center justify-center gap-2"
                >
                    <Database size={16} /> Random
                </button>
                <button
                    onClick={() => onLoadData(true)}
                    className="flex-1 bg-green-600 text-white p-2 rounded hover:bg-green-700 flex items-center justify-center gap-2"
                    title="Load Medellin Data"
                >
                    <MapPin size={16} /> Real
                </button>
                <button
                    onClick={onClear}
                    className="flex-1 bg-red-100 text-red-600 p-2 rounded hover:bg-red-200 flex items-center justify-center gap-2"
                >
                    <Trash2 size={16} /> Clear
                </button>
            </div>

            {
                stats && (
                    <div className="border-t pt-4 mt-2">
                        <h3 className="text-sm font-bold mb-2">Index Stats</h3>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                            <div className="text-gray-500">Nodes:</div>
                            <div className="font-mono">{stats.nodeCount}</div>
                            <div className="text-gray-500">Points:</div>
                            <div className="font-mono">{stats.pointCount}</div>
                            <div className="text-gray-500">Height:</div>
                            <div className="font-mono">{stats.height}</div>
                            {stats.loadFactor !== undefined && (
                                <>
                                    <div className="text-gray-500">Load Factor:</div>
                                    <div className="font-mono">{(stats.loadFactor * 100).toFixed(1)}%</div>
                                </>
                            )}
                        </div>
                    </div>
                )
            }

        </div >
    );
};
