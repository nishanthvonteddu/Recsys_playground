import React, { useState } from 'react';
import { UserItemMatrixData } from '../../types';
import './SessionBasedRecommender.css';

interface SessionBasedRecommenderProps {
  data: {
    transition_matrix: number[][];
    raw_counts?: number[][];
    genre_names: string[];
  };
  matrix: UserItemMatrixData;
  genres: string[];
  users: string[];
}

const SessionBasedRecommender: React.FC<SessionBasedRecommenderProps> = ({
  data,
  matrix,
  genres,
  users,
}) => {
  const [sessionSequence, setSessionSequence] = useState<string[]>([]);
  const [currentRecommendations, setCurrentRecommendations] = useState<{genre: string, probability: number}[]>([]);
  const [hoverCell, setHoverCell] = useState<{row:number; col:number; x:number; y:number} | null>(null);
  const hoverTimerRef = React.useRef<number | null>(null);
  const [showHelp, setShowHelp] = useState<boolean>(false);

  const handleGenreClick = (genre: string) => {
    const newSequence = [...sessionSequence, genre];
    setSessionSequence(newSequence);
    
    // Calculate next recommendations based on transition probabilities
    const lastGenreIndex = data.genre_names.indexOf(genre);
    if (lastGenreIndex !== -1) {
      const transitionProbs = data.transition_matrix[lastGenreIndex];
      const recommendations = transitionProbs
        .map((prob, index) => ({
          genre: data.genre_names[index],
          probability: prob,
        }))
        .sort((a, b) => b.probability - a.probability)
        .slice(0, 3); // Top 3 recommendations
      
      setCurrentRecommendations(recommendations);
    }
  };

  const clearSession = () => {
    setSessionSequence([]);
    setCurrentRecommendations([]);
  };

  const loadExample = () => {
    const example = [data.genre_names[0], data.genre_names[2], data.genre_names[3]];
    setSessionSequence(example);
    // trigger recommendations for last genre
    const last = example[example.length - 1];
    handleGenreClick(last);
  };

  const getSessionVisualization = () => {
    return sessionSequence.map((genre, index) => (
      <div key={index} className="session-step">
        <div className="step-number">{index + 1}</div>
        <div className="step-genre">{genre}</div>
        {index < sessionSequence.length - 1 && (
          <div className="step-arrow">→</div>
        )}
      </div>
    ));
  };

  const getTransitionMatrixVisualization = () => {
    return (
      <div className="transition-matrix">
        <h4>Genre Transition Probabilities</h4>
        <div className="matrix-grid">
          <div className="matrix-header">
            <div className="header-cell"></div>
            {data.genre_names.map((genre, index) => (
              <div key={index} className="header-cell">{genre}</div>
            ))}
          </div>
          {data.transition_matrix.map((row, rowIndex) => (
            <div key={rowIndex} className="matrix-row">
              <div className="row-header">{data.genre_names[rowIndex]}</div>
              {row.map((prob, colIndex) => (
                <div
                  key={colIndex}
                  className={`matrix-cell heat ${prob > 0.3 ? 'high' : prob > 0.1 ? 'medium' : 'low'} ${hoverCell && (hoverCell.row===rowIndex || hoverCell.col===colIndex) ? 'highlight' : ''}`}
                  style={{ 
                    backgroundColor: `rgba(59, 130, 246, ${prob})`,
                    color: prob > 0.5 ? 'white' : 'black'
                  }}
                  title={`${data.genre_names[rowIndex]} → ${data.genre_names[colIndex]}: ${prob.toFixed(3)}`}
                  onMouseEnter={(e)=> {
                    if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
                    const x = e.clientX, y = e.clientY;
                    hoverTimerRef.current = window.setTimeout(()=> setHoverCell({row: rowIndex, col: colIndex, x, y}), 120);
                  }}
                  onMouseLeave={()=> { if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current); setHoverCell(null); }}
                >
                  {prob.toFixed(2)}
                </div>
              ))}
            </div>
          ))}
        </div>
        {hoverCell && (()=>{
          const i = hoverCell.row, j = hoverCell.col;
          const prob = data.transition_matrix[i][j];
          const count = data.raw_counts ? data.raw_counts[i][j] : Math.round(prob * 100);
          const total = data.raw_counts ? data.raw_counts[i].reduce((s, v)=> s + v, 0) : 100;
          return (
            <div className="sb-tooltip" style={{ left: hoverCell.x + 10, top: hoverCell.y + 10 }}>
              <div className="tt-title">From {data.genre_names[i]} to {data.genre_names[j]}</div>
              <div className="tt-row">Count(<span className="count">{data.genre_names[i]}→{data.genre_names[j]}</span>) = <span className="count">{count}</span></div>
              <div className="tt-row">Total(<span className="count">{data.genre_names[i]}</span>) = <span className="count">{total}</span></div>
              <div className="tt-row">Formula: Count(A→B) / Total(A)</div>
              <div className="tt-value">= <span className="count">{count}</span> / <span className="count">{total}</span> = <span className="prob">{prob.toFixed(3)}</span></div>
            </div>
          );
        })()}
      </div>
    );
  };

  return (
    <div className="session-based-recommender">
      <div className="algorithm-header">
        <h3>Sequence-Based Recommendations: Discover What Comes Next</h3>
        <p>Create a journey and see what viewers most often watch next — a quick story of sequences.</p>
      </div>

      <div className="session-builder">
        <h4>Create Your Movie Journey</h4>
        <div className="genre-buttons">
          {data.genre_names.map((genre, index) => (
            <button
              key={index}
              onClick={() => handleGenreClick(genre)}
              className="genre-button pulse"
            >
              🎬 {genre}
            </button>
          ))}
        </div>
        
        <div className="session-controls">
          <button onClick={clearSession} className="clear-button">
            Clear Session
          </button>
          <button onClick={loadExample} className="example-button" title="See a sample journey">
            See Example
          </button>
        </div>
      </div>

      <div className="visualization-container">
        <div className="session-visualization">
          <h4>Current Session</h4>
          {sessionSequence.length > 0 ? (
            <div className="session-sequence">
              {getSessionVisualization()}
            </div>
          ) : (
            <div className="empty-session">
              <p>Click on genre buttons above to start building a session</p>
            </div>
          )}
        </div>

        <div className="recommendations-panel">
          <h4>What to Watch Next</h4>
          {currentRecommendations.length > 0 ? (
            <div className="recommendations-list">
              {currentRecommendations.map((rec, index) => (
                <div key={index} className="recommendation-item">
                  <div className="recommendation-genre">{rec.genre}</div>
                  <div className="recommendation-probability">
                    {(rec.probability * 100).toFixed(1)}%
                  </div>
                  {sessionSequence.length > 0 && (
                    <div className="rec-arrow" title={`From ${sessionSequence[sessionSequence.length-1]} to ${rec.genre}`}>
                      {sessionSequence[sessionSequence.length-1]} → {rec.genre}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="no-recommendations">
              <p>Start a session to see recommendations</p>
            </div>
          )}
        </div>
      </div>

      <div className="transition-matrix-section">
        {getTransitionMatrixVisualization()}
      </div>

      <div className="algorithm-explanation">
        <button className="toggle-help" onClick={()=> setShowHelp(v=> !v)}>
          {showHelp ? 'Hide' : 'Show'} How This Works
        </button>
        {showHelp && (
          <div className="help-content">
            <h4>How Sequence-Based Recommendations Work</h4>
            <ul>
              <li>This recommender looks at patterns in viewing sequences.</li>
              <li>It predicts what you might watch based on what you just watched.</li>
              <li>The system learns common transitions among all viewers.</li>
            </ul>
            <div className="story-example">Example: Action → Sci‑Fi → ? We look at the transition probabilities from Sci‑Fi to decide what comes next.</div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SessionBasedRecommender;
