import React from 'react';
import { UserItemMatrixData } from '../types';
import './UserItemMatrix.css';

interface UserItemMatrixProps {
  matrix: UserItemMatrixData;
  genres: string[];
  users: string[];
  onChange: (matrix: UserItemMatrixData) => void;
  onScenarioLoad: (scenarioName: string) => void;
  onReset: () => void;
}

const UserItemMatrix: React.FC<UserItemMatrixProps> = ({
  matrix,
  genres,
  users,
  onChange,
  onScenarioLoad,
  onReset,
}) => {
  const handleCellChange = (userIndex: number, genreIndex: number, value: string) => {
    const newMatrix = matrix.map(row => [...row]);
    const numValue = value === '' ? null : parseInt(value, 10);
    
    // Validate input (1-5 or empty)
    if (numValue === null || (numValue >= 1 && numValue <= 5)) {
      newMatrix[userIndex][genreIndex] = numValue;
      onChange(newMatrix);
    }
  };

  const getCellColor = (value: number | null): string => {
    if (value === null) return '#f8fafc';
    const intensity = (value - 1) / 4; // Normalize to 0-1
    // Modern gradient: purple to blue to green
    if (intensity < 0.33) return `hsl(280, 60%, ${85 - intensity * 20}%)`;
    if (intensity < 0.66) return `hsl(220, 70%, ${75 - intensity * 15}%)`;
    return `hsl(160, 60%, ${65 - intensity * 10}%)`;
  };

  const getCellTextColor = (value: number | null): string => {
    if (value === null) return '#94a3b8';
    return value <= 2 ? '#ffffff' : '#1e293b';
  };

  const getBarWidth = (value: number | null): string => {
    if (value === null) return '0%';
    return `${((value - 1) / 4) * 100}%`;
  };

  return (
    <div className="user-item-matrix">
      <div className="matrix-controls">
        <button onClick={onReset} className="control-button">
          Reset to Default Seed
        </button>
        <div className="scenario-buttons">
          <button 
            onClick={() => onScenarioLoad('popularity_bias')} 
            className="scenario-button"
          >
            Popularity Bias
          </button>
          <button 
            onClick={() => onScenarioLoad('niche_community')} 
            className="scenario-button"
          >
            Niche Community
          </button>
        </div>
      </div>
      
      <div className="matrix-container">
        <div className="matrix-grid">
          {/* Header Row */}
          <div className="matrix-header">
            <div className="header-cell user-header"></div>
            {genres.map((genre, index) => (
              <div key={index} className="header-cell genre-header">
                <span className="genre-name">{genre}</span>
                <div className="genre-icon">
                  {index === 0 && '🎬'}
                  {index === 1 && '😄'}
                  {index === 2 && '🎭'}
                  {index === 3 && '🚀'}
                  {index === 4 && '👻'}
                </div>
              </div>
            ))}
          </div>

          {/* Data Rows */}
          {matrix.map((row, userIndex) => (
            <div key={userIndex} className="matrix-row">
              <div className="user-cell">
                <div className="user-avatar">
                  {users[userIndex].split(' ')[1]}
                </div>
                <span className="user-name">{users[userIndex]}</span>
              </div>
              {row.map((value, genreIndex) => (
                <div key={genreIndex} className="rating-cell">
                  <div className="rating-container">
                    <div className="rating-bar">
                      <div 
                        className="bar-fill"
                        style={{ 
                          width: getBarWidth(value),
                          backgroundColor: getCellColor(value)
                        }}
                      ></div>
                    </div>
                    <input
                      type="number"
                      min="1"
                      max="5"
                      value={value || ''}
                      onChange={(e) => handleCellChange(userIndex, genreIndex, e.target.value)}
                      className="rating-input"
                      placeholder="?"
                    />
                    <div className="rating-stars">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          className={`star ${value && star <= value ? 'active' : ''}`}
                          onClick={() => handleCellChange(userIndex, genreIndex, star.toString())}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      
      <div className="matrix-legend">
        <div className="legend-item">
          <div className="legend-color" style={{ backgroundColor: getCellColor(1) }}></div>
          <span>1 - Dislike</span>
        </div>
        <div className="legend-item">
          <div className="legend-color" style={{ backgroundColor: getCellColor(3) }}></div>
          <span>3 - Neutral</span>
        </div>
        <div className="legend-item">
          <div className="legend-color" style={{ backgroundColor: getCellColor(5) }}></div>
          <span>5 - Love</span>
        </div>
        <div className="legend-item">
          <div className="legend-color" style={{ backgroundColor: getCellColor(null) }}></div>
          <span>Empty - Unrated</span>
        </div>
      </div>
    </div>
  );
};

export default UserItemMatrix;
