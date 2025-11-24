import React from 'react';
import { Rectangle, CircleMarker, Polyline } from 'react-leaflet';
import type { VisualNode, Point } from '../../algorithms/interfaces';
import L from 'leaflet';

interface VisualizationLayerProps {
    nodes: VisualNode[];
    points: Point[];
    highlightedPoints?: Point[];
    queryPoint?: Point | null;
}

export const VisualizationLayer: React.FC<VisualizationLayerProps> = ({ nodes, points, highlightedPoints = [], queryPoint }) => {
    // We need to convert our cartesian coordinates (x, y) to LatLng.
    // Assuming our (x, y) are directly LatLng for this demo, or projected.
    // If x is Longitude and y is Latitude:
    // Leaflet uses [Lat, Lng].

    return (
        <>
            {/* Render Index Structure (Nodes/Regions) */}
            {nodes.map((node) => {
                const bounds: L.LatLngBoundsExpression = [
                    [node.y, node.x],
                    [node.y + node.height, node.x + node.width]
                ];

                return (
                    <React.Fragment key={node.id}>
                        {/* Draw boundary */}
                        <Rectangle
                            bounds={bounds}
                            pathOptions={{
                                color: node.type === 'leaf' ? 'green' : 'blue',
                                weight: 1,
                                fillOpacity: 0.05
                            }}
                        />
                    </React.Fragment>
                );
            })}

            {/* Render Points */}
            {points.map((p) => (
                <CircleMarker
                    key={p.id}
                    center={[p.y, p.x]}
                    radius={4}
                    pathOptions={{ color: 'red', fillOpacity: 0.8 }}
                />
            ))}

            {/* Render Highlighted Points (Search Results) */}
            {highlightedPoints.map((p) => (
                <CircleMarker
                    key={`highlight-${p.id}`}
                    center={[p.y, p.x]}
                    radius={6}
                    pathOptions={{ color: 'yellow', fillColor: 'yellow', fillOpacity: 0.8 }}
                />
            ))}

            {/* Render Query Point and Connection Line */}
            {queryPoint && highlightedPoints && highlightedPoints.length > 0 && (
                <>
                    <CircleMarker
                        center={[queryPoint.y, queryPoint.x]}
                        radius={6}
                        pathOptions={{ color: 'orange', fillColor: 'orange', fillOpacity: 0.8 }}
                    />
                    {highlightedPoints.map(p => (
                        <Polyline
                            key={`line-${p.id}`}
                            positions={[
                                [queryPoint.y, queryPoint.x],
                                [p.y, p.x]
                            ]}
                            pathOptions={{ color: 'orange', dashArray: '5, 10', weight: 2 }}
                        />
                    ))}
                </>
            )}
        </>
    );
};
