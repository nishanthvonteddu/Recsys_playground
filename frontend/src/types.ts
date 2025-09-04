export type UserItemMatrixData = (number | null)[][];

export interface RecSysData {
  collaborative: {
    user_similarity_matrix: number[][];
    top_similar_users: {
      [key: string]: {
        similar_users: string[];
        similarities: number[];
      };
    };
  };
  content_based: {
    user_genre_matrix: number[][];
    genre_similarity_matrix: number[][];
  };
  matrix_factorization: {
    user_factors: number[][];
    genre_factors: number[][];
    reconstructed_matrix: number[][];
    n_factors: number;
  };
  hybrid: {
    collaborative_weight: number;
    content_weight: number;
    hybrid_scores: number[][];
    collaborative_component: any;
    content_component: any;
  };
  session_based: {
    transition_matrix: number[][];
    genre_names: string[];
  };
}

export interface Scenario {
  name: string;
  description: string;
  matrix: number[][];
}

export interface Scenarios {
  [key: string]: Scenario;
}
