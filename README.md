# RecSys Lab — The Algorithmic Playground

An interactive, teaching‑first platform that exposes how common recommender‑system algorithms work under the hood. Every view favors transparency over “magic” by showing the exact matrices, vectors, and math used to compute scores.

---

## Table of Contents

1. Overview
2. What’s Inside (Features)
3. Architecture
4. Running the App
5. API Reference (Backend)
6. Frontend Walkthrough
7. Development Notes
8. Troubleshooting

---

## 1) Overview

- Audience: students, practitioners, and anyone learning recommender systems
- Goal: turn abstract concepts into concrete, clickable visuals
- Core data: a live 5×5 User×Genre ratings matrix (ratings 0–5, 0 means unrated/neutral)

---

## 2) What’s Inside (Features)

User‑Item Matrix (5×5)
- Edit ratings directly or via star buttons and number inputs (0–5)
- “Reset to Default Seed” and scenario loader (Popularity Bias, Niche Community, Default Seed)
- Target User selector — drives “for whom” we compute recommendations across all models

Collaborative Filtering
- User–User similarity network (D3) with zoom/pan and node hover guides
- Similarity matrix heatmap in Internals
- Click or hover any similarity cell to see step‑by‑step cosine similarity math (dot product, norms, result)

Content‑Based Filtering
- User‑Genre matrix and Genre‑Genre similarity matrix with interactive explanations on hover
- Taste Profile Inspector: select a user to see ratings, normalized vector, and top‑similar genres; includes live sliders (0–5) that recompute everything in real time

Matrix Factorization
- User‑Factor and Genre‑Factor matrices with diverging heatmaps and tooltips
- Reconstructed Matrix with dot‑product breakdown on hover
- Sliders for factors + Reset; optional “Show math” formulas under matrices and reconstruction

Hybrid Recommender
- Blending slider with presets (Most Content‑Based, Balanced, Most Collaborative) and ratio bar
- Three‑panel view: Collaborative Results | Hybrid Results | Content‑Based Results
- Heatmap of blended scores (Users × Genres)
- Rich tooltips on hover for every score:
  - Collaborative: top‑3 neighbors, similarities, weighted‑average formula and exact calculation
  - Content‑Based: user vector, genre vector, cosine(A·B/‖A‖‖B‖)
  - Hybrid: (Collaborative × α) + (Content × (1−α)) with current α and numbers

Session / Sequence‑Based (Markov‑style)
- Renamed for clarity: “Sequence‑Based Recommendations: Discover What Comes Next”
- Visual journey builder + example button
- Transition matrix heatmap with row/column highlight and tooltip math:
  - Shows From→To, raw counts, row totals, and probability = count/total

---

## 3) Architecture

Backend — FastAPI (`backend/`)
- Stateless calculation engine
- Endpoints:
  - `POST /calculate` — computes all algorithms for the provided matrix (and optional target user)
  - `GET /scenarios` — returns predefined matrices for demos

Frontend — React + TypeScript (`frontend/`)
- Components per algorithm in `src/components/algorithms/`
- D3 used for custom visuals (network, interactive heatmaps)
- State flows from the central User×Genre matrix; most views recompute on change

---

## 4) Running the App

Quick start (from repo root)

```bash
# Option A: use the helper script
./start.sh

# Option B: manual
## Backend
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000

## Frontend
cd ../frontend
npm install
npm start
```

Open the UI at http://localhost:3000 (frontend talks to backend at http://localhost:8000).

Prerequisites
- Python 3.9+ recommended
- Node.js 16+ (Node 18 LTS recommended)

---

## 5) API Reference (Backend)

`POST /calculate`
- Body
```json
{
  "matrix": [[0-5 or null] × 5] × 5,
  "target_user": 0-4 (optional)
}
```
- Returns: a `RecSysResponse` object with these sections
  - `collaborative`: `user_similarity_matrix`, `top_similar_users`, `recommendations_for_target`
  - `content_based`: `user_genre_matrix`, `genre_similarity_matrix`, `recommendations_for_target`
  - `matrix_factorization`: `user_factors`, `genre_factors`, `reconstructed_matrix`, `recommendations_for_target`
  - `hybrid`: `collaborative_weight`, `content_weight`, `hybrid_scores`, `recommendations_for_target`
  - `session_based`: `transition_matrix`, `raw_counts`, `genre_names`, `recommendations_for_target`

`GET /scenarios`
- Returns a dictionary of named demo matrices: `default_seed`, `popularity_bias`, `niche_community`.

Notes
- Ratings are treated as 0–5; `null` in input becomes 0 internally for computations.
- Session‑based returns both normalized probabilities and raw transition counts (used for tooltips).

---

## 6) Frontend Walkthrough

Key files
- `src/App.tsx` — top‑level layout, target‑user selector, matrix + tabs
- `src/components/UserItemMatrix.*` — editable matrix with controls and legend
- `src/components/InternalsPanel.*` — matrices and internals per algorithm with interactive math tooltips
- Algorithms (`src/components/algorithms/`):
  - `CollaborativeFiltering.tsx` — network graph (zoom/pan), similarity matrix with click/hover math
  - `ContentBasedFiltering.tsx` — matrix views, taste inspector, sliders, hover explanations
  - `MatrixFactorization.tsx` — factor heatmaps, reconstructed matrix, sliders + formulas
  - `HybridRecommender.tsx` — blending slider, 3‑panel lists, score heatmap, hover math tooltips
  - `SessionBasedRecommender.tsx` — journey builder, next‑up panel, interactive transition heatmap

Usage tips
- Choose a Target User to personalize all recommendations.
- Hover cells/scores to see the exact formulas and terms.
- Drag/zoom the collaborative network to explore neighborhoods.
- Use the Hybrid presets to feel how α affects final ranking.

---

## 7) Development Notes

- Code style: small, focused components; plain CSS modules for predictability
- D3 usage: kept to localized components to minimize side‑effects
- Data shape: see `frontend/src/types.ts` for the full `RecSysData` definition
- Git: all files are tracked; use conventional commits if possible

---

## 8) Troubleshooting

Nothing loads / CORS error
- Ensure backend is on http://localhost:8000 and frontend on http://localhost:3000

Tooltips don’t appear
- Hover over the entire row item (not just the badge); there’s a ~300ms delay

Session heatmap tooltip shows counts ≈ 100, totals = 100
- When `raw_counts` isn’t provided, the UI falls back to estimated counts from probabilities

Out‑of‑sync scores after slider move
- Wait up to a frame; hybrid tooltips recompute on every slider change

---

MIT License
