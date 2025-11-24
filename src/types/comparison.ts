export interface AlgorithmQueryResult {
    algorithmName: string;
    visitedNodes: number;
    queryTime: number;
    resultCount: number;
}

export interface BuildTimeStats {
    kdtree: number;
    quadtree: number;
    gridfile: number;
    rtree: number;
}

export interface QueryHistory {
    timestamp: number;
    queryType: 'range' | 'knn' | 'polygon';
    results: AlgorithmQueryResult[];
}
