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
    if (value === null) return '#f0f0f0';
    const intensity = (value - 1) / 4; // Normalize to 0-1
    const hue = 120 * intensity; // Green to red gradient
    return `hsl(${hue}, 70%, 50%)`;
  };

  const getCellTextColor = (value: number | null): string => {
    if (value === null) return '#666';
    return value <= 2 ? '#fff' : '#000';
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
        <table className="matrix-table">
          <thead>
            <tr>
              <th></th>
              {genres.map((genre, index) => (
                <th key={index} className="genre-header">
                  {genre}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row, userIndex) => (
              <tr key={userIndex}>
                <td className="user-label">{users[userIndex]}</td>
                {row.map((value, genreIndex) => (
                  <td key={genreIndex} className="matrix-cell">
                    <input
                      type="number"
                      min="1"
                      max="5"
                      value={value || ''}
                      onChange={(e) => handleCellChange(userIndex, genreIndex, e.target.value)}
                      className="cell-input"
                      style={{
                        backgroundColor: getCellColor(value),
                        color: getCellTextColor(value),
                      }}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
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
