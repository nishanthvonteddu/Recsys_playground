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
    matrix: List[List[Optional[int]]]  # 5x5 matrix with values 1-5 or None
    scenario: Optional[str] = None
    target_user: Optional[int] = None  # 0-based index of targeted user

class RecSysResponse(BaseModel):
    collaborative: Dict[str, Any]
    content_based: Dict[str, Any]
    matrix_factorization: Dict[str, Any]
    hybrid: Dict[str, Any]
    session_based: Dict[str, Any]

def preprocess_matrix(matrix: List[List[Optional[int]]]) -> np.ndarray:
    """Convert matrix to numpy array, replacing None with 0"""
    return np.array([[val if val is not None else 0 for val in row] for row in matrix])

def collaborative_filtering(matrix: np.ndarray, target_user: Optional[int] = None, k: int = 3) -> Dict[str, Any]:
    """Calculate collaborative filtering results"""
    # Calculate user-user similarity matrix
    user_similarity = cosine_similarity(matrix)
    
    # Get top similar users for each user
    top_similar_users = {}
    for i in range(len(user_similarity)):
        # Get indices sorted by similarity (excluding self)
        similar_indices = np.argsort(user_similarity[i])[::-1][1:k+1]
        top_similar_users[f"user_{chr(65+i)}"] = {  # A, B, C, D, E
            "similar_users": [f"user_{chr(65+idx)}" for idx in similar_indices],
            "similarities": user_similarity[i][similar_indices].tolist()
        }
    # Targeted recommendations using weighted neighbor ratings
    recommendations_for_target = None
    if target_user is not None and 0 <= target_user < matrix.shape[0]:
        sims = user_similarity[target_user].copy()
        sims[target_user] = 0  # exclude self
        neighbor_idx = sims.argsort()[::-1][:k]
        neighbor_sims = sims[neighbor_idx]
        # Weighted average of neighbor ratings per genre
        neighbor_ratings = matrix[neighbor_idx]  # k x items
        if neighbor_sims.sum() > 0:
            scores = (neighbor_ratings.T @ neighbor_sims) / (neighbor_sims.sum())
        else:
            scores = neighbor_ratings.mean(axis=0)
        # Provide top genres and raw scores
        recommendations_for_target = {
            "target_user": f"user_{chr(65+target_user)}",
            "scores": scores.tolist(),
            "neighbors": [f"user_{chr(65+i)}" for i in neighbor_idx],
            "neighbor_similarities": neighbor_sims.tolist(),
        }
    return {
        "user_similarity_matrix": user_similarity.tolist(),
        "top_similar_users": top_similar_users,
        "recommendations_for_target": recommendations_for_target,
    }

def content_based_filtering(matrix: np.ndarray, target_user: Optional[int] = None) -> Dict[str, Any]:
    """Calculate content-based filtering results"""
    # For content-based, we'll use the original matrix as user profiles
    # and calculate genre similarities
    genre_similarity = cosine_similarity(matrix.T)  # Transpose for genre-genre similarity
    
    # Targeted recommendations by propagating user's profile over genre similarity
    recommendations_for_target = None
    if target_user is not None and 0 <= target_user < matrix.shape[0]:
        user_profile = matrix[target_user]  # length items
        # Score each genre by similarity-weighted sum with user's profile
        scores = genre_similarity @ user_profile
        recommendations_for_target = {
            "target_user": f"user_{chr(65+target_user)}",
            "scores": scores.tolist(),
        }
    return {
        "user_genre_matrix": matrix.tolist(),
        "genre_similarity_matrix": genre_similarity.tolist(),
        "recommendations_for_target": recommendations_for_target,
    }

def matrix_factorization(matrix: np.ndarray, n_factors: int = 3, target_user: Optional[int] = None) -> Dict[str, Any]:
    """Calculate matrix factorization results"""
    # Use NMF for matrix factorization
    model = NMF(n_components=n_factors, random_state=42)
    user_factors = model.fit_transform(matrix)
    genre_factors = model.components_
    
    # Reconstruct the matrix
    reconstructed = np.dot(user_factors, genre_factors)
    
    recommendations_for_target = None
    if target_user is not None and 0 <= target_user < matrix.shape[0]:
        recommendations_for_target = {
            "target_user": f"user_{chr(65+target_user)}",
            "scores": reconstructed[target_user].tolist(),
        }
    return {
        "user_factors": user_factors.tolist(),
        "genre_factors": genre_factors.tolist(),
        "reconstructed_matrix": reconstructed.tolist(),
        "n_factors": n_factors,
        "recommendations_for_target": recommendations_for_target,
    }

def hybrid_recommendation(matrix: np.ndarray, collaborative_weight: float = 0.7, target_user: Optional[int] = None) -> Dict[str, Any]:
    """Calculate hybrid recommendation results"""
    # Get collaborative and content-based results
    collab_results = collaborative_filtering(matrix, target_user=target_user)
    content_results = content_based_filtering(matrix, target_user=target_user)
    
    # Simple hybrid: weighted combination
    user_similarity = np.array(collab_results["user_similarity_matrix"])
    genre_similarity = np.array(content_results["genre_similarity_matrix"])
    
    # This is a simplified hybrid approach
    hybrid_scores = collaborative_weight * user_similarity + (1 - collaborative_weight) * np.mean(genre_similarity)
    
    # Targeted hybrid scores: average of available targeted scores
    recommendations_for_target = None
    if target_user is not None and 0 <= target_user < matrix.shape[0]:
        collab_scores = None
        if collab_results.get("recommendations_for_target"):
            collab_scores = np.array(collab_results["recommendations_for_target"]["scores"])
        content_scores = None
        if content_results.get("recommendations_for_target"):
            content_scores = np.array(content_results["recommendations_for_target"]["scores"])
        if collab_scores is not None and content_scores is not None:
            hybrid_target = collaborative_weight * collab_scores + (1 - collaborative_weight) * content_scores
        elif collab_scores is not None:
            hybrid_target = collab_scores
        elif content_scores is not None:
            hybrid_target = content_scores
        else:
            hybrid_target = None
        if hybrid_target is not None:
            recommendations_for_target = {
                "target_user": f"user_{chr(65+target_user)}",
                "scores": hybrid_target.tolist(),
            }
    return {
        "collaborative_weight": collaborative_weight,
        "content_weight": 1 - collaborative_weight,
        "hybrid_scores": hybrid_scores.tolist(),
        "collaborative_component": collab_results,
        "content_component": content_results,
        "recommendations_for_target": recommendations_for_target,
    }

def session_based_recommendation(matrix: np.ndarray, target_user: Optional[int] = None) -> Dict[str, Any]:
    """Calculate session-based recommendation results.
    Returns both raw transition counts and normalized probabilities for tooltips.
    """
    n_genres = 5
    rng = np.random.default_rng(42)

    # Create a synthetic raw count matrix and derive probabilities by row-normalization
    raw_counts = np.zeros((n_genres, n_genres), dtype=int)
    for i in range(n_genres):
        base = rng.integers(30, 60)
        row = rng.integers(5, 35, size=n_genres)
        row[i] = base  # favor staying same a bit
        raw_counts[i] = row

    # Convert to probabilities
    row_sums = raw_counts.sum(axis=1, keepdims=True).astype(float)
    row_sums[row_sums == 0] = 1.0
    genre_transitions = raw_counts / row_sums

    # For targeted user, use their top-rated genre as current state
    recommendations_for_target = None
    if target_user is not None and 0 <= target_user < matrix.shape[0]:
        user_ratings = matrix[target_user]
        top_genre_idx = int(np.argmax(user_ratings))
        next_probs = genre_transitions[top_genre_idx]
        recommendations_for_target = {
            "target_user": f"user_{chr(65+target_user)}",
            "from_genre_index": top_genre_idx,
            "scores": next_probs.tolist(),
        }
    return {
        "transition_matrix": genre_transitions.tolist(),
        "raw_counts": raw_counts.tolist(),
        "genre_names": ["Action", "Comedy", "Drama", "Sci-Fi", "Horror"],
        "recommendations_for_target": recommendations_for_target,
    }

@app.get("/")
async def root():
    return {"message": "RecSys Lab API is running!"}

@app.post("/calculate", response_model=RecSysResponse)
async def calculate_recommendations(data: UserItemMatrix):
    """Main endpoint that calculates all recommendation algorithms"""
    try:
        # Validate matrix dimensions
        if len(data.matrix) != 5 or any(len(row) != 5 for row in data.matrix):
            raise HTTPException(status_code=400, detail="Matrix must be 5x5")
        
        # Convert to numpy array
        matrix = preprocess_matrix(data.matrix)
        
        # Calculate all recommendation algorithms
        target_idx = data.target_user if data.target_user is not None else None
        collab_results = collaborative_filtering(matrix, target_user=target_idx)
        content_results = content_based_filtering(matrix, target_user=target_idx)
        mf_results = matrix_factorization(matrix, target_user=target_idx)
        hybrid_results = hybrid_recommendation(matrix, target_user=target_idx)
        session_results = session_based_recommendation(matrix, target_user=target_idx)
        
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
                [5, 4, 3, 2, 1],  # User A: Loves Action, likes Comedy, etc.
                [4, 5, 4, 3, 2],  # User B: Loves Comedy, likes Action
                [3, 4, 5, 4, 3],  # User C: Loves Drama
                [2, 3, 4, 5, 4],  # User D: Loves Sci-Fi
                [1, 2, 3, 4, 5]   # User E: Loves Horror
            ]
        },
        "niche_community": {
            "name": "The Niche Community",
            "description": "Small groups with very specific tastes, creating niche communities",
            "matrix": [
                [5, 1, 1, 1, 1],  # User A: Pure Action fan
                [1, 5, 1, 1, 1],  # User B: Pure Comedy fan
                [1, 1, 5, 1, 1],  # User C: Pure Drama fan
                [1, 1, 1, 5, 1],  # User D: Pure Sci-Fi fan
                [1, 1, 1, 1, 5]   # User E: Pure Horror fan
            ]
        },
        "default_seed": {
            "name": "Default Seed",
            "description": "Balanced dataset with interesting patterns for demonstration",
            "matrix": [
                [4, 3, 2, 5, 1],  # User A: Sci-Fi lover
                [3, 4, 5, 2, 1],  # User B: Drama lover
                [2, 5, 3, 1, 4],  # User C: Comedy + Horror
                [5, 2, 1, 4, 3],  # User D: Action + Sci-Fi
                [1, 3, 4, 2, 5]   # User E: Horror lover
            ]
        }
    }
    return scenarios

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
