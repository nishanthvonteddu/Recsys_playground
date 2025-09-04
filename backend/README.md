# RecSys Lab Backend

FastAPI-based backend for the RecSys Lab interactive visualization platform.

## Features

- **Single API Endpoint**: `/calculate` - Processes 10x5 user-item matrix and returns all recommendation algorithm results
- **Predefined Scenarios**: `/scenarios` - Provides curated datasets for testing different algorithmic behaviors
- **CORS Enabled**: Configured for frontend communication

## Installation

```bash
cd backend
pip install -r requirements.txt
```

## Running the Server

```bash
uvicorn main:app --reload
```

The API will be available at `http://localhost:8000`

## API Documentation

Once the server is running, visit:
- Interactive API docs: `http://localhost:8000/docs`
- ReDoc documentation: `http://localhost:8000/redoc`

## Algorithms Implemented

1. **Collaborative Filtering**: User-user similarity matrix and top-N neighbors
2. **Content-Based Filtering**: Genre similarity and user profile analysis
3. **Matrix Factorization**: NMF-based latent factor decomposition
4. **Hybrid Recommendation**: Weighted combination of collaborative and content-based
5. **Session-Based**: Genre transition probability matrix

## Data Format

### Input Matrix
- 10 users × 5 genres (Action, Comedy, Drama, Sci-Fi, Horror)
- Values: 1-5 (affinity score) or null (unrated)

### Response Format
Comprehensive JSON containing all algorithm results for real-time visualization updates.
