import React, { useState } from 'react';
import { UserItemMatrixData } from '../../types';
import './SessionBasedRecommender.css';

interface SessionBasedRecommenderProps {
  data: {
    transition_matrix: number[][];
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
                  className={`matrix-cell ${prob > 0.3 ? 'high' : prob > 0.1 ? 'medium' : 'low'}`}
                  style={{ 
                    backgroundColor: `rgba(255, 193, 7, ${prob})`,
                    color: prob > 0.5 ? 'white' : 'black'
                  }}
                  title={`${data.genre_names[rowIndex]} → ${data.genre_names[colIndex]}: ${prob.toFixed(3)}`}
                >
                  {prob.toFixed(2)}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="session-based-recommender">
      <div className="algorithm-header">
        <h3>Session-Based Recommender: The Journey Tracker</h3>
        <p>Click genre buttons to build an interaction sequence and see transition-based recommendations.</p>
      </div>

      <div className="session-builder">
        <h4>Build Your Session</h4>
        <div className="genre-buttons">
          {data.genre_names.map((genre, index) => (
            <button
              key={index}
              onClick={() => handleGenreClick(genre)}
              className="genre-button"
            >
              {genre}
            </button>
          ))}
        </div>
        
        <div className="session-controls">
          <button onClick={clearSession} className="clear-button">
            Clear Session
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
          <h4>Next Recommendations</h4>
          {currentRecommendations.length > 0 ? (
            <div className="recommendations-list">
              {currentRecommendations.map((rec, index) => (
                <div key={index} className="recommendation-item">
                  <div className="recommendation-genre">{rec.genre}</div>
                  <div className="recommendation-probability">
                    {(rec.probability * 100).toFixed(1)}%
                  </div>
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
        <h4>How Session-Based Recommendation Works:</h4>
        <ol>
          <li><strong>Session Tracking:</strong> Records user's interaction sequence in real-time</li>
          <li><strong>Transition Modeling:</strong> Learns patterns of how users move between different genres</li>
          <li><strong>Next-Item Prediction:</strong> Uses transition probabilities to predict what user might interact with next</li>
          <li><strong>Context Awareness:</strong> Considers the entire session context, not just individual preferences</li>
          <li><strong>Dynamic Adaptation:</strong> Recommendations change based on the current session path</li>
        </ol>
      </div>
    </div>
  );
};

export default SessionBasedRecommender;
