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
  const [showMath, setShowMath] = useState<boolean>(false);

  const handleFactorChange = (factorIndex: number, value: number) => {
    const newValues = [...factorValues];
    newValues[factorIndex] = value;
    setFactorValues(newValues);
  };

  const resetFactors = () => setFactorValues(factorValues.map(() => 0));

  const friendlyUser = (i: number) => {
    const names: Record<number, string> = { 0: 'Adam', 1: 'Bella', 2: 'Charlie', 3: 'Diana', 4: 'Ethan' };
    return names[i] ?? (users[i] || `User ${i+1}`);
  };

  const heatColor = (v: number) => {
    // Map value to color: red for negative, gray for 0, blue for positive
    const clamped = Math.max(-2, Math.min(2, v));
    if (clamped >= 0) {
      const t = clamped / 2; // 0..1
      // interpolate gray -> blue
      const r = Math.round(200 * (1 - t));
      const g = Math.round(210 * (1 - t));
      const b = Math.round(255 - 55 * (1 - t));
      return `rgb(${r},${g},${b})`;
    } else {
      const t = Math.abs(clamped) / 2; // 0..1
      // interpolate gray -> red
      const r = Math.round(255 - 55 * (1 - t));
      const g = Math.round(200 * (1 - t));
      const b = Math.round(200 * (1 - t));
      return `rgb(${r},${g},${b})`;
    }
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
  const predictedFromModel = data.reconstructed_matrix?.[selectedUser] || reconstructedProfile;
  const top3 = predictedFromModel
    .map((v, i) => ({ i, v }))
    .sort((a, b) => b.v - a.v)
    .slice(0, 3);

  return (
    <div className="matrix-factorization">
      <div className="algorithm-header">
        <h3>Matrix Factorization: The Latent Dimension Explorer</h3>
        <p>Matrix Factorization helps predict user preferences by learning hidden patterns from past behavior.</p>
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
          <div className="row-between">
            <h4>Latent Factor Controls</h4>
            <div className="controls-right">
              <label className="toggle-label">
                <input type="checkbox" checked={showMath} onChange={(e)=> setShowMath(e.target.checked)} /> Show calculation details
              </label>
              <button className="btn-reset" onClick={resetFactors} title="Reset all factor sliders to 0">Reset</button>
            </div>
          </div>
          {factorValues.map((value, index) => (
            <div key={index} className="factor-control">
              <label htmlFor={`factor-${index}`} title={`Factor ${index+1} controls a hidden taste dimension (e.g., Action/Sci‑Fi vs Drama)`}>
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
                title={`Adjust latent Factor ${index+1} for ${friendlyUser(selectedUser)}`}
              />
              {showMath && (
                <div className="math-note">Contribution = U[{friendlyUser(selectedUser)}, {index+1}] × Slider</div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="visualization-container">
        <div className="factor-matrices">
          <div className="matrix-display">
            <h4>User-Factor Matrix (how users relate to hidden features)</h4>
            <div className="matrix-grid">
              {data.user_factors.map((row, i) => (
                <div key={i} className="matrix-row">
                  <div className="row-label">{users[i]}</div>
                  {row.map((value, j) => (
                    <div
                      key={j}
                      className={`matrix-cell ${i === selectedUser ? 'selected' : ''}`}
                      style={{ backgroundColor: heatColor(value), color: Math.abs(value) > 1 ? 'white' : 'black' }}
                      title={`${friendlyUser(i)} • Factor ${j+1}: ${value.toFixed(2)}`}
                    >
                      {value.toFixed(2)}
                    </div>
                  ))}
                </div>
              ))}
            </div>
            {showMath && (
              <div className="math-formula">U[user, k] × V[k, genre] → score</div>
            )}
          </div>

          <div className="matrix-display">
            <h4>Genre-Factor Matrix (how genres relate to hidden features)</h4>
            <div className="matrix-grid">
              {data.genre_factors.map((row, i) => (
                <div key={i} className="matrix-row">
                  <div className="row-label">Factor {i + 1}</div>
                  {row.map((value, j) => (
                    <div
                      key={j}
                      className="matrix-cell"
                      style={{ backgroundColor: heatColor(value), color: Math.abs(value) > 1 ? 'white' : 'black' }}
                      title={`Factor ${i+1} • ${genres[j]}: ${value.toFixed(2)}`}
                    >
                      {value.toFixed(2)}
                    </div>
                  ))}
                </div>
              ))}
            </div>
            {showMath && (
              <div className="math-formula">score(user, genre) = Σ_k U[user,k] · V[k,genre]</div>
            )}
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
              <div className="top3">
                <div className="top3-title">Top Predicted Genres for {friendlyUser(selectedUser)}</div>
                <ul className="top3-list">
                  {top3.map(({i,v})=> (
                    <li key={i}><span className="g">{genres[i]}</span> <span className="s">{v.toFixed(1)}</span></li>
                  ))}
                </ul>
                {showMath && (
                  <div className="calc-section">
                    {top3.map(({ i, v }) => {
                      const u = data.user_factors[selectedUser];
                      const vcol = data.genre_factors.map(row => row[i]);
                      const prods = u.map((uv, k) => uv * vcol[k]);
                      const uStr = `[${u.map(n=>n.toFixed(2)).join(', ')}]`;
                      const vStr = `[${vcol.map(n=>n.toFixed(2)).join(', ')}]`;
                      const termsStr = u.map((uv, k) => `(${uv.toFixed(2)}×${vcol[k].toFixed(2)})`).join(' + ');
                      const prodsStr = prods.map(n=>n.toFixed(2)).join(' + ');
                      const sum = prods.reduce((s, x)=> s + x, 0);
                      return (
                        <div key={i} className="calc-box">
                          <div className="calc-header">{genres[i]} Score = {v.toFixed(2)}</div>
                          <div className="calc-code">= ( {friendlyUser(selectedUser)}'s Factors ) ⋅ ({genres[i]}'s Factors)</div>
                          <div className="calc-code">= {uStr} ⋅ {vStr}</div>
                          <div className="calc-code">= {termsStr}</div>
                          <div className="calc-code">= {prodsStr}</div>
                          <div className="calc-code">= <b>{sum.toFixed(2)}</b></div>
                        </div>
                      );
                    })}
                  </div>
                )}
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
