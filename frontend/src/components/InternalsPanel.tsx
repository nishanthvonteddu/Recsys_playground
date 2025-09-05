import React from 'react';
import { RecSysData, UserItemMatrixData } from '../types';
import './InternalsPanel.css';

interface InternalsPanelProps {
  activeTab: string;
  recSysData: RecSysData | null;
  matrix: UserItemMatrixData;
  genres: string[];
  users: string[];
  onMatrixChange?: (newMatrix: UserItemMatrixData) => void;
}

const InternalsPanel: React.FC<InternalsPanelProps> = ({
  activeTab,
  recSysData,
  matrix,
  genres,
  users,
  onMatrixChange,
}) => {
  const [similarityModal, setSimilarityModal] = React.useState<{
    aIndex: number;
    bIndex: number;
    metric: 'cosine' | 'pearson';
  } | null>(null);
  // Content-based interactive state
  const [cbMetric, setCbMetric] = React.useState<'cosine'|'euclidean'|'manhattan'>('cosine');
  const [cbHover, setCbHover] = React.useState<null | { a:number; b:number; x:number; y:number }>(null);
  const [cbInspectedUser, setCbInspectedUser] = React.useState<number>(0);
  const [cbExplainGenre, setCbExplainGenre] = React.useState<number | null>(null);
  const [ugHover, setUgHover] = React.useState<null | { u:number; g:number; x:number; y:number }>(null);
  const [uuHover, setUuHover] = React.useState<null | { a:number; b:number; x:number; y:number }>(null);

  // Map backend user keys to friendly names
  const userNameMap: Record<string, string> = {
    user_A: 'Adam',
    user_B: 'Bella',
    user_C: 'Charlie',
    user_D: 'Diana',
    user_E: 'Ethan',
  };
  const toFriendlyUser = (key: string) => userNameMap[key] ?? key;

  const displayUserName = (index: number) => {
    const key = `user_${String.fromCharCode(65 + index)}`; // A..E
    return toFriendlyUser(key);
  };

  // Utilities: build co-rated vectors and compute similarities
  type SimilarityDetails = {
    shared: { genre: string; a: number; b: number }[];
    dotProduct: number;
    normA: number;
    normB: number;
    similarity: number;
  };

  const buildCoRated = (aIdx: number, bIdx: number) => {
    const a = matrix[aIdx];
    const b = matrix[bIdx];
    const shared: { genre: string; a: number; b: number }[] = [];
    for (let i = 0; i < genres.length; i++) {
      const va = a[i];
      const vb = b[i];
      if (va !== null && vb !== null) {
        shared.push({ genre: genres[i], a: Number(va), b: Number(vb) });
      }
    }
    return shared;
  };

  const calculateCosineSimilarity = (aIdx: number, bIdx: number): SimilarityDetails => {
    const shared = buildCoRated(aIdx, bIdx);
    let dot = 0, sumA2 = 0, sumB2 = 0;
    shared.forEach(({ a, b }) => {
      dot += a * b;
      sumA2 += a * a;
      sumB2 += b * b;
    });
    const normA = Math.sqrt(sumA2);
    const normB = Math.sqrt(sumB2);
    const denom = normA * normB;
    const similarity = shared.length && denom > 0 ? dot / denom : 0;
    return { shared, dotProduct: dot, normA, normB, similarity };
  };

  const calculatePearsonSimilarity = (aIdx: number, bIdx: number): SimilarityDetails => {
    const shared = buildCoRated(aIdx, bIdx);
    const n = shared.length;
    if (!n) return { shared, dotProduct: 0, normA: 0, normB: 0, similarity: 0 };
    const meanA = shared.reduce((s, v) => s + v.a, 0) / n;
    const meanB = shared.reduce((s, v) => s + v.b, 0) / n;
    let num = 0, denA = 0, denB = 0;
    shared.forEach(({ a, b }) => {
      const da = a - meanA;
      const db = b - meanB;
      num += da * db;
      denA += da * da;
      denB += db * db;
    });
    const normA = Math.sqrt(denA);
    const normB = Math.sqrt(denB);
    const denom = normA * normB;
    const similarity = denom > 0 ? num / denom : 0;
    // For display parity, treat num as "dotProduct" of centered vectors
    return { shared, dotProduct: num, normA, normB, similarity };
  };

  const renderSimilarityModal = () => {
    if (!similarityModal) return null;
    const { aIndex, bIndex, metric } = similarityModal;
    const details = metric === 'cosine'
      ? calculateCosineSimilarity(aIndex, bIndex)
      : calculatePearsonSimilarity(aIndex, bIndex);
    const title = `Similarity between ${displayUserName(aIndex)} and ${displayUserName(bIndex)}`;

    return (
      <div className="modal-overlay" onClick={() => setSimilarityModal(null)}>
        <div className="modal-content" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h3>{title}</h3>
            <div className="metric-toggle">
              <label>Metric:</label>
              <select
                value={metric}
                onChange={(e) => setSimilarityModal({ aIndex, bIndex, metric: e.target.value as any })}
              >
                <option value="cosine">Cosine</option>
                <option value="pearson">Pearson (optional)</option>
              </select>
            </div>
          </div>

          <div className="modal-section">
            <h4>Shared Ratings by Genre</h4>
            <div className="shared-table">
              <div className="row header">
                <div>Genre</div>
                <div>{displayUserName(aIndex)}</div>
                <div>{displayUserName(bIndex)}</div>
              </div>
              {details.shared.length ? details.shared.map((r, idx) => (
                <div key={idx} className="row">
                  <div>{r.genre}</div>
                  <div>{r.a}</div>
                  <div>{r.b}</div>
                </div>
              )) : (
                <div className="row"><div>No co-rated genres</div></div>
              )}
            </div>
          </div>

          <div className="modal-section">
            <h4>Calculation</h4>
            {details.shared.length ? (
              <div className="calc-block">
                <div className="calc-line"><strong>Dot product</strong> = Σ(a_i × b_i) = {details.dotProduct.toFixed(3)}</div>
                <div className="calc-line"><strong>‖A‖</strong> = sqrt(Σ a_i^2) = {details.normA.toFixed(3)}</div>
                <div className="calc-line"><strong>‖B‖</strong> = sqrt(Σ b_i^2) = {details.normB.toFixed(3)}</div>
                <div className="calc-line formula">
                  {metric === 'cosine' ? 'cosine(A,B) = (A · B) / (‖A‖‖B‖)' : 'pearson(A,B) = cov(A,B)/(σ_A σ_B)'}
                </div>
                <div className="calc-result">Similarity = {details.similarity.toFixed(3)}</div>
              </div>
            ) : (
              <div className="calc-block">No shared ratings; similarity defined as 0.</div>
            )}
          </div>

          <div className="modal-actions">
            <button className="btn" onClick={() => setSimilarityModal(null)}>Close</button>
          </div>
        </div>
      </div>
    );
  };
  const renderTargetRecommendations = (scores: number[] | undefined | null, title: string) => {
    if (!scores) return null;
    const indexed = scores.map((s, i) => ({ i, s }));
    indexed.sort((a, b) => b.s - a.s);
    const top = indexed.slice(0, 3);
    return (
      <div className="target-recs">
        <h4>{title}</h4>
        <div className="recommendations-list">
          {top.map(({ i, s }) => (
            <div key={i} className="recommendation-item">
              <span className="rec-genre">{genres[i]}</span>
              <span className="rec-score">{s.toFixed(2)}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };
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
        <div className="matrix-display">
          <h4>User-User Similarity Matrix</h4>
          <div className="matrix-grid clickable">
            {/* header row */}
            <div className="matrix-row">
              <div className="matrix-cell header empty"></div>
              {users.map((_, j) => (
                <div key={j} className="matrix-cell header">{displayUserName(j)}</div>
              ))}
            </div>
            {recSysData.collaborative.user_similarity_matrix.map((row, i) => (
              <div key={i} className="matrix-row">
                <div className="matrix-cell header">{displayUserName(i)}</div>
                {row.map((value, j) => {
                  const maxValue = 1; const minValue = 0; // cosine in [0,1]
                  const intensity = (value - minValue) / (maxValue - minValue || 1);
                  const color = `rgba(0, 123, 255, ${intensity})`;
                  const isSelf = i === j;
                  return (
                    <div
                      key={j}
                      className={`matrix-cell ${isSelf ? 'disabled' : 'clickable-cell'}`}
                      style={{ backgroundColor: color, cursor: isSelf ? 'default' : 'pointer' }}
                      title={isSelf ? 'Self similarity' : 'Click or hover for explanation'}
                      onMouseEnter={(e)=> { if (!isSelf) setUuHover({ a:i, b:j, x:e.clientX, y:e.clientY }); }}
                      onMouseLeave={()=> setUuHover(null)}
                      onClick={() => { if (!isSelf) setSimilarityModal({ aIndex: i, bIndex: j, metric: 'cosine' }); }}
                    >
                      {value.toFixed(2)}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          {uuHover && (()=> { 
            const det = calculateCosineSimilarity(uuHover.a, uuHover.b);
            const aVec = det.shared.map(s=> s.a);
            const bVec = det.shared.map(s=> s.b);
            return (
              <div className="cb-tooltip" style={{ left: uuHover.x + 10, top: uuHover.y + 10 }}>
                <div className="cb-tooltip-title">Similarity between {displayUserName(uuHover.a)} and {displayUserName(uuHover.b)}</div>
                <div className="cb-tooltip-row"><code>{displayUserName(uuHover.a)}</code> = [{aVec.join(', ')}]</div>
                <div className="cb-tooltip-row"><code>{displayUserName(uuHover.b)}</code> = [{bVec.join(', ')}]</div>
                <div className="cb-tooltip-formula">cosine(A,B) = (A·B) / (‖A‖‖B‖)</div>
                <div className="cb-tooltip-row">A·B = {det.dotProduct.toFixed(3)}</div>
                <div className="cb-tooltip-row">‖A‖ = {det.normA.toFixed(3)}, ‖B‖ = {det.normB.toFixed(3)}</div>
                <div className="cb-tooltip-result">Result = <strong>{det.similarity.toFixed(3)}</strong></div>
              </div>
            );
          })()}
        </div>
        
        <div className="similar-users">
          <h4>Top Similar Users</h4>
          {Object.entries(recSysData.collaborative.top_similar_users).map(([user, data]) => (
            <div key={user} className="similar-user-group">
              <strong>{toFriendlyUser(user)}:</strong>
              <div className="similar-list">
                {data.similar_users.map((similarUser, index) => (
                  <span key={index} className="similar-user">
                    {toFriendlyUser(similarUser)} ({data.similarities[index].toFixed(3)})
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
        {renderTargetRecommendations(
          recSysData.collaborative.recommendations_for_target?.scores,
          'Target User Recommendations (CF)'
        )}
      </div>
    );
  };

  const renderContentBasedInternals = () => {
    if (!recSysData?.content_based) return null;

    const ugm = recSysData.content_based.user_genre_matrix; // users x genres
    const gsm = recSysData.content_based.genre_similarity_matrix; // genres x genres

    const getGenreVector = (genreIdx: number) => ugm.map(row => row[genreIdx]);
    const normalizeVec = (v: number[]) => {
      const norm = Math.sqrt(v.reduce((s, x) => s + x*x, 0)) || 1; return v.map(x => x / norm);
    };
    const cosine = (a: number[], b: number[]) => { let dot=0,na=0,nb=0; for(let i=0;i<a.length;i++){dot+=a[i]*b[i];na+=a[i]*a[i];nb+=b[i]*b[i];} const denom=Math.sqrt(na)*Math.sqrt(nb); return denom? dot/denom:0; };
    const euclidean = (a: number[], b: number[]) => { let s=0; for(let i=0;i<a.length;i++){const d=a[i]-b[i]; s+=d*d;} return Math.sqrt(s); };
    const manhattan = (a: number[], b: number[]) => { let s=0; for(let i=0;i<a.length;i++){s+=Math.abs(a[i]-b[i]);} return s; };

    const tooltipFor = (gi: number, gj: number) => {
      const va = getGenreVector(gi); const vb = getGenreVector(gj);
      const title = `Similarity between ${genres[gi]} and ${genres[gj]}`;
      let formula='', result=0; if(cbMetric==='cosine'){formula='cosine(A,B) = (A·B)/(‖A‖‖B‖)'; result=cosine(va,vb);} if(cbMetric==='euclidean'){formula='euclidean(A,B) = √Σ(Ai−Bi)^2'; result=euclidean(va,vb);} if(cbMetric==='manhattan'){formula='manhattan(A,B) = Σ|Ai−Bi|'; result=manhattan(va,vb);} return { title, va, vb, formula, result };
    };

    const handleSlider = (genreIdx: number, value: number) => {
      if (!onMatrixChange) return;
      const newMatrix = matrix.map(r => [...r]);
      newMatrix[cbInspectedUser][genreIdx] = value;
      onMatrixChange(newMatrix);
    };

    // Top similar genres via weighted sum of genre similarities by user's ratings
    const userRatings = matrix[cbInspectedUser].map(v => v ?? 0);
    const genreScores = gsm.map((_row, j) => { let s=0; for(let i=0;i<gsm.length;i++){ s += userRatings[i]*gsm[i][j]; } return s; });
    const topGenres = genreScores.map((s,j)=>({j,s})).sort((a,b)=>b.s-a.s).slice(0,3);

    return (
      <div className="internals-content">
        <h3>Content-Based Filtering Internals</h3>
        <div className="matrix-display">
          <h4>User-Genre Matrix (Original)</h4>
          <div className="matrix-grid clickable">
            <div className="matrix-row">
              <div className="matrix-cell header empty"></div>
              {genres.map((g, j)=> (
                <div key={j} className="matrix-cell header">{g}</div>
              ))}
            </div>
            {ugm.map((row, i) => (
              <div key={i} className="matrix-row">
                <div className="matrix-cell header">{displayUserName(i)}</div>
                {row.map((val, j) => {
                  const intensity = Math.max(0, Math.min(1, val/5));
                  const color = `rgba(0, 123, 255, ${intensity})`;
                  return (
                    <div
                      key={j}
                      className="matrix-cell clickable-cell"
                      style={{ backgroundColor: color, cursor:'help' }}
                      onMouseEnter={(e)=> setUgHover({ u:i, g:j, x:e.clientX, y:e.clientY })}
                      onMouseLeave={()=> setUgHover(null)}
                    >
                      {val.toFixed(0)}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          {ugHover && (()=>{
            const { u, g } = ugHover;
            const vec = ugm[u];
            const norm = Math.sqrt(vec.reduce((s, x)=> s + x*x, 0));
            const normalized = norm ? (vec[g] / norm) : 0;
            return (
              <div className="cb-tooltip" style={{ left: ugHover.x + 10, top: ugHover.y + 10 }}>
                <div className="cb-tooltip-title">Rating of {displayUserName(u)} for {genres[g]}</div>
                <div className="cb-tooltip-row">Vector = [{vec.join(', ')}]</div>
                <div className="cb-tooltip-row">‖Vector‖ = sqrt(Σ r_i^2) = {norm.toFixed(3)}</div>
                <div className="cb-tooltip-formula">Normalized component for {genres[g]}: r / ‖Vector‖</div>
                <div className="cb-tooltip-result">= {vec[g].toFixed(0)} / {norm.toFixed(3)} = <strong>{normalized.toFixed(3)}</strong></div>
              </div>
            );
          })()}
        </div>

        <div className="matrix-display">
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <h4>Genre-Genre Similarity Matrix</h4>
            <div className="metric-toggle">
              <label>Metric:</label>
              <select value={cbMetric} onChange={(e)=> setCbMetric(e.target.value as any)}>
                <option value="cosine">Cosine</option>
                <option value="euclidean">Euclidean</option>
                <option value="manhattan">Manhattan</option>
              </select>
            </div>
          </div>
          <div className="matrix-grid clickable">
            <div className="matrix-row">
              <div className="matrix-cell header empty"></div>
              {genres.map((g,j)=>(<div key={j} className="matrix-cell header">{g}</div>))}
            </div>
            {gsm.map((_row,i)=> (
              <div key={i} className="matrix-row">
                <div className="matrix-cell header">{genres[i]}</div>
                {gsm[i].map((_val,j)=> {
                  const isDiag = i===j;
                  // compute metric value dynamically from UGM columns
                  const va = ugm.map(r=> r[i]);
                  const vb = ugm.map(r=> r[j]);
                  let raw:number; let simForColor:number;
                  if (cbMetric==='cosine') { raw = cosine(va,vb); simForColor = (raw+1)/2; /* safety if neg */ }
                  else if (cbMetric==='euclidean') { raw = euclidean(va,vb); simForColor = 1/(1+raw); }
                  else { raw = manhattan(va,vb); simForColor = 1/(1+raw); }
                  const intensity = Math.max(0, Math.min(1, simForColor));
                  const color = `rgba(40, 167, 69, ${intensity})`;
                  return (
                    <div key={j} className={`matrix-cell ${isDiag?'disabled':'clickable-cell'}`} style={{backgroundColor: color, cursor: isDiag?'default':'help'}}
                      onMouseEnter={(e)=> setCbHover({a:i,b:j,x:e.clientX,y:e.clientY})}
                      onMouseLeave={()=> setCbHover(null)}
                    >{raw.toFixed(2)}</div>
                  );
                })}
              </div>
            ))}
          </div>
          {cbHover && (()=>{ const info = tooltipFor(cbHover.a, cbHover.b); return (
            <div className="cb-tooltip" style={{ left: cbHover.x+10, top: cbHover.y+10 }}>
              <div className="cb-tooltip-title">{info.title}</div>
              <div className="cb-tooltip-row"><code>{genres[cbHover.a]}</code> = [{info.va.join(', ')}]</div>
              <div className="cb-tooltip-row"><code>{genres[cbHover.b]}</code> = [{info.vb.join(', ')}]</div>
              <div className="cb-tooltip-formula">{info.formula}</div>
              <div className="cb-tooltip-result">Result: <strong>{info.result.toFixed(3)}</strong></div>
            </div>
          ); })()}
        </div>

        <div className="inspector">
          <h4>Taste Profile Inspector</h4>
          <div className="inspector-controls">
            <label>User:</label>
            <select value={cbInspectedUser} onChange={(e)=> setCbInspectedUser(parseInt(e.target.value))}>
              {users.map((_,i)=>(<option key={i} value={i}>{displayUserName(i)}</option>))}
            </select>
          </div>
          <div className="inspector-grid">
            <div className="inspector-section">
              <h5>Ratings</h5>
              {genres.map((g,idx)=> (
                <div key={idx} className="slider-row">
                  <span className="genre">{g}</span>
                  <input type="range" min={0} max={5} step={1}
                    value={matrix[cbInspectedUser][idx] ?? 0}
                    onChange={(e)=> handleSlider(idx, parseInt(e.target.value))}/>
                  <span className="val">{matrix[cbInspectedUser][idx] ?? 0}</span>
                </div>
              ))}
              <div className="slider-actions">
                <button className="btn" onClick={()=> { if (!onMatrixChange) return; const newM = matrix.map(r=> r.map(v=> Math.floor(Math.random()*6))); onMatrixChange(newM); }}>Randomize Ratings</button>
              </div>
            </div>
            <div className="inspector-section">
              <h5>Normalized Vector</h5>
              <div className="code-card">[
                {normalizeVec(matrix[cbInspectedUser].map(v=> v??0)).map((v,i)=> (<span key={i}>{v.toFixed(3)}{i<genres.length-1?', ':''}</span>))}
              ]</div>
              <h5>Top Similar Genres</h5>
              <div className="pill-list">
                {topGenres.map(({j,s})=> (<span key={j} className="pill" onClick={()=> setCbExplainGenre(j)} title="Why was this recommended?">{genres[j]} <span className="score">{s.toFixed(2)}</span></span>))}
              </div>
            </div>
          </div>
        </div>

        <div className="compare-metrics">
          <h4>Compare Similarity Metrics</h4>
          <CompareUsersMetrics users={users} matrix={matrix} />
        </div>

        {renderTargetRecommendations(
          recSysData.content_based.recommendations_for_target?.scores,
          'Target User Recommendations (Content-Based)'
        )}
      </div>
    );
  };

  const renderCBExplainModal = () => {
    if (cbExplainGenre === null || !recSysData?.content_based) return null;
    const j = cbExplainGenre;
    const gsm = recSysData.content_based.genre_similarity_matrix;
    const ratings = matrix[cbInspectedUser].map(v=> v??0);
    const contributions = genres.map((g, i) => ({ genre: g, rating: ratings[i], sim: gsm[i][j], contrib: ratings[i]*gsm[i][j] }));
    const total = contributions.reduce((s,c)=> s + c.contrib, 0);
    return (
      <div className="modal-overlay" onClick={()=> setCbExplainGenre(null)}>
        <div className="modal-content" onClick={(e)=> e.stopPropagation()}>
          <div className="modal-header">
            <h3>Why {genres[j]} is recommended to {displayUserName(cbInspectedUser)}</h3>
          </div>
          <div className="modal-section">
            <div className="shared-table">
              <div className="row header"><div>Genre i</div><div>Rating(i)</div><div>Sim(i,{genres[j]})</div></div>
              {contributions.map((c,idx)=> (
                <div className="row" key={idx}><div>{c.genre}</div><div>{c.rating}</div><div>{c.sim.toFixed(3)} ({(c.contrib).toFixed(2)})</div></div>
              ))}
            </div>
            <div className="calc-block" style={{marginTop:8}}>
              <div className="calc-line formula">Score({genres[j]}) = Σ rating(i) × sim(i,{genres[j]})</div>
              <div className="calc-result">Total Score = {total.toFixed(3)}</div>
            </div>
          </div>
          <div className="modal-actions"><button className="btn" onClick={()=> setCbExplainGenre(null)}>Close</button></div>
        </div>
      </div>
    );
  };

  const CompareUsersMetrics: React.FC<{users:string[]; matrix: UserItemMatrixData}> = ({ users, matrix }) => {
    const [a, setA] = React.useState(0);
    const [b, setB] = React.useState(1);
    const vec = (idx:number) => matrix[idx].map(v=> v??0);
    const cosine = (x:number[], y:number[])=>{let dot=0,na=0,nb=0; for(let i=0;i<x.length;i++){dot+=x[i]*y[i];na+=x[i]*x[i];nb+=y[i]*y[i];} const denom=Math.sqrt(na)*Math.sqrt(nb); return denom?dot/denom:0;};
    const euclid = (x:number[], y:number[])=>{let s=0; for(let i=0;i<x.length;i++){const d=x[i]-y[i]; s+=d*d;} return Math.sqrt(s);};
    const manhat = (x:number[], y:number[])=>{let s=0; for(let i=0;i<x.length;i++){s+=Math.abs(x[i]-y[i]);} return s;};
    const va = vec(a), vb = vec(b);
    return (
      <div className="compare-grid">
        <div className="compare-controls">
          <label>A:</label>
          <select value={a} onChange={(e)=> setA(parseInt(e.target.value))}>{users.map((_,i)=>(<option key={i} value={i}>{displayUserName(i)}</option>))}</select>
          <label>B:</label>
          <select value={b} onChange={(e)=> setB(parseInt(e.target.value))}>{users.map((_,i)=>(<option key={i} value={i}>{displayUserName(i)}</option>))}</select>
        </div>
        <div className="code-card">A = [{va.join(', ')}]</div>
        <div className="code-card">B = [{vb.join(', ')}]</div>
        <div className="metrics-row">
          <div className="pill">Cosine: <span className="score">{cosine(va,vb).toFixed(3)}</span></div>
          <div className="pill">Euclidean: <span className="score">{euclid(va,vb).toFixed(3)}</span></div>
          <div className="pill">Manhattan: <span className="score">{manhat(va,vb).toFixed(3)}</span></div>
        </div>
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
        {renderTargetRecommendations(
          recSysData.matrix_factorization.recommendations_for_target?.scores,
          'Target User Recommendations (MF)'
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
        {renderTargetRecommendations(
          recSysData.hybrid.recommendations_for_target?.scores,
          'Target User Recommendations (Hybrid)'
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
        {renderTargetRecommendations(
          recSysData.session_based.recommendations_for_target?.scores,
          'Next-Genre Recommendations from Target Top Genre'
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
      {renderSimilarityModal()}
      {renderCBExplainModal()}
    </div>
  );
};

export default InternalsPanel;
