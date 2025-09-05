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
    recommendations_for_target?: {
      target_user: string;
      scores: number[];
      neighbors?: string[];
      neighbor_similarities?: number[];
    } | null;
  };
  content_based: {
    user_genre_matrix: number[][];
    genre_similarity_matrix: number[][];
    recommendations_for_target?: {
      target_user: string;
      scores: number[];
    } | null;
  };
  matrix_factorization: {
    user_factors: number[][];
    genre_factors: number[][];
    reconstructed_matrix: number[][];
    n_factors: number;
    recommendations_for_target?: {
      target_user: string;
      scores: number[];
    } | null;
  };
  hybrid: {
    collaborative_weight: number;
    content_weight: number;
    hybrid_scores: number[][];
    collaborative_component: any;
    content_component: any;
    recommendations_for_target?: {
      target_user: string;
      scores: number[];
    } | null;
  };
  session_based: {
    transition_matrix: number[][];
    genre_names: string[];
    raw_counts?: number[][];
    recommendations_for_target?: {
      target_user: string;
      from_genre_index: number;
      scores: number[];
    } | null;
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
