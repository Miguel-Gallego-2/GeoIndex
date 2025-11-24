# GeoIndex Explorer

GeoIndex Explorer is an interactive web application designed to visualize and compare the performance of different spatial indexing algorithms. It allows users to understand how these structures work by visualizing their partitioning strategies and measuring their efficiency in real-time.

## Features

*   **Interactive Map**: Built with React Leaflet to visualize spatial data and index structures.
*   **Multiple Algorithms**:
    *   **KD-Tree**: Binary space partitioning using alternating dimensions.
    *   **Quadtree**: Recursive decomposition of space into four quadrants.
    *   **Grid File**: Fixed grid-based spatial indexing.
    *   **R-Tree**: Hierarchy of bounding rectangles (MBRs).
*   **Real-Time Comparison**: Run queries across all algorithms simultaneously and compare:
    *   **Construction Time**: Time taken to build the index.
    *   **Query Time**: Time taken to execute searches.
    *   **Efficiency**: Number of nodes visited (simulating disk I/O).
*   **Query Modes**:
    *   **Range Search**: Find points within a rectangular area.
    *   **Nearest Neighbor (KNN)**: Find the closest point to a location.
    *   **Polygon Search**: Find points within a custom polygon.
*   **Data Sources**:
    *   **Random Generation**: Generate random points for stress testing.
    *   **Real Data**: Load real-world locations from Medellin, Colombia (Metro stations, Universities, etc.).
*   **Performance Charts**: Visual analytics for comparing algorithm performance.

## Getting Started

### Prerequisites

*   Node.js (v16 or higher)
*   npm

### Installation

1.  Clone the repository:
    ```bash
    git clone https://github.com/yourusername/geoindex-explorer.git
    cd geoindex-explorer
    ```

2.  Install dependencies:
    ```bash
    npm install
    ```

3.  Run the development server:
    ```bash
    npm run dev
    ```

4.  Open your browser and navigate to `http://localhost:5173`.

## Technologies Used

*   **Frontend**: React, TypeScript, Vite
*   **Map**: React Leaflet, Leaflet
*   **Styling**: Tailwind CSS
*   **Charts**: Recharts
*   **Icons**: Lucide React

## License

This project is licensed under the MIT License.
