import React, { useState, useEffect } from 'react';
import './App.css';
import UserItemMatrix from './components/UserItemMatrix';
import InternalsPanel from './components/InternalsPanel';
import AlgorithmTabs from './components/AlgorithmTabs';
import { RecSysData, UserItemMatrixData } from './types';
import { calculateRecommendations, getScenarios } from './services/api';

const App: React.FC = () => {
  const [matrix, setMatrix] = useState<UserItemMatrixData>([
    [4, 3, 2, 5, 1],  // User A: Sci-Fi lover
    [3, 4, 5, 2, 1],  // User B: Drama lover
    [2, 5, 3, 1, 4],  // User C: Comedy + Horror
    [5, 2, 1, 4, 3],  // User D: Action + Sci-Fi
    [1, 3, 4, 2, 5]   // User E: Horror lover
  ]);
  
  const [recSysData, setRecSysData] = useState<RecSysData | null>(null);
  const [activeTab, setActiveTab] = useState<string>('collaborative');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [targetUser, setTargetUser] = useState<number>(0);

  const genres = ['Action', 'Comedy', 'Drama', 'Sci-Fi', 'Horror'];
  const users = ['Adam', 'Bella', 'Charlie', 'Diana', 'Ethan'];

  // Calculate recommendations whenever matrix changes
  useEffect(() => {
    const fetchRecommendations = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await calculateRecommendations(matrix, targetUser);
        setRecSysData(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchRecommendations();
  }, [matrix, targetUser]);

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
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
                <label htmlFor="target-user" style={{ fontWeight: 600 }}>Target User:</label>
                <select
                  id="target-user"
                  value={targetUser}
                  onChange={(e) => setTargetUser(parseInt(e.target.value))}
                  style={{ padding: '6px 10px', borderRadius: 8 }}
                >
                  {users.map((u, i) => (
                    <option key={i} value={i}>{u}</option>
                  ))}
                </select>
              </div>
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
              onMatrixChange={handleMatrixChange}
            />
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
