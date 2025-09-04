import React, { useState } from 'react';
import { UserItemMatrixData } from '../../types';
import './HybridRecommender.css';

interface HybridRecommenderProps {
  data: {
    collaborative_weight: number;
    content_weight: number;
    hybrid_scores: number[][];
    collaborative_component: any;
    content_component: any;
  };
  matrix: UserItemMatrixData;
  genres: string[];
  users: string[];
}

const HybridRecommender: React.FC<HybridRecommenderProps> = ({
  data,
  matrix,
  genres,
  users,
}) => {
  const [blendingWeight, setBlendingWeight] = useState<number>(data.collaborative_weight * 100);

  const handleBlendingChange = (value: number) => {
    setBlendingWeight(value);
    // In a real implementation, this would trigger a new API call
    // with the updated blending weight
  };

  const getRecommendationScores = (userIndex: number) => {
    const collaborativeScores = data.collaborative_component?.user_similarity_matrix[userIndex] || [];
    const contentScores = data.content_component?.user_genre_matrix[userIndex] || [];
    
    // Simple blending demonstration
    const blendedScores = collaborativeScores.map((collab: number, index: number) => {
      const content = contentScores[index] || 0;
      const weight = blendingWeight / 100;
      return weight * collab + (1 - weight) * content;
    });

    return {
      collaborative: collaborativeScores,
      content: contentScores,
      blended: blendedScores,
    };
  };

  const getTopRecommendations = (userIndex: number, topN: number = 3) => {
    const scores = getRecommendationScores(userIndex);
    const recommendations = scores.blended
      .map((score: number, index: number) => ({
        genre: genres[index],
        score: score,
        collaborative: scores.collaborative[index] || 0,
        content: scores.content[index] || 0,
      }))
      .sort((a: any, b: any) => b.score - a.score)
      .slice(0, topN);

    return recommendations;
  };

  return (
    <div className="hybrid-recommender">
      <div className="algorithm-header">
        <h3>Hybrid Recommender: The Recommendation Blender</h3>
        <p>Adjust the blending slider to see how collaborative and content-based recommendations combine.</p>
      </div>

      <div className="controls">
        <div className="blending-control">
          <label htmlFor="blending-slider">
            Blending Weight: {blendingWeight.toFixed(0)}% Collaborative, {(100 - blendingWeight).toFixed(0)}% Content-Based
          </label>
          <input
            id="blending-slider"
            type="range"
            min="0"
            max="100"
            value={blendingWeight}
            onChange={(e) => handleBlendingChange(parseInt(e.target.value))}
            className="blending-slider"
          />
          <div className="slider-labels">
            <span>Pure Content-Based</span>
            <span>Pure Collaborative</span>
          </div>
        </div>
      </div>

      <div className="visualization-container">
        <div className="blending-visualization">
          <h4>Recommendation Blending</h4>
          <div className="blending-bars">
            <div className="blending-bar">
              <div className="bar-label">Collaborative</div>
              <div className="bar-container">
                <div 
                  className="bar-fill collaborative"
                  style={{ width: `${blendingWeight}%` }}
                ></div>
                <span className="bar-percentage">{blendingWeight.toFixed(0)}%</span>
              </div>
            </div>
            <div className="blending-bar">
              <div className="bar-label">Content-Based</div>
              <div className="bar-container">
                <div 
                  className="bar-fill content"
                  style={{ width: `${100 - blendingWeight}%` }}
                ></div>
                <span className="bar-percentage">{(100 - blendingWeight).toFixed(0)}%</span>
              </div>
            </div>
          </div>
        </div>

        <div className="recommendations-demo">
          <h4>Top Recommendations by User</h4>
          <div className="user-recommendations">
            {users.slice(0, 5).map((user, userIndex) => {
              const recommendations = getTopRecommendations(userIndex, 3);
              return (
                <div key={userIndex} className="user-recommendation">
                  <h5>{user}</h5>
                  <div className="recommendation-list">
                    {recommendations.map((rec: any, index: number) => (
                      <div key={index} className="recommendation-item">
                        <div className="genre-name">{rec.genre}</div>
                        <div className="score-breakdown">
                          <div className="score-item">
                            <span className="score-label">Final:</span>
                            <span className="score-value final">{rec.score.toFixed(2)}</span>
                          </div>
                          <div className="score-item">
                            <span className="score-label">Collab:</span>
                            <span className="score-value collaborative">{rec.collaborative.toFixed(2)}</span>
                          </div>
                          <div className="score-item">
                            <span className="score-label">Content:</span>
                            <span className="score-value content">{rec.content.toFixed(2)}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="algorithm-explanation">
        <h4>How Hybrid Recommendation Works:</h4>
        <ol>
          <li><strong>Multiple Approaches:</strong> Combines collaborative filtering and content-based filtering</li>
          <li><strong>Weighted Blending:</strong> Uses adjustable weights to balance between approaches</li>
          <li><strong>Complementary Strengths:</strong> Leverages social patterns (collaborative) and content features (content-based)</li>
          <li><strong>Cold Start Handling:</strong> Content-based helps with new users, collaborative helps with new items</li>
          <li><strong>Dynamic Tuning:</strong> Weights can be adjusted based on data availability and performance</li>
        </ol>
      </div>
    </div>
  );
};

export default HybridRecommender;
