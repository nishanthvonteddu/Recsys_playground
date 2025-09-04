from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.decomposition import NMF
import json

app = FastAPI(title="RecSys Lab API", version="1.0.0")

# Enable CORS for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # React dev server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class UserItemMatrix(BaseModel):
    matrix: List[List[Optional[int]]]  # 10x5 matrix with values 1-5 or None
    scenario: Optional[str] = None

class RecSysResponse(BaseModel):
    collaborative: Dict[str, Any]
    content_based: Dict[str, Any]
    matrix_factorization: Dict[str, Any]
    hybrid: Dict[str, Any]
    session_based: Dict[str, Any]

def preprocess_matrix(matrix: List[List[Optional[int]]]) -> np.ndarray:
    """Convert matrix to numpy array, replacing None with 0"""
    return np.array([[val if val is not None else 0 for val in row] for row in matrix])

def collaborative_filtering(matrix: np.ndarray) -> Dict[str, Any]:
    """Calculate collaborative filtering results"""
    # Calculate user-user similarity matrix
    user_similarity = cosine_similarity(matrix)
    
    # Get top similar users for each user
    top_similar_users = {}
    for i in range(len(user_similarity)):
        # Get indices sorted by similarity (excluding self)
        similar_indices = np.argsort(user_similarity[i])[::-1][1:6]  # Top 5
        top_similar_users[f"user_{i+1}"] = {
            "similar_users": [f"user_{idx+1}" for idx in similar_indices],
            "similarities": user_similarity[i][similar_indices].tolist()
        }
    
    return {
        "user_similarity_matrix": user_similarity.tolist(),
        "top_similar_users": top_similar_users
    }

def content_based_filtering(matrix: np.ndarray) -> Dict[str, Any]:
    """Calculate content-based filtering results"""
    # For content-based, we'll use the original matrix as user profiles
    # and calculate genre similarities
    genre_similarity = cosine_similarity(matrix.T)  # Transpose for genre-genre similarity
    
    return {
        "user_genre_matrix": matrix.tolist(),
        "genre_similarity_matrix": genre_similarity.tolist()
    }

def matrix_factorization(matrix: np.ndarray, n_factors: int = 3) -> Dict[str, Any]:
    """Calculate matrix factorization results"""
    # Use NMF for matrix factorization
    model = NMF(n_components=n_factors, random_state=42)
    user_factors = model.fit_transform(matrix)
    genre_factors = model.components_
    
    # Reconstruct the matrix
    reconstructed = np.dot(user_factors, genre_factors)
    
    return {
        "user_factors": user_factors.tolist(),
        "genre_factors": genre_factors.tolist(),
        "reconstructed_matrix": reconstructed.tolist(),
        "n_factors": n_factors
    }

def hybrid_recommendation(matrix: np.ndarray, collaborative_weight: float = 0.7) -> Dict[str, Any]:
    """Calculate hybrid recommendation results"""
    # Get collaborative and content-based results
    collab_results = collaborative_filtering(matrix)
    content_results = content_based_filtering(matrix)
    
    # Simple hybrid: weighted combination
    user_similarity = np.array(collab_results["user_similarity_matrix"])
    genre_similarity = np.array(content_results["genre_similarity_matrix"])
    
    # This is a simplified hybrid approach
    hybrid_scores = collaborative_weight * user_similarity + (1 - collaborative_weight) * np.mean(genre_similarity)
    
    return {
        "collaborative_weight": collaborative_weight,
        "content_weight": 1 - collaborative_weight,
        "hybrid_scores": hybrid_scores.tolist(),
        "collaborative_component": collab_results,
        "content_component": content_results
    }

def session_based_recommendation(matrix: np.ndarray) -> Dict[str, Any]:
    """Calculate session-based recommendation results"""
    # Create transition probability matrix between genres
    # This is a simplified approach - in reality, this would be based on user sessions
    genre_transitions = np.zeros((5, 5))  # 5 genres
    
    # Simple transition probabilities (this would be learned from actual session data)
    for i in range(5):
        for j in range(5):
            if i != j:
                genre_transitions[i][j] = np.random.random() * 0.3  # Random transitions
            else:
                genre_transitions[i][j] = 0.4  # Stay in same genre
    
    # Normalize rows
    genre_transitions = genre_transitions / genre_transitions.sum(axis=1, keepdims=True)
    
    return {
        "transition_matrix": genre_transitions.tolist(),
        "genre_names": ["Action", "Comedy", "Drama", "Sci-Fi", "Horror"]
    }

@app.get("/")
async def root():
    return {"message": "RecSys Lab API is running!"}

@app.post("/calculate", response_model=RecSysResponse)
async def calculate_recommendations(data: UserItemMatrix):
    """Main endpoint that calculates all recommendation algorithms"""
    try:
        # Validate matrix dimensions
        if len(data.matrix) != 10 or any(len(row) != 5 for row in data.matrix):
            raise HTTPException(status_code=400, detail="Matrix must be 10x5")
        
        # Convert to numpy array
        matrix = preprocess_matrix(data.matrix)
        
        # Calculate all recommendation algorithms
        collab_results = collaborative_filtering(matrix)
        content_results = content_based_filtering(matrix)
        mf_results = matrix_factorization(matrix)
        hybrid_results = hybrid_recommendation(matrix)
        session_results = session_based_recommendation(matrix)
        
        return RecSysResponse(
            collaborative=collab_results,
            content_based=content_results,
            matrix_factorization=mf_results,
            hybrid=hybrid_results,
            session_based=session_results
        )
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/scenarios")
async def get_scenarios():
    """Get predefined scenarios for testing"""
    scenarios = {
        "popularity_bias": {
            "name": "The Popularity Bias",
            "description": "Most users like popular genres, creating a bias toward mainstream content",
            "matrix": [
                [5, 4, 3, 2, 1],  # User 1: Loves Action, likes Comedy, etc.
                [4, 5, 4, 3, 2],  # User 2: Loves Comedy, likes Action
                [3, 4, 5, 4, 3],  # User 3: Loves Drama
                [2, 3, 4, 5, 4],  # User 4: Loves Sci-Fi
                [1, 2, 3, 4, 5],  # User 5: Loves Horror
                [5, 3, 2, 1, 1],  # User 6: Action fan
                [3, 5, 3, 2, 2],  # User 7: Comedy fan
                [2, 3, 5, 3, 2],  # User 8: Drama fan
                [1, 2, 3, 5, 3],  # User 9: Sci-Fi fan
                [1, 1, 2, 3, 5]   # User 10: Horror fan
            ]
        },
        "niche_community": {
            "name": "The Niche Community",
            "description": "Small groups with very specific tastes, creating niche communities",
            "matrix": [
                [5, 1, 1, 1, 1],  # User 1: Pure Action fan
                [1, 5, 1, 1, 1],  # User 2: Pure Comedy fan
                [1, 1, 5, 1, 1],  # User 3: Pure Drama fan
                [1, 1, 1, 5, 1],  # User 4: Pure Sci-Fi fan
                [1, 1, 1, 1, 5],  # User 5: Pure Horror fan
                [5, 2, 1, 1, 1],  # User 6: Action + slight Comedy
                [2, 5, 2, 1, 1],  # User 7: Comedy + slight Action/Drama
                [1, 2, 5, 2, 1],  # User 8: Drama + slight Comedy/Sci-Fi
                [1, 1, 2, 5, 2],  # User 9: Sci-Fi + slight Drama/Horror
                [1, 1, 1, 2, 5]   # User 10: Horror + slight Sci-Fi
            ]
        },
        "default_seed": {
            "name": "Default Seed",
            "description": "Balanced dataset with interesting patterns for demonstration",
            "matrix": [
                [4, 3, 2, 5, 1],  # User 1: Sci-Fi lover
                [3, 4, 5, 2, 1],  # User 2: Drama lover
                [2, 5, 3, 1, 4],  # User 3: Comedy + Horror
                [5, 2, 1, 4, 3],  # User 4: Action + Sci-Fi
                [1, 3, 4, 2, 5],  # User 5: Horror lover
                [3, 4, 2, 5, 1],  # User 6: Comedy + Sci-Fi
                [4, 1, 5, 3, 2],  # User 7: Action + Drama
                [2, 5, 4, 1, 3],  # User 8: Comedy + Drama
                [5, 1, 2, 4, 3],  # User 9: Action + Sci-Fi
                [1, 4, 3, 2, 5]   # User 10: Comedy + Horror
            ]
        }
    }
    return scenarios

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
