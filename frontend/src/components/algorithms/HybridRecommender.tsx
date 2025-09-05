import React, { useState, useRef } from 'react';
import { UserItemMatrixData } from '../../types';
import './HybridRecommender.css';

// Heatmap Section Component
const HeatmapSection: React.FC<{
  users: string[];
  genres: string[];
  alpha: number;
  getScores: (userIndex:number)=> { collaborative:number[]; content:number[]; blended:number[] };
}> = ({ users, genres, alpha, getScores }) => {
  const matrix = users.map((_, i)=> getScores(i).blended);
  const flat = matrix.flat();
  const min = Math.min(...flat);
  const max = Math.max(...flat);
  const norm = (v:number)=> max===min? 0.5 : (v - min)/(max - min);
  return (
    <div className="hm-section">
      <h4>Heatmap Visualization of Recommendation Scores</h4>
      <div className="hm-grid">
        <div className="hm-row">
          <div className="hm-header empty"></div>
          {genres.map((g,j)=> <div key={j} className="hm-header">{g}</div>)}
        </div>
        {matrix.map((row, i)=> (
          <div className="hm-row" key={i}>
            <div className="hm-row-header">{users[i]}</div>
            {row.map((v,j)=> (
              <div
                key={j}
                className="hm-cell"
                title={`Final = Collab×α + Content×(1-α)`}
                style={{ background: `linear-gradient(180deg, rgba(0,123,255,${norm(v)}) 0%, rgba(40,167,69,${norm(v)}) 100%)` }}
              >
                {v.toFixed(2)}
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="hm-legend">Blue→Green indicates higher blended score (α = {alpha.toFixed(2)})</div>
    </div>
  );
};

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
  const [expandedHelp, setExpandedHelp] = useState<boolean>(false);
  const alpha = blendingWeight / 100; // 0..1 collaborative weight
  const [hyTooltip, setHyTooltip] = useState<null | { type:'collab'|'content'|'hybrid'; ui:number; gj:number; x:number; y:number }>(null);
  const hyTimerRef = useRef<number | null>(null);

  const handleBlendingChange = (value: number) => {
    setBlendingWeight(value);
    // In a real implementation, this would trigger a new API call
    // with the updated blending weight
  };

  const presets = [
    { label: 'Most Content-Based', value: 0 },
    { label: 'Balanced', value: 50 },
    { label: 'Most Collaborative', value: 100 },
  ];

  const getRecommendationScores = (userIndex: number) => {
    // Collaborative: weighted average of neighbor ratings (top-3 by similarity)
    const simRow: number[] = data.collaborative_component?.user_similarity_matrix[userIndex] || [];
    const neighbors = simRow
      .map((s, i) => ({ i, s }))
      .filter(n => n.i !== userIndex)
      .sort((a, b) => b.s - a.s)
      .slice(0, 3);

    const contentScores: number[] = (data.content_component?.user_genre_matrix[userIndex] || []).map((v: number) => v ?? 0);

    const collaborativeScores: number[] = genres.map((_, gj) => {
      let num = 0, den = 0;
      neighbors.forEach(n => {
        const rating = matrix[n.i]?.[gj];
        if (rating !== null && rating !== undefined) {
          num += n.s * (rating as number);
          den += n.s;
        }
      });
      return den > 0 ? num / den : 0;
    });

    const blendedScores = collaborativeScores.map((collab: number, index: number) => {
      const content = contentScores[index] || 0;
      return alpha * collab + (1 - alpha) * content;
    });

    return { collaborative: collaborativeScores, content: contentScores, blended: blendedScores };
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

  const onScoreHover = (type:'collab'|'content'|'hybrid', ui:number, g:string, ev: React.MouseEvent) => {
    if (hyTimerRef.current) window.clearTimeout(hyTimerRef.current);
    const gj = genres.indexOf(g);
    const x = ev.clientX, y = ev.clientY;
    hyTimerRef.current = window.setTimeout(() => setHyTooltip({ type, ui, gj, x, y }), 300);
  };
  const clearScoreHover = () => { if (hyTimerRef.current) window.clearTimeout(hyTimerRef.current); setHyTooltip(null); };

  return (
    <div className="hybrid-recommender">
      <div className="algorithm-header">
        <h3>Hybrid Recommender: The Recommendation Blender</h3>
        <p>Combine <strong>Recommendations from Similar Users</strong> with <strong>Recommendations Matching Your Tastes</strong> using a simple slider.</p>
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
          <div className="ratio-line">Collaborative {Math.round(alpha*100)}% | Content-Based {Math.round((1-alpha)*100)}%</div>
          <div className="blend-bar">
            <div className="blend-fill collab" style={{ width: `${blendingWeight}%` }}></div>
            <div className="blend-fill content" style={{ width: `${100 - blendingWeight}%` }}></div>
          </div>
          <div className="slider-labels">
            <span>Pure Content-Based</span>
            <span>Pure Collaborative</span>
          </div>
          <div className="preset-buttons">
            {presets.map(p => (
              <button key={p.label} className={`preset ${blendingWeight===p.value?'active':''}`} onClick={()=> handleBlendingChange(p.value)}>
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="visualization-container three-panel">
        {/* Left: Collaborative */}
        <div className="panel panel-left">
          <h4>Collaborative Results</h4>
          {users.map((u, ui) => {
            const scores = getRecommendationScores(ui);
            const items = genres.map((g,j)=> ({ g, score: scores.collaborative[j] || 0 }));
            const top = items.sort((a,b)=> (b.score - a.score)).slice(0,5);
            return (
              <div key={ui} className="panel-user">
                <div className="panel-user-title">{u}</div>
                <div className="panel-list">
                  {top.map((t, idx)=> (
                    <div
                      key={idx}
                      className="panel-item"
                      onMouseEnter={(e)=> onScoreHover('collab', ui, t.g, e)}
                      onMouseLeave={clearScoreHover}
                      title="Recommended because users with similar tastes liked this"
                    >
                      <span className="name">{t.g}</span>
                      <span className="badge collab">{(t.score||0).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Center: Hybrid */}
        <div className="panel panel-center">
          <h4>Hybrid Results</h4>
          {users.map((u, ui) => {
            const scores = getRecommendationScores(ui);
            const items = genres.map((g,j)=> ({ g, score: scores.blended[j] || 0, collab: scores.collaborative[j]||0, content: scores.content[j]||0 }));
            const top = items.sort((a,b)=> (b.score - a.score)).slice(0,5);
            return (
              <div key={ui} className="panel-user">
                <div className="panel-user-title">{u}</div>
                <div className="panel-list">
                  {top.map((t, idx)=> {
                    const cPct = alpha; const gPct = 1-alpha;
                    return (
                      <div
                        key={idx}
                        className="panel-item"
                        onMouseEnter={(e)=> onScoreHover('hybrid', ui, t.g, e)}
                        onMouseLeave={clearScoreHover}
                        title={`Final = ${t.collab.toFixed(2)}×${alpha.toFixed(2)} + ${t.content.toFixed(2)}×${(1-alpha).toFixed(2)}`}
                      >
                        <span className="name">{t.g}</span>
                        <span className="badge hybrid" style={{ background: `linear-gradient(90deg, rgba(0,123,255,0.85) ${cPct*100}%, rgba(40,167,69,0.85) ${cPct*100}%)` }}>{t.score.toFixed(2)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Content-Based */}
        <div className="panel panel-right">
          <h4>Content-Based Results</h4>
          {users.map((u, ui) => {
            const scores = getRecommendationScores(ui);
            const items = genres.map((g,j)=> ({ g, score: scores.content[j] || 0 }));
            const top = items.sort((a,b)=> (b.score - a.score)).slice(0,5);
            return (
              <div key={ui} className="panel-user">
                <div className="panel-user-title">{u}</div>
                <div className="panel-list">
                  {top.map((t, idx)=> (
                    <div
                      key={idx}
                      className="panel-item"
                      onMouseEnter={(e)=> onScoreHover('content', ui, t.g, e)}
                      onMouseLeave={clearScoreHover}
                      title="Recommended because it matches your preference profile"
                    >
                      <span className="name">{t.g}</span>
                      <span className="badge content">{(t.score||0).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Heatmap Visualization of Recommendation Scores */}
      <HeatmapSection
        users={users}
        genres={genres}
        alpha={alpha}
        getScores={getRecommendationScores}
      />

      <div className="how-works">
        <button className="toggle-help" onClick={()=> setExpandedHelp(v=> !v)}>
          {expandedHelp ? 'Hide' : 'Show'} How This Works
        </button>
        {expandedHelp && (
          <div className="help-content">
            <div className="formula">Final Score = (Collaborative × α) + (Content-Based × (1-α))</div>
            <div className="example">Example with α = {alpha.toFixed(2)}: (0.80 × {alpha.toFixed(2)}) + (4.50 × {(1-alpha).toFixed(2)}) = {(0.8*alpha + 4.5*(1-alpha)).toFixed(2)}</div>
            <ul className="explain-list">
              <li><strong>Recommendations from Similar Users</strong>: looks at what people like you enjoyed.</li>
              <li><strong>Recommendations Matching Your Tastes</strong>: compares items to your personal preferences.</li>
            </ul>
          </div>
        )}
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

      {hyTooltip && (()=>{
        const { type, ui, gj } = hyTooltip;
        const scores = getRecommendationScores(ui);
        const genre = genres[gj];
        if (type === 'collab') {
          const simRow: number[] = data.collaborative_component?.user_similarity_matrix[ui] || [];
          const neighbors = simRow.map((s,i)=>({i,s})).filter(n=> n.i!==ui).sort((a,b)=> b.s-a.s).slice(0,3);
          let num=0, den=0;
          const rows = neighbors.map(n=>{ const r = (matrix[n.i]?.[gj] ?? 0) as number; num+=n.s*r; den+=n.s; return { name: users[n.i], sim:n.s, rating:r };});
          const result = den>0 ? num/den : 0;
          return (
            <div className="hy-tooltip" style={{ left: hyTooltip.x+12, top: hyTooltip.y+12 }}>
              <div className="hy-title blue">Collaborative: {genre}</div>
              <div className="hy-line">Weighted average from 3 most similar users:</div>
              {rows.map((r,idx)=> (
                <div className="hy-row" key={idx}><span>{r.name}</span><span>sim {r.sim.toFixed(2)} × rating {r.rating}</span></div>
              ))}
              <div className="hy-line">Formula: Σ(sim×rating) / Σ(sim)</div>
              <div className="hy-result">= {result.toFixed(2)}</div>
            </div>
          );
        }
        if (type === 'content') {
          const userVec = (matrix[ui] || []).map(v=> v ?? 0) as number[];
          const gSim = (data.content_component?.genre_similarity_matrix || []).map((row: number[]) => row[gj] || 0) as number[];
          const dot = userVec.reduce((s,v,i)=> s + v*(gSim[i]||0), 0);
          const nA = Math.sqrt(userVec.reduce((s,v)=> s+v*v, 0));
          const nB = Math.sqrt(gSim.reduce((s,v)=> s+v*v, 0));
          const cos = (nA>0 && nB>0) ? dot/(nA*nB) : 0;
          return (
            <div className="hy-tooltip" style={{ left: hyTooltip.x+12, top: hyTooltip.y+12 }}>
              <div className="hy-title green">Content-Based: {genre}</div>
              <div className="hy-line">User profile: [{userVec.join(', ')}]</div>
              <div className="hy-line">Genre vector: [{gSim.map(v=> v.toFixed(2)).join(', ')}]</div>
              <div className="hy-line">Cosine = (A·B)/(‖A‖‖B‖) = {cos.toFixed(3)}</div>
              <div className="hy-note">Rating shown: {(scores.content[gj]||0).toFixed(2)} (alignment-based)</div>
            </div>
          );
        }
        // hybrid
        const c = scores.collaborative[gj] || 0;
        const g = scores.content[gj] || 0;
        const final = alpha*c + (1-alpha)*g;
        return (
          <div className="hy-tooltip" style={{ left: hyTooltip.x+12, top: hyTooltip.y+12 }}>
            <div className="hy-title purple">Hybrid: {genre}</div>
            <div className="hy-line">Formula: (Collaborative × α) + (Content-Based × (1-α))</div>
            <div className="hy-line">= ({c.toFixed(2)} × {alpha.toFixed(2)}) + ({g.toFixed(2)} × {(1-alpha).toFixed(2)})</div>
            <div className="hy-result">= {final.toFixed(2)}</div>
          </div>
        );
      })()}
    </div>
  );
};

export default HybridRecommender;
