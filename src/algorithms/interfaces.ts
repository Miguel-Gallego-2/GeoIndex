export interface Point {
    id: string;
    x: number;
    y: number;
    data?: any;
}

export interface Region {
    x: number; // Top-left x
    y: number; // Top-left y
    width: number;
    height: number;
}

export interface IndexStats {
    name: string;
    loadFactor?: number;
    height: number;
    nodeCount: number;
    pointCount: number;
}

export interface VisualNode {
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    type: 'node' | 'leaf';
    depth: number;
    points?: Point[]; // Only for leaf nodes
    isSplit?: boolean; // For KD-Tree split lines
    splitAxis?: 'x' | 'y';
}

export interface SearchResult {
    points: Point[];
    visitedNodes: number;
}

export interface ISpatialIndex {
    insert(point: Point): void;
    search(region: Region): SearchResult;
    getAllPoints(): Point[];
    getVisualizationData(): VisualNode[];
    getStats(): IndexStats;
    clear(): void;
}
