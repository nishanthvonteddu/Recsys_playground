import React, { useState, useEffect } from 'react';
import './App.css';
import UserItemMatrix from './components/UserItemMatrix';
import InternalsPanel from './components/InternalsPanel';
import AlgorithmTabs from './components/AlgorithmTabs';
import { RecSysData, UserItemMatrixData } from './types';
import { calculateRecommendations, getScenarios } from './services/api';

const App: React.FC = () => {
  const [matrix, setMatrix] = useState<UserItemMatrixData>([
    [4, 3, 2, 5, 1],  // User 1: Sci-Fi lover
    [3, 4, 5, 2, 1],  // User 2: Drama lover
    [2, 5, 3, 1, 4],  // User 3: Comedy + Horror
    [5, 2, 1, 4, 3],  // User 4: Action + Sci-Fi
    [1, 3, 4, 2, 5],  // User 5: Horror lover
    [3, 4, 2, 5, 1],  // User 6: Comedy + Sci-Fi
    [4, 1, 5, 3, 2],  // User 7: Action + Drama
    [2, 5, 4, 1, 3],  // User 8: Comedy + Drama
    [5, 1, 2, 4, 3],  // User 9: Action + Sci-Fi
    [1, 4, 3, 2, 5]   // User 10: Comedy + Horror
  ]);
  
  const [recSysData, setRecSysData] = useState<RecSysData | null>(null);
  const [activeTab, setActiveTab] = useState<string>('collaborative');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const genres = ['Action', 'Comedy', 'Drama', 'Sci-Fi', 'Horror'];
  const users = Array.from({ length: 10 }, (_, i) => `User ${i + 1}`);

  // Calculate recommendations whenever matrix changes
  useEffect(() => {
    const fetchRecommendations = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await calculateRecommendations(matrix);
        setRecSysData(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchRecommendations();
  }, [matrix]);

  const handleMatrixChange = (newMatrix: UserItemMatrixData) => {
    setMatrix(newMatrix);
  };

  const handleScenarioLoad = async (scenarioName: string) => {
    try {
      const scenarios = await getScenarios();
      const scenario = scenarios[scenarioName];
      if (scenario) {
        setMatrix(scenario.matrix);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load scenario');
    }
  };

  const handleResetToDefault = () => {
    handleScenarioLoad('default_seed');
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>RecSys Lab: The Algorithmic Playground</h1>
        <p>Interactive Visualization Platform for Recommendation System Internals</p>
      </header>
      
      <main className="App-main">
        <div className="App-content">
          <div className="left-panel">
            <div className="matrix-section">
              <h2>User-Item Matrix</h2>
              <UserItemMatrix
                matrix={matrix}
                genres={genres}
                users={users}
                onChange={handleMatrixChange}
                onScenarioLoad={handleScenarioLoad}
                onReset={handleResetToDefault}
              />
            </div>
            
            <div className="algorithms-section">
              <h2>Recommendation Algorithms</h2>
              <AlgorithmTabs
                activeTab={activeTab}
                onTabChange={setActiveTab}
                recSysData={recSysData}
                loading={loading}
                error={error}
                matrix={matrix}
                genres={genres}
                users={users}
              />
            </div>
          </div>
          
          <div className="right-panel">
            <InternalsPanel
              activeTab={activeTab}
              recSysData={recSysData}
              matrix={matrix}
              genres={genres}
              users={users}
            />
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;