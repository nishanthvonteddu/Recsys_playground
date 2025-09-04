import React, { useState } from 'react';
import { UserItemMatrixData } from '../../types';
import './MatrixFactorization.css';

interface MatrixFactorizationProps {
  data: {
    user_factors: number[][];
    genre_factors: number[][];
    reconstructed_matrix: number[][];
    n_factors: number;
  };
  matrix: UserItemMatrixData;
  genres: string[];
  users: string[];
}

const MatrixFactorization: React.FC<MatrixFactorizationProps> = ({
  data,
  matrix,
  genres,
  users,
}) => {
  const [factorValues, setFactorValues] = useState<number[]>([0, 0, 0]);
  const [selectedUser, setSelectedUser] = useState<number>(0);

  const handleFactorChange = (factorIndex: number, value: number) => {
    const newValues = [...factorValues];
    newValues[factorIndex] = value;
    setFactorValues(newValues);
  };

  const getReconstructedProfile = () => {
    // This is a simplified reconstruction for demonstration
    // In reality, this would use the actual matrix multiplication
    const baseProfile = data.user_factors[selectedUser] || [0, 0, 0];
    return baseProfile.map((base, index) => 
      base + (factorValues[index] * 0.5) // Simplified scaling
    );
  };

  const reconstructedProfile = getReconstructedProfile();

  return (
    <div className="matrix-factorization">
      <div className="algorithm-header">
        <h3>Matrix Factorization: The Latent Dimension Explorer</h3>
        <p>Manipulate latent factors to see how they influence user taste profiles and recommendations.</p>
      </div>

      <div className="controls">
        <div className="user-selector">
          <label htmlFor="user-select">Select User:</label>
          <select
            id="user-select"
            value={selectedUser}
            onChange={(e) => setSelectedUser(parseInt(e.target.value))}
            className="select-input"
          >
            {users.map((user, index) => (
              <option key={index} value={index}>
                {user}
              </option>
            ))}
          </select>
        </div>

        <div className="factor-controls">
          <h4>Latent Factor Controls</h4>
          {factorValues.map((value, index) => (
            <div key={index} className="factor-control">
              <label htmlFor={`factor-${index}`}>
                Factor {index + 1}: {value.toFixed(2)}
              </label>
              <input
                id={`factor-${index}`}
                type="range"
                min="-2"
                max="2"
                step="0.1"
                value={value}
                onChange={(e) => handleFactorChange(index, parseFloat(e.target.value))}
                className="factor-slider"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="visualization-container">
        <div className="factor-matrices">
          <div className="matrix-display">
            <h4>User-Factor Matrix (10 × {data.n_factors})</h4>
            <div className="matrix-grid">
              {data.user_factors.map((row, i) => (
                <div key={i} className="matrix-row">
                  <div className="row-label">{users[i]}</div>
                  {row.map((value, j) => (
                    <div
                      key={j}
                      className={`matrix-cell ${i === selectedUser ? 'selected' : ''}`}
                      style={{ 
                        backgroundColor: `rgba(255, 107, 107, ${Math.abs(value) / 2})`,
                        color: Math.abs(value) > 1 ? 'white' : 'black'
                      }}
                    >
                      {value.toFixed(2)}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="matrix-display">
            <h4>Genre-Factor Matrix ({data.n_factors} × 5)</h4>
            <div className="matrix-grid">
              {data.genre_factors.map((row, i) => (
                <div key={i} className="matrix-row">
                  <div className="row-label">Factor {i + 1}</div>
                  {row.map((value, j) => (
                    <div
                      key={j}
                      className="matrix-cell"
                      style={{ 
                        backgroundColor: `rgba(76, 205, 196, ${Math.abs(value) / 2})`,
                        color: Math.abs(value) > 1 ? 'white' : 'black'
                      }}
                    >
                      {value.toFixed(2)}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="reconstruction-demo">
          <h4>Interactive Profile Reconstruction</h4>
          <div className="profile-comparison">
            <div className="profile-section">
              <h5>Original Profile</h5>
              <div className="profile-bars">
                {matrix[selectedUser].map((rating, index) => (
                  <div key={index} className="profile-bar">
                    <div className="genre-label">{genres[index]}</div>
                    <div className="bar-container">
                      <div 
                        className="bar-fill original"
                        style={{ width: `${((rating || 0) / 5) * 100}%` }}
                      ></div>
                      <span className="bar-value">{rating || 0}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="profile-section">
              <h5>Reconstructed Profile</h5>
              <div className="profile-bars">
                {reconstructedProfile.map((rating, index) => (
                  <div key={index} className="profile-bar">
                    <div className="genre-label">{genres[index]}</div>
                    <div className="bar-container">
                      <div 
                        className="bar-fill reconstructed"
                        style={{ width: `${Math.max(0, Math.min(100, (rating / 5) * 100))}%` }}
                      ></div>
                      <span className="bar-value">{rating.toFixed(1)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="algorithm-explanation">
        <h4>How Matrix Factorization Works:</h4>
        <ol>
          <li><strong>Dimensionality Reduction:</strong> Reduces the user-item matrix into lower-dimensional latent factors</li>
          <li><strong>User Factors:</strong> Each user is represented as a combination of {data.n_factors} latent factors</li>
          <li><strong>Item Factors:</strong> Each genre is represented as a combination of the same latent factors</li>
          <li><strong>Reconstruction:</strong> User preferences are reconstructed by multiplying user and item factors</li>
          <li><strong>Latent Space:</strong> Factors capture hidden patterns like "action-loving" or "drama-preferring"</li>
        </ol>
      </div>
    </div>
  );
};

export default MatrixFactorization;
