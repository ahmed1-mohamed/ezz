import api from './axiosConfig';

export const adminStudentEvaluationsApi = {
  fetchPendingEvaluations: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, v]) => v !== undefined && v !== null && v !== '' && v !== 'all',
      ),
    );
    const response = await api.get('/api/v1/admin/student-evaluations/pending', {
      params: cleanParams,
    });
    return response.data;
  },

  fetchEvaluationsHistory: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, v]) => v !== undefined && v !== null && v !== '' && v !== 'all',
      ),
    );
    const response = await api.get('/api/v1/admin/student-evaluations', {
      params: cleanParams,
    });
    return response.data;
  },

  createEvaluation: async (sessionId, payload) => {
    const response = await api.post(
      `/api/v1/admin/student-evaluations/sessions/${sessionId}`,
      payload,
    );
    return response.data;
  },
};

export default adminStudentEvaluationsApi;
