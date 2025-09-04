# RecSys Lab User Guide

## Getting Started

### Quick Start
1. Run the startup script: `./start.sh`
2. Open your browser to `http://localhost:3000`
3. Start exploring recommendation algorithms!

### Manual Setup

#### Backend Setup
```bash
cd backend
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

#### Frontend Setup
```bash
cd frontend
npm install
npm start
```

## Features Overview

### 1. Interactive User-Item Matrix
- **10×5 Matrix**: 10 users × 5 genres (Action, Comedy, Drama, Sci-Fi, Horror)
- **Direct Editing**: Click any cell to input ratings (1-5) or leave empty for unrated
- **Visual Feedback**: Color-coded heatmap showing rating intensity
- **Predefined Scenarios**: Load interesting datasets to explore different behaviors

### 2. Algorithm Tabs

#### Collaborative Filtering 👥
- **Network Visualization**: Interactive user similarity network
- **Neighbor Selection**: Adjust K-value to see top similar users
- **Click Interactions**: Click user nodes to see their most similar neighbors
- **Real-time Updates**: Network updates as you modify the matrix

#### Content-Based Filtering 🎯
- **Taste Space**: 2D scatter plot showing user taste profiles
- **Distance Metrics**: Switch between Cosine, Euclidean, and Manhattan distances
- **Profile Visualization**: Bar charts showing genre preferences
- **Interactive Selection**: Click points to see detailed user profiles

#### Matrix Factorization 🔢
- **Latent Factors**: Interactive sliders to manipulate 3 latent factors
- **Matrix Visualization**: See User-Factor and Genre-Factor matrices
- **Profile Reconstruction**: Compare original vs reconstructed user profiles
- **Real-time Updates**: Watch how factor changes affect recommendations

#### Hybrid Recommender 🔄
- **Blending Control**: Adjustable slider to blend collaborative and content-based
- **Weight Visualization**: See the contribution of each approach
- **Score Breakdown**: View final, collaborative, and content-based scores
- **Dynamic Recommendations**: Recommendations update as you adjust blending

#### Session-Based Recommender 📊
- **Session Building**: Click genre buttons to build interaction sequences
- **Transition Matrix**: Visualize genre-to-genre transition probabilities
- **Next Recommendations**: See what genres are likely to be clicked next
- **Session History**: Track your complete interaction journey

### 3. Algorithm Internals Panel
- **Context-Aware**: Shows different data structures for each algorithm
- **Real-time Updates**: Internals update as you interact with visualizations
- **Detailed Views**: See similarity matrices, factor matrices, and transition probabilities
- **Hover Information**: Tooltips show exact values for each cell

## Understanding the Algorithms

### Collaborative Filtering
**How it works**: Finds users with similar tastes and recommends items liked by similar users.

**Key Concepts**:
- User-User Similarity: Cosine similarity between rating vectors
- Neighbor Selection: Top-K most similar users
- Social Network Effect: Users cluster by taste similarity

### Content-Based Filtering
**How it works**: Analyzes user preferences for different content features (genres).

**Key Concepts**:
- User Profiling: Vector representation of genre preferences
- Feature Similarity: Distance metrics between user profiles
- Taste Space: Multi-dimensional representation of user preferences

### Matrix Factorization
**How it works**: Decomposes the user-item matrix into lower-dimensional latent factors.

**Key Concepts**:
- Latent Factors: Hidden dimensions that capture user preferences
- Dimensionality Reduction: Compress information into fewer dimensions
- Reconstruction: Rebuild original matrix from factors

### Hybrid Recommendation
**How it works**: Combines multiple recommendation approaches with adjustable weights.

**Key Concepts**:
- Weighted Blending: Linear combination of different approaches
- Complementary Strengths: Each approach handles different scenarios
- Dynamic Tuning: Adjust weights based on data and performance

### Session-Based Recommendation
**How it works**: Uses interaction sequences to predict next items.

**Key Concepts**:
- Transition Modeling: Learn patterns of user navigation
- Context Awareness: Consider entire session, not just individual preferences
- Sequential Prediction: Predict next item based on current session

## Tips for Exploration

1. **Start with Default Seed**: Load the default scenario to see interesting patterns
2. **Try Different Scenarios**: Experiment with "Popularity Bias" and "Niche Community"
3. **Modify the Matrix**: Change ratings to see how algorithms adapt
4. **Use the Internals Panel**: Always check the right panel to understand what's happening
5. **Compare Algorithms**: Switch between tabs to see how different approaches handle the same data
6. **Interactive Elements**: Click, drag, and adjust controls to see real-time changes

## Troubleshooting

### Backend Issues
- **Port 8000 in use**: Change port in `uvicorn main:app --reload --port 8001`
- **Python version**: Ensure Python 3.8+ is installed
- **Dependencies**: Run `pip install -r requirements.txt` in the backend directory

### Frontend Issues
- **Port 3000 in use**: React will automatically suggest an alternative port
- **Node version**: Ensure Node.js 16+ is installed
- **Dependencies**: Run `npm install` in the frontend directory

### API Connection Issues
- **CORS errors**: Ensure backend is running on port 8000
- **Network errors**: Check that both servers are running
- **Data not loading**: Check browser console for error messages

## Advanced Usage

### Custom Scenarios
You can create custom scenarios by modifying the matrix and saving the state. The backend provides a `/scenarios` endpoint that you can extend.

### API Integration
The backend provides a RESTful API at `http://localhost:8000`:
- `POST /calculate`: Calculate all recommendation algorithms
- `GET /scenarios`: Get predefined scenarios
- `GET /docs`: Interactive API documentation

### Extending the Platform
The modular architecture makes it easy to add new algorithms:
1. Add algorithm logic to `backend/main.py`
2. Create new component in `frontend/src/components/algorithms/`
3. Add tab to `AlgorithmTabs.tsx`
4. Update types in `types.ts`

## Support

For issues, questions, or contributions:
1. Check the troubleshooting section above
2. Review the API documentation at `http://localhost:8000/docs`
3. Examine the source code for implementation details
4. Create an issue in the project repository

Happy exploring! 🎉
