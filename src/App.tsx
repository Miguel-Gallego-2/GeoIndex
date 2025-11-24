import { useState, useEffect, useMemo } from 'react';
import { MapComponent } from './components/Map/MapComponent';
import { VisualizationLayer } from './components/Map/VisualizationLayer';
import { QueryInteraction } from './components/Map/QueryInteraction';
import { ControlPanel } from './components/Controls/ControlPanel';
import { ComparisonBar } from './components/Comparison/ComparisonBar';
import { PerformanceCharts } from './components/Comparison/PerformanceCharts';
import { KDTree } from './algorithms/KDTree';
import { QuadTree } from './algorithms/QuadTree';
import { GridFile } from './algorithms/GridFile';
import { RTree } from './algorithms/RTree';
import type { Point, Region, ISpatialIndex } from './algorithms/interfaces';
import type { AlgorithmQueryResult, BuildTimeStats, QueryHistory } from './types/comparison';
import { MEDELLIN_DATA } from './data/medellinData';

// Initial Bounds (Medellin, Colombia)
// x: Lng, y: Lat
const INITIAL_BOUNDS: Region = { x: -75.575, y: 6.260, width: 0.4, height: 0.4 };

interface AllIndexes {
  kdtree: ISpatialIndex;
  quadtree: ISpatialIndex;
  gridfile: ISpatialIndex;
  rtree: ISpatialIndex;
}

function App() {
  const [algorithm, setAlgorithm] = useState('quadtree');
  const [points, setPoints] = useState<Point[]>([]);
  const [indexes, setIndexes] = useState<AllIndexes | null>(null);
  const [highlightedPoints, setHighlightedPoints] = useState<Point[]>([]);
  const [queryMode, setQueryMode] = useState<'none' | 'range' | 'knn' | 'polygon'>('none');
  const [comparisonResults, setComparisonResults] = useState<AlgorithmQueryResult[] | null>(null);
  const [buildTimes, setBuildTimes] = useState<BuildTimeStats>({ kdtree: 0, quadtree: 0, gridfile: 0, rtree: 0 });
  const [queryHistory, setQueryHistory] = useState<QueryHistory[]>([]);
  const [queryPoint, setQueryPoint] = useState<Point | null>(null);
  const [showCharts, setShowCharts] = useState(false);

  // Initialize all 4 indexes
  useEffect(() => {
    const start = performance.now();
    const kdtree = new KDTree(INITIAL_BOUNDS);
    const kdTime = performance.now() - start;

    const start2 = performance.now();
    const quadtree = new QuadTree(INITIAL_BOUNDS);
    const quadTime = performance.now() - start2;

    const start3 = performance.now();
    const gridfile = new GridFile(INITIAL_BOUNDS);
    const gridTime = performance.now() - start3;

    const start4 = performance.now();
    const rtree = new RTree();
    const rtreeTime = performance.now() - start4;

    // Re-insert existing points
    points.forEach(p => {
      kdtree.insert(p);
      quadtree.insert(p);
      gridfile.insert(p);
      rtree.insert(p);
    });

    setIndexes({ kdtree, quadtree, gridfile, rtree });
    setBuildTimes({
      kdtree: kdTime,
      quadtree: quadTime,
      gridfile: gridTime,
      rtree: rtreeTime
    });
  }, [points.length === 0]); // Reset when points cleared



  const handleLoadData = (realData: boolean = false) => {
    if (!indexes) return;

    let newPoints: Point[] = [];

    if (realData) {
      // Use predefined Medellin data
      // Filter out points that might already exist to avoid exact duplicates if clicked multiple times
      // or just add them. Let's just add them for now, or maybe clear first?
      // The user might want to add to existing.
      // Let's add them.
      newPoints = MEDELLIN_DATA.map(p => ({ ...p, id: `${p.id}-${Date.now()}` })); // Ensure unique IDs
    } else {
      // Generate random points
      for (let i = 0; i < 50; i++) {
        newPoints.push({
          x: INITIAL_BOUNDS.x + Math.random() * INITIAL_BOUNDS.width,
          y: INITIAL_BOUNDS.y + Math.random() * INITIAL_BOUNDS.height,
          id: Math.random().toString(36).substr(2, 9)
        });
      }
    }

    const start1 = performance.now();
    newPoints.forEach(p => indexes.kdtree.insert(p));
    const time1 = performance.now() - start1;

    const start2 = performance.now();
    newPoints.forEach(p => indexes.quadtree.insert(p));
    const time2 = performance.now() - start2;

    const start3 = performance.now();
    newPoints.forEach(p => indexes.gridfile.insert(p));
    const time3 = performance.now() - start3;

    const start4 = performance.now();
    newPoints.forEach(p => indexes.rtree.insert(p));
    const time4 = performance.now() - start4;

    setBuildTimes(prev => ({
      kdtree: prev.kdtree + time1,
      quadtree: prev.quadtree + time2,
      gridfile: prev.gridfile + time3,
      rtree: prev.rtree + time4
    }));

    // Force update
    setIndexes({ ...indexes });
    setPoints(prev => [...prev, ...newPoints]);
  };

  const handleClear = () => {
    if (indexes) {
      indexes.kdtree.clear();
      indexes.quadtree.clear();
      indexes.gridfile.clear();
      indexes.rtree.clear();
    }
    setPoints([]);
    setHighlightedPoints([]);
    setQueryPoint(null);
    setComparisonResults(null);
    setQueryHistory([]);
  };

  const runQueryOnAllIndexes = (queryFn: (idx: ISpatialIndex) => Point[]) => {
    if (!indexes) return;

    const results: AlgorithmQueryResult[] = [];

    // KD-Tree
    const start1 = performance.now();
    const kdResult = queryFn(indexes.kdtree);
    const kdTime = performance.now() - start1;
    results.push({
      algorithmName: 'KD-Tree',
      visitedNodes: 0, // Will be updated if search returns this
      queryTime: kdTime,
      resultCount: kdResult.length
    });

    // QuadTree
    const start2 = performance.now();
    const quadResult = queryFn(indexes.quadtree);
    const quadTime = performance.now() - start2;
    results.push({
      algorithmName: 'QuadTree',
      visitedNodes: 0,
      queryTime: quadTime,
      resultCount: quadResult.length
    });

    // GridFile
    const start3 = performance.now();
    const gridResult = queryFn(indexes.gridfile);
    const gridTime = performance.now() - start3;
    results.push({
      algorithmName: 'Grid File',
      visitedNodes: 0,
      queryTime: gridTime,
      resultCount: gridResult.length
    });

    // R-Tree
    const start4 = performance.now();
    const rtreeResult = queryFn(indexes.rtree);
    const rtreeTime = performance.now() - start4;
    results.push({
      algorithmName: 'R-Tree',
      visitedNodes: 0,
      queryTime: rtreeTime,
      resultCount: rtreeResult.length
    });

    return { results, points: kdResult }; // Use first result for highlighting
  };

  const handleRangeQuery = (region: Region) => {
    if (!indexes) return;

    const results: AlgorithmQueryResult[] = [];

    // KD-Tree
    const start1 = performance.now();
    const kdResult = indexes.kdtree.search(region);
    const kdTime = performance.now() - start1;
    results.push({
      algorithmName: 'KD-Tree',
      visitedNodes: kdResult.visitedNodes,
      queryTime: kdTime,
      resultCount: kdResult.points.length
    });

    // QuadTree
    const start2 = performance.now();
    const quadResult = indexes.quadtree.search(region);
    const quadTime = performance.now() - start2;
    results.push({
      algorithmName: 'QuadTree',
      visitedNodes: quadResult.visitedNodes,
      queryTime: quadTime,
      resultCount: quadResult.points.length
    });

    // GridFile
    const start3 = performance.now();
    const gridResult = indexes.gridfile.search(region);
    const gridTime = performance.now() - start3;
    results.push({
      algorithmName: 'Grid File',
      visitedNodes: gridResult.visitedNodes,
      queryTime: gridTime,
      resultCount: gridResult.points.length
    });

    // R-Tree
    const start4 = performance.now();
    const rtreeResult = indexes.rtree.search(region);
    const rtreeTime = performance.now() - start4;
    results.push({
      algorithmName: 'R-Tree',
      visitedNodes: rtreeResult.visitedNodes,
      queryTime: rtreeTime,
      resultCount: rtreeResult.points.length
    });

    setHighlightedPoints(kdResult.points);
    setComparisonResults(results);

    // Add to history
    setQueryHistory(prev => [...prev, {
      timestamp: Date.now(),
      queryType: 'range',
      results
    }]);
  };

  const handleKnnQuery = (point: Point) => {
    if (points.length === 0) return;

    const queryFn = () => {
      let closest: Point | null = null;
      let minDist = Infinity;

      points.forEach(p => {
        const dist = Math.sqrt(Math.pow(p.x - point.x, 2) + Math.pow(p.y - point.y, 2));
        if (dist < minDist) {
          minDist = dist;
          closest = p;
        }
      });

      return closest ? [closest] : [];
    };

    const result = runQueryOnAllIndexes(() => queryFn());

    if (result) {
      setQueryPoint(point);
      setHighlightedPoints(result.points);
      setComparisonResults(result.results);

      // Add to history
      setQueryHistory(prev => [...prev, {
        timestamp: Date.now(),
        queryType: 'knn',
        results: result.results
      }]);
    }
  };

  const handlePolygonQuery = (polyPoints: Point[]) => {
    const isPointInPolygon = (p: Point, polygon: Point[]) => {
      let inside = false;
      for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
        const xi = polygon[i].x, yi = polygon[i].y;
        const xj = polygon[j].x, yj = polygon[j].y;

        const intersect = ((yi > p.y) !== (yj > p.y))
          && (p.x < (xj - xi) * (p.y - yi) / (yj - yi) + xi);
        if (intersect) inside = !inside;
      }
      return inside;
    };

    const queryFn = () => points.filter(p => isPointInPolygon(p, polyPoints));

    const result = runQueryOnAllIndexes(() => queryFn());

    if (result) {
      setHighlightedPoints(result.points);
      setComparisonResults(result.results);

      // Add to history
      setQueryHistory(prev => [...prev, {
        timestamp: Date.now(),
        queryType: 'polygon',
        results: result.results
      }]);
    }
  };

  // Get visualization data for current algorithm
  const currentIndex = indexes ? indexes[algorithm as keyof AllIndexes] : null;
  const visuals = useMemo(() => {
    return currentIndex ? currentIndex.getVisualizationData() : [];
  }, [currentIndex, points]);

  const stats = currentIndex ? currentIndex.getStats() : null;

  return (
    <div className="h-screen w-screen flex flex-col relative overflow-hidden">
      <div className="flex-1 flex relative overflow-hidden">
        <div className="flex-1 relative h-full">
          <MapComponent center={[6.260, -75.575]} zoom={13}>
            <VisualizationLayer
              nodes={visuals}
              points={points}
              highlightedPoints={highlightedPoints}
              queryPoint={queryPoint}
            />
            <QueryInteraction
              mode={queryMode}
              onRangeQuery={handleRangeQuery}
              onKnnQuery={handleKnnQuery}
              onPolygonQuery={handlePolygonQuery}
            />
          </MapComponent>

        </div>

        <PerformanceCharts
          buildTimes={buildTimes}
          queryHistory={queryHistory}
          isOpen={showCharts}
          onToggle={() => setShowCharts(!showCharts)}
        />
      </div>

      <div className="absolute top-4 right-4 z-[2000] flex flex-col gap-2 pointer-events-none">
        <div className="pointer-events-auto">
          <ControlPanel
            algorithm={algorithm}
            setAlgorithm={setAlgorithm}
            stats={stats}
            onLoadData={handleLoadData}
            onClear={handleClear}
            queryMode={queryMode}
            setQueryMode={setQueryMode}
          />
        </div>
      </div>

      <ComparisonBar results={comparisonResults} />
    </div>
  );
}

export default App;
