# RecSys Lab: The Algorithmic Playground

An Interactive Visualization Platform for Recommendation System Internals

## Project Vision

To create a definitive educational web application that transforms abstract recommendation algorithms into tangible, interactive experiences. This platform empowers students and developers to visually dissect and understand the exact data structures and mathematical operations that generate recommendations.

**Core Design Principle:** Transparency Over Magic - Every visualization prioritizes exposing the internal state and calculations of the model.

## Architecture

### Backend (FastAPI)
- **Role:** Stateless calculation engine
- **API Endpoint:** Single `/calculate` endpoint accepting POST requests with current 10x5 matrix
- **Response:** Comprehensive JSON containing all pre-computed results for every model

### Frontend (React + D3.js)
- **Role:** Visualization and interaction layer
- **State Management:** Central management of user-item matrix
- **Libraries:**
  - D3.js for custom visualizations (network graph, scatter plot)
  - Chart.js/Recharts for standard bar/radar charts
- **Communication:** Asynchronous API calls to backend

## Core Features

### The Central Datastore: Live User-Item Matrix
- Interactive 10x5 heatmap representing user-genre affinities (scores 1-5)
- Visual feedback through color intensity reflecting score values
- Control buttons for:
  - "Reset to Default Seed" (pre-configured interesting dataset)
  - "Example Scenarios" ("The Popularity Bias", "The Niche Community", etc.)

### Universal "Internals" Panel
- Fixed right-side panel showing raw data structures behind visualizations
- Context-aware display changes with each model tab:
  - Collaborative: Shows 10x10 User-User Similarity Matrix heatmap
  - Content-Based: Shows original 10x5 User-Genre Matrix
  - Matrix Factorization: Shows User-Factor (10x3) and Genre-Factor (5x3) matrices
  - Hybrid: Shows raw scored outputs from both constituent models
  - Session-Based: Shows transition probability matrix

## Getting Started

### Prerequisites
- Python 3.8+
- Node.js 16+
- npm or yarn

### Installation

1. Clone the repository
2. Set up backend:
   ```bash
   cd backend
   pip install -r requirements.txt
   uvicorn main:app --reload
   ```

3. Set up frontend:
   ```bash
   cd frontend
   npm install
   npm start
   ```

## Development

This project uses git for version control with comprehensive tracking of all changes. Every modification, addition, and deletion is tracked to maintain a complete development history.

## License

MIT License
