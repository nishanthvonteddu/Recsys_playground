import React, { useState, useRef, useEffect } from 'react';
import * as d3 from 'd3';
import { UserItemMatrixData } from '../../types';
import './ContentBasedFiltering.css';

interface ContentBasedFilteringProps {
  data: {
    user_genre_matrix: number[][];
    genre_similarity_matrix: number[][];
  };
  matrix: UserItemMatrixData;
  genres: string[];
  users: string[];
}

const ContentBasedFiltering: React.FC<ContentBasedFilteringProps> = ({
  data,
  matrix,
  genres,
  users,
}) => {
  const [selectedUser, setSelectedUser] = useState<number | null>(null);
  const [distanceMetric, setDistanceMetric] = useState<string>('cosine');
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (svgRef.current && data.user_genre_matrix) {
      drawScatterPlot();
    }
  }, [data, selectedUser, distanceMetric]);

  const drawScatterPlot = () => {
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const width = 600;
    const height = 400;
    const margin = { top: 20, right: 20, bottom: 40, left: 40 };

    svg.attr("width", width).attr("height", height);

    const g = svg.append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    // Perform projection that adapts to selected distance metric
    const userProfiles = data.user_genre_matrix;

    const projectPoint = (p: number[]) => {
      const [a, c, d, s, h] = [p[0], p[1], p[2], p[3], p[4]];
      if (distanceMetric === 'euclidean') {
        const mean = (a + c + d + s + h) / 5;
        const aa = a - mean, cc = c - mean, dd = d - mean, ss = s - mean, hh = h - mean;
        return {
          x: aa + 0.6 * cc - 0.4 * dd,
          y: ss + 0.5 * hh - 0.2 * aa,
        };
      } else if (distanceMetric === 'manhattan') {
        // Use absolute-difference based axes to reflect L1 influence
        return {
          x: Math.abs(a - d) + 0.5 * Math.abs(c - h),
          y: Math.abs(s - a) + 0.3 * Math.abs(h - d) - 0.2 * Math.abs(c - a),
        };
      } else {
        // cosine: normalize first, then combine
        const mag = Math.sqrt(a*a + c*c + d*d + s*s + h*h) || 1;
        const na = a / mag, nc = c / mag, nd = d / mag, ns = s / mag, nh = h / mag;
        return {
          x: na + 0.7 * nc - 0.4 * nd,
          y: ns + 0.6 * nh - 0.2 * na,
        };
      }
    };

    const projectedData = userProfiles.map((profile, index) => {
      const p = projectPoint(profile);
      return {
        x: p.x,
        y: p.y,
        user: users[index],
        index: index,
        profile: profile,
        isSelected: selectedUser === index,
      };
    });

    // Set up scales
    const xExtent = d3.extent(projectedData, d => d.x) as [number, number];
    const yExtent = d3.extent(projectedData, d => d.y) as [number, number];
    
    const xScale = d3.scaleLinear()
      .domain(xExtent)
      .range([0, innerWidth]);
    
    const yScale = d3.scaleLinear()
      .domain(yExtent)
      .range([innerHeight, 0]);

    // Add axes
    g.append("g")
      .attr("transform", `translate(0,${innerHeight})`)
      .call(d3.axisBottom(xScale))
      .append("text")
      .attr("x", innerWidth / 2)
      .attr("y", 30)
      .attr("fill", "black")
      .style("text-anchor", "middle")
      .text("Taste Dimension 1 (Action/Comedy)");

    g.append("g")
      .call(d3.axisLeft(yScale))
      .append("text")
      .attr("transform", "rotate(-90)")
      .attr("y", -20)
      .attr("x", -innerHeight / 2)
      .attr("fill", "black")
      .style("text-anchor", "middle")
      .text("Taste Dimension 2 (Sci-Fi/Horror)");

    // Add points
    g.selectAll("circle")
      .data(projectedData)
      .enter().append("circle")
      .attr("cx", d => xScale(d.x))
      .attr("cy", d => yScale(d.y))
      .attr("r", d => d.isSelected ? 12 : 8)
      .attr("fill", d => d.isSelected ? "#ff6b6b" : "#4ecdc4")
      .attr("stroke", "#fff")
      .attr("stroke-width", 2)
      .style("cursor", "pointer")
      .on("click", (event, d) => {
        setSelectedUser(d.index);
      });

    // Add labels
    g.selectAll("text")
      .data(projectedData)
      .enter().append("text")
      .attr("x", d => xScale(d.x))
      .attr("y", d => yScale(d.y) - 15)
      .attr("text-anchor", "middle")
      .attr("font-size", "10px")
      .attr("font-weight", d => d.isSelected ? "bold" : "normal")
      .attr("fill", d => d.isSelected ? "#ff6b6b" : "#333")
      .text(d => d.user);
  };

  const getSelectedUserProfile = () => {
    if (selectedUser === null) return null;
    
    return {
      user: users[selectedUser],
      profile: data.user_genre_matrix[selectedUser],
      genres: genres,
    };
  };

  const selectedUserProfile = getSelectedUserProfile();

  return (
    <div className="content-based-filtering">
      <div className="algorithm-header">
        <h3>Content-Based Filtering: The Taste Space</h3>
        <p>Click on any point in the scatter plot to see user taste profiles and genre preferences.</p>
      </div>

      <div className="controls">
        <div className="control-group">
          <label htmlFor="distance-metric">Distance Metric:</label>
          <select
            id="distance-metric"
            value={distanceMetric}
            onChange={(e) => setDistanceMetric(e.target.value)}
            className="select-input"
          >
            <option value="cosine">Cosine Similarity</option>
            <option value="euclidean">Euclidean Distance</option>
            <option value="manhattan">Manhattan Distance</option>
          </select>
        </div>
      </div>

      <div className="visualization-container">
        <div className="scatter-plot">
          <h4>User Taste Space (2D Projection)</h4>
          <svg ref={svgRef}></svg>
          <div className="plot-legend">
            <div className="legend-item">
              <div className="legend-circle selected"></div>
              <span>Selected User</span>
            </div>
            <div className="legend-item">
              <div className="legend-circle normal"></div>
              <span>Other Users</span>
            </div>
          </div>
        </div>

        {selectedUserProfile && (
          <div className="user-profile">
            <h4>User Profile: {selectedUserProfile.user}</h4>
            <div className="profile-bars">
              {selectedUserProfile.profile.map((rating, index) => (
                <div key={index} className="profile-bar">
                  <div className="genre-label">{selectedUserProfile.genres[index]}</div>
                  <div className="bar-container">
                    <div 
                      className="bar-fill"
                      style={{ width: `${(rating / 5) * 100}%` }}
                    ></div>
                    <span className="bar-value">{rating}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="algorithm-explanation">
        <h4>How Content-Based Filtering Works:</h4>
        <ol>
          <li><strong>User Profiling:</strong> Creates taste profiles based on genre preferences</li>
          <li><strong>Feature Extraction:</strong> Each user is represented as a vector of genre ratings</li>
          <li><strong>Similarity Calculation:</strong> Uses distance metrics to find similar users</li>
          <li><strong>Recommendation:</strong> Suggests items liked by users with similar taste profiles</li>
        </ol>
      </div>
    </div>
  );
};

export default ContentBasedFiltering;
