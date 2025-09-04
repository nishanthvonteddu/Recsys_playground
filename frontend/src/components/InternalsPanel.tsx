import React from 'react';
import { RecSysData, UserItemMatrixData } from '../types';
import './InternalsPanel.css';

interface InternalsPanelProps {
  activeTab: string;
  recSysData: RecSysData | null;
  matrix: UserItemMatrixData;
  genres: string[];
  users: string[];
}

const InternalsPanel: React.FC<InternalsPanelProps> = ({
  activeTab,
  recSysData,
  matrix,
  genres,
  users,
}) => {
  const renderMatrix = (data: number[][], title: string, isHeatmap: boolean = true) => {
    const maxValue = Math.max(...data.flat());
    const minValue = Math.min(...data.flat());
    
    return (
      <div className="matrix-display">
        <h4>{title}</h4>
        <div className="matrix-grid">
          {data.map((row, i) => (
            <div key={i} className="matrix-row">
              {row.map((value, j) => {
                const intensity = isHeatmap ? (value - minValue) / (maxValue - minValue) : 1;
                const color = isHeatmap 
                  ? `rgba(0, 123, 255, ${intensity})` 
                  : value > 0 ? '#28a745' : '#dc3545';
                
                return (
                  <div
                    key={j}
                    className="matrix-cell"
                    style={{ backgroundColor: color }}
                    title={`${value.toFixed(3)}`}
                  >
                    {value.toFixed(2)}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderCollaborativeInternals = () => {
    if (!recSysData?.collaborative) return null;
    
    return (
      <div className="internals-content">
        <h3>Collaborative Filtering Internals</h3>
        {renderMatrix(
          recSysData.collaborative.user_similarity_matrix,
          "User-User Similarity Matrix",
          true
        )}
        
        <div className="similar-users">
          <h4>Top Similar Users</h4>
          {Object.entries(recSysData.collaborative.top_similar_users).map(([user, data]) => (
            <div key={user} className="similar-user-group">
              <strong>{user}:</strong>
              <div className="similar-list">
                {data.similar_users.map((similarUser, index) => (
                  <span key={index} className="similar-user">
                    {similarUser} ({data.similarities[index].toFixed(3)})
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderContentBasedInternals = () => {
    if (!recSysData?.content_based) return null;
    
    return (
      <div className="internals-content">
        <h3>Content-Based Filtering Internals</h3>
        {renderMatrix(
          recSysData.content_based.user_genre_matrix,
          "User-Genre Matrix (Original)",
          true
        )}
        {renderMatrix(
          recSysData.content_based.genre_similarity_matrix,
          "Genre-Genre Similarity Matrix",
          true
        )}
      </div>
    );
  };

  const renderMatrixFactorizationInternals = () => {
    if (!recSysData?.matrix_factorization) return null;
    
    return (
      <div className="internals-content">
        <h3>Matrix Factorization Internals</h3>
        {renderMatrix(
          recSysData.matrix_factorization.user_factors,
          `User-Factor Matrix (${recSysData.matrix_factorization.n_factors} factors)`,
          true
        )}
        {renderMatrix(
          recSysData.matrix_factorization.genre_factors,
          "Genre-Factor Matrix",
          true
        )}
        {renderMatrix(
          recSysData.matrix_factorization.reconstructed_matrix,
          "Reconstructed Matrix",
          true
        )}
      </div>
    );
  };

  const renderHybridInternals = () => {
    if (!recSysData?.hybrid) return null;
    
    return (
      <div className="internals-content">
        <h3>Hybrid Recommendation Internals</h3>
        <div className="hybrid-weights">
          <h4>Blending Weights</h4>
          <div className="weight-display">
            <span>Collaborative: {(recSysData.hybrid.collaborative_weight * 100).toFixed(1)}%</span>
            <span>Content-Based: {(recSysData.hybrid.content_weight * 100).toFixed(1)}%</span>
          </div>
        </div>
        {renderMatrix(
          recSysData.hybrid.hybrid_scores,
          "Final Hybrid Scores",
          true
        )}
      </div>
    );
  };

  const renderSessionBasedInternals = () => {
    if (!recSysData?.session_based) return null;
    
    return (
      <div className="internals-content">
        <h3>Session-Based Recommendation Internals</h3>
        <div className="genre-labels">
          <h4>Genre Transition Matrix</h4>
          <div className="genre-names">
            {recSysData.session_based.genre_names.map((genre, index) => (
              <span key={index} className="genre-name">{genre}</span>
            ))}
          </div>
        </div>
        {renderMatrix(
          recSysData.session_based.transition_matrix,
          "Transition Probabilities",
          true
        )}
      </div>
    );
  };

  const renderCurrentInternals = () => {
    switch (activeTab) {
      case 'collaborative':
        return renderCollaborativeInternals();
      case 'content-based':
        return renderContentBasedInternals();
      case 'matrix-factorization':
        return renderMatrixFactorizationInternals();
      case 'hybrid':
        return renderHybridInternals();
      case 'session-based':
        return renderSessionBasedInternals();
      default:
        return <div>Select an algorithm to view internals</div>;
    }
  };

  return (
    <div className="internals-panel">
      <h2>Algorithm Internals</h2>
      <div className="internals-container">
        {recSysData ? renderCurrentInternals() : (
          <div className="loading-state">
            <p>Loading algorithm internals...</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default InternalsPanel;
