import React from 'react';
import { RecSysData, UserItemMatrixData } from '../types';
import CollaborativeFiltering from './algorithms/CollaborativeFiltering';
import ContentBasedFiltering from './algorithms/ContentBasedFiltering';
import MatrixFactorization from './algorithms/MatrixFactorization';
import HybridRecommender from './algorithms/HybridRecommender';
import SessionBasedRecommender from './algorithms/SessionBasedRecommender';
import './AlgorithmTabs.css';

interface AlgorithmTabsProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  recSysData: RecSysData | null;
  loading: boolean;
  error: string | null;
  matrix: UserItemMatrixData;
  genres: string[];
  users: string[];
}

const AlgorithmTabs: React.FC<AlgorithmTabsProps> = ({
  activeTab,
  onTabChange,
  recSysData,
  loading,
  error,
  matrix,
  genres,
  users,
}) => {
  const tabs = [
    { id: 'collaborative', label: 'Collaborative Filtering', icon: '👥' },
    { id: 'content-based', label: 'Content-Based', icon: '🎯' },
    { id: 'matrix-factorization', label: 'Matrix Factorization', icon: '🔢' },
    { id: 'hybrid', label: 'Hybrid Recommender', icon: '🔄' },
    { id: 'session-based', label: 'Session-Based', icon: '📊' },
  ];

  const renderActiveTab = () => {
    if (loading) {
      return (
        <div className="tab-content loading">
          <div className="loading-spinner"></div>
          <p>Calculating recommendations...</p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="tab-content error">
          <div className="error-icon">⚠️</div>
          <p>Error: {error}</p>
        </div>
      );
    }

    if (!recSysData) {
      return (
        <div className="tab-content">
          <p>No data available</p>
        </div>
      );
    }

    switch (activeTab) {
      case 'collaborative':
        return (
          <CollaborativeFiltering
            data={recSysData.collaborative}
            matrix={matrix}
            genres={genres}
            users={users}
          />
        );
      case 'content-based':
        return (
          <ContentBasedFiltering
            data={recSysData.content_based}
            matrix={matrix}
            genres={genres}
            users={users}
          />
        );
      case 'matrix-factorization':
        return (
          <MatrixFactorization
            data={recSysData.matrix_factorization}
            matrix={matrix}
            genres={genres}
            users={users}
          />
        );
      case 'hybrid':
        return (
          <HybridRecommender
            data={recSysData.hybrid}
            matrix={matrix}
            genres={genres}
            users={users}
          />
        );
      case 'session-based':
        return (
          <SessionBasedRecommender
            data={recSysData.session_based}
            matrix={matrix}
            genres={genres}
            users={users}
          />
        );
      default:
        return <div className="tab-content">Select an algorithm</div>;
    }
  };

  return (
    <div className="algorithm-tabs">
      <div className="tab-header">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`tab-button ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => onTabChange(tab.id)}
          >
            <span className="tab-icon">{tab.icon}</span>
            <span className="tab-label">{tab.label}</span>
          </button>
        ))}
      </div>
      
      <div className="tab-content-container">
        {renderActiveTab()}
      </div>
    </div>
  );
};

export default AlgorithmTabs;
