import axios from 'axios';
import { RecSysData, UserItemMatrixData, Scenarios } from '../types';

const API_BASE_URL = 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const calculateRecommendations = async (matrix: UserItemMatrixData, targetUser?: number): Promise<RecSysData> => {
  try {
    const response = await api.post('/calculate', {
      matrix: matrix,
      target_user: typeof targetUser === 'number' ? targetUser : undefined,
    });
    return response.data;
  } catch (error) {
    console.error('Error calculating recommendations:', error);
    throw new Error('Failed to calculate recommendations');
  }
};

export const getScenarios = async (): Promise<Scenarios> => {
  try {
    const response = await api.get('/scenarios');
    return response.data;
  } catch (error) {
    console.error('Error fetching scenarios:', error);
    throw new Error('Failed to fetch scenarios');
  }
};
