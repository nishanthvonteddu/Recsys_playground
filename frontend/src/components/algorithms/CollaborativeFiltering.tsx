import React, { useState, useRef, useEffect } from 'react';
import * as d3 from 'd3';
import { UserItemMatrixData } from '../../types';
import './CollaborativeFiltering.css';

interface CollaborativeFilteringProps {
  data: {
    user_similarity_matrix: number[][];
    top_similar_users: {
      [key: string]: {
        similar_users: string[];
        similarities: number[];
      };
    };
  };
  matrix: UserItemMatrixData;
  genres: string[];
  users: string[];
}

const CollaborativeFiltering: React.FC<CollaborativeFilteringProps> = ({
  data,
  matrix,
  genres,
  users,
}) => {
  const [selectedUser, setSelectedUser] = useState<number | null>(null);
  const [kValue, setKValue] = useState<number>(3);
  const svgRef = useRef<SVGSVGElement>(null);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<Element, unknown> | null>(null);

  useEffect(() => {
    if (svgRef.current && data.user_similarity_matrix) {
      drawNetworkGraph();
    }
  }, [data, selectedUser, kValue]);

  const drawNetworkGraph = () => {
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const width = 600;
    const height = 400;
    const margin = { top: 20, right: 20, bottom: 20, left: 20 };

    svg.attr("width", width).attr("height", height);

    const g = svg.append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Create zoom layer inside margins; this group will be transformed
    const zoomLayer = g.append("g").attr("class", "zoom-layer");

    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    // Removed axes/scales for a cleaner network view

    // Setup zoom/pan behavior
    const zoomBehavior = d3.zoom<Element, unknown>()
      .scaleExtent([0.5, 4])
      .on("zoom", (event) => {
        zoomLayer.attr("transform", event.transform.toString());
      });
    svg.call(zoomBehavior as any);
    zoomBehaviorRef.current = zoomBehavior as any;

    // Removed grid and axes

    // Create force simulation
    const simulation = d3.forceSimulation()
      .force("link", d3.forceLink().id((d: any) => d.id).distance(100))
      .force("charge", d3.forceManyBody().strength(-300))
      .force("center", d3.forceCenter(innerWidth / 2, innerHeight / 2));

    // Prepare nodes
    const nodes = users.map((user, index) => ({
      id: `user_${String.fromCharCode(65 + index)}`, // A, B, C, D, E
      label: user,
      index: index,
      isSelected: selectedUser === index,
    }));

    // Prepare links based on similarity
    const links: any[] = [];
    if (selectedUser !== null) {
      const userKey = `user_${String.fromCharCode(65 + selectedUser)}`;
      const topSimilar = data.top_similar_users[userKey];
      if (topSimilar) {
        topSimilar.similar_users.slice(0, kValue).forEach((similarUser, index) => {
          links.push({
            source: userKey,
            target: similarUser,
            similarity: topSimilar.similarities[index],
            distance: 1 - topSimilar.similarities[index],
          });
        });
      }
    }

    // Add links to simulation
    const link = zoomLayer.append("g")
      .selectAll("line")
      .data(links)
      .enter().append("line")
      .attr("stroke", "#999")
      .attr("stroke-opacity", 0.6)
      .attr("stroke-width", (d: any) => Math.sqrt(d.similarity * 5));

    // Distance labels at link midpoints
    const linkLabels = zoomLayer
      .append('g')
      .attr('class', 'link-labels')
      .selectAll('text')
      .data(links)
      .enter()
      .append('text')
      .attr('class', 'link-label')
      .text((d: any) => d.distance.toFixed(2));

    // Add nodes
    const node = zoomLayer.append("g")
      .selectAll("circle")
      .data(nodes)
      .enter().append("circle")
      .attr("r", (d: any) => d.isSelected ? 15 : 10)
      .attr("fill", (d: any) => d.isSelected ? "#ff6b6b" : "#4ecdc4")
      .attr("stroke", "#fff")
      .attr("stroke-width", 2)
      .style("cursor", "pointer")
      .on("click", (event, d: any) => {
        setSelectedUser(d.index);
      })
      .on('mouseover', function (event, d: any) {
        crosshairV
          .attr('x1', d.x)
          .attr('x2', d.x)
          .attr('y1', 0)
          .attr('y2', innerHeight)
          .style('display', 'block');
        crosshairH
          .attr('y1', d.y)
          .attr('y2', d.y)
          .attr('x1', 0)
          .attr('x2', innerWidth)
          .style('display', 'block');
      })
      .on('mouseout', function () {
        crosshairV.style('display', 'none');
        crosshairH.style('display', 'none');
      });

    // Add labels
    const label = zoomLayer.append("g")
      .selectAll("text")
      .data(nodes)
      .enter().append("text")
      .text((d: any) => d.label)
      .attr("text-anchor", "middle")
      .attr("dy", 4)
      .attr("font-size", "12px")
      .attr("font-weight", (d: any) => d.isSelected ? "bold" : "normal")
      .attr("fill", (d: any) => d.isSelected ? "#ff6b6b" : "#333");

    // Crosshair guides
    const crosshairLayer = zoomLayer.append('g').attr('class', 'crosshair');
    const crosshairV = crosshairLayer
      .append('line')
      .attr('class', 'crosshair-line')
      .style('display', 'none');
    const crosshairH = crosshairLayer
      .append('line')
      .attr('class', 'crosshair-line')
      .style('display', 'none');

    // Update simulation
    simulation.nodes(nodes as any);
    (simulation.force("link") as any)?.links(links);
    simulation.on("tick", () => {
      link
        .attr("x1", (d: any) => d.source.x)
        .attr("y1", (d: any) => d.source.y)
        .attr("x2", (d: any) => d.target.x)
        .attr("y2", (d: any) => d.target.y);

      node
        .attr("cx", (d: any) => d.x)
        .attr("cy", (d: any) => d.y);

      label
        .attr("x", (d: any) => d.x)
        .attr("y", (d: any) => d.y);

      // Position link distance labels at midpoints
      linkLabels
        .attr('x', (d: any) => (d.source.x + d.target.x) / 2)
        .attr('y', (d: any) => (d.source.y + d.target.y) / 2);
    });
  };

  // Zoom control handlers
  const handleZoomIn = () => {
    const svg = d3.select(svgRef.current);
    const zoom = zoomBehaviorRef.current;
    if (zoom) svg.transition().duration(200).call(zoom.scaleBy as any, 1.2);
  };

  const handleZoomOut = () => {
    const svg = d3.select(svgRef.current);
    const zoom = zoomBehaviorRef.current;
    if (zoom) svg.transition().duration(200).call(zoom.scaleBy as any, 1 / 1.2);
  };

  const handleZoomReset = () => {
    const svg = d3.select(svgRef.current);
    const zoom = zoomBehaviorRef.current;
    if (zoom) svg.transition().duration(200).call(zoom.transform as any, d3.zoomIdentity);
  };

  const getSelectedUserInfo = () => {
    if (selectedUser === null) return null;
    
    const userKey = `user_${String.fromCharCode(65 + selectedUser)}`;
    const userData = data.top_similar_users[userKey];
    
    if (!userData) return null;

    return {
      user: users[selectedUser],
      similarUsers: userData.similar_users.slice(0, kValue).map((user, index) => ({
        user: user.replace('user_', 'User '),
        similarity: userData.similarities[index],
      })),
    };
  };

  const selectedUserInfo = getSelectedUserInfo();

  return (
    <div className="collaborative-filtering">
      <div className="algorithm-header">
        <h3>Collaborative Filtering: The Social Network</h3>
        <p>Click on any user node to see their most similar neighbors based on rating patterns.</p>
      </div>

      <div className="controls">
        <div className="control-group">
          <label htmlFor="k-value">Number of Neighbors (K):</label>
          <input
            id="k-value"
            type="range"
            min="1"
            max="5"
            value={kValue}
            onChange={(e) => setKValue(parseInt(e.target.value))}
            className="slider"
          />
          <span className="slider-value">{kValue}</span>
        </div>
      </div>

      <div className="visualization-container">
        <div className="network-graph">
          <h4>User Similarity Network</h4>
          <svg ref={svgRef}></svg>
          <div className="zoom-controls">
            <button className="zoom-btn" onClick={handleZoomOut}>−</button>
            <button className="zoom-btn" onClick={handleZoomIn}>+</button>
            <button className="zoom-btn reset" onClick={handleZoomReset}>Reset</button>
          </div>
          <div className="graph-legend">
            <div className="legend-item">
              <div className="legend-circle selected"></div>
              <span>Selected User</span>
            </div>
            <div className="legend-item">
              <div className="legend-circle normal"></div>
              <span>Other Users</span>
            </div>
            <div className="legend-item">
              <div className="legend-line"></div>
              <span>Similarity Connection</span>
            </div>
          </div>
        </div>

        {selectedUserInfo && (
          <div className="user-details">
            <h4>Selected User: {selectedUserInfo.user}</h4>
            <div className="similar-users-list">
              <h5>Top {kValue} Most Similar Users:</h5>
              {selectedUserInfo.similarUsers.map((similar, index) => (
                <div key={index} className="similar-user-item">
                  <span className="user-name">{similar.user}</span>
                  <span className="similarity-score">
                    Similarity: {similar.similarity.toFixed(3)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="algorithm-explanation">
        <h4>How Collaborative Filtering Works:</h4>
        <ol>
          <li><strong>User-User Similarity:</strong> Calculates cosine similarity between user rating vectors</li>
          <li><strong>Neighbor Selection:</strong> Finds the K most similar users to the target user</li>
          <li><strong>Recommendation Generation:</strong> Uses weighted average of neighbor ratings for unrated items</li>
          <li><strong>Social Network Effect:</strong> Users with similar tastes form clusters in the network</li>
        </ol>
      </div>
    </div>
  );
};

export default CollaborativeFiltering;
