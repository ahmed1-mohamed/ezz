import api from './axiosConfig';

let cachedLandingCountries = null;
let landingCountriesPromise = null;

export const landingApi = {
  fetchLandingPageData: async (lang) => {
    try {
      const response = await api.get('/api/v1/landing-page', {
        params: lang ? { lang } : undefined,
        headers: lang ? { 'Accept-Language': lang } : undefined,
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching landing page data:', error);
      throw error;
    }
  },

  fetchPackagesAndFaqs: async (lang) => {
    try {
      const response = await api.get('/api/v1/packages-faqs/public', {
        params: lang ? { lang } : undefined
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching packages and FAQs:', error);
      throw error;
    }
  },

  fetchContactInfo: async (lang) => {
    try {
      const response = await api.get(
        '/api/v1/contact-us/public',
        lang ? { headers: { 'Accept-Language': lang } } : undefined
      );
      return response.data;
    } catch (error) {
      console.error('Error fetching contact info:', error);
      throw error;
    }
  },

  sendMessage: async (messageData) => {
    try {
      const response = await api.post('/api/v1/messages/public', messageData);
      return response.data;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  },

  submitWebsiteTrialSession: async (sessionData) => {
    try {
      const response = await api.post('/api/v1/trial-sessions/website/public', sessionData);
      return response.data;
    } catch (error) {
      console.error('Error submitting website trial session:', error);
      throw error;
    }
  },

  fetchCountries: async (params) => {
    const hasNoCustomParams = !params || Object.keys(params).length === 0;
    if (cachedLandingCountries && hasNoCustomParams) {
      return cachedLandingCountries;
    }
    if (landingCountriesPromise) {
      return landingCountriesPromise;
    }
    landingCountriesPromise = (async () => {
      try {
        const response = await api.get('/api/v1/countries', { params });
        if (response?.data) {
          cachedLandingCountries = response.data;
        }
        return response.data;
      } catch (error) {
        console.error('Error fetching countries:', error);
        throw error;
      } finally {
        landingCountriesPromise = null;
      }
    })();
    return landingCountriesPromise;
  },

  fetchPublicFeaturedStudents: async (params) => {
    try {
      const response = await api.get('/api/v1/featured-students/public', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching public featured students:', error);
      throw error;
    }
  },

  fetchFeaturedStudentsPublic: async (params) => {
    try {
      const response = await api.get('/api/v1/featured-students/public', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching public featured students:', error);
      throw error;
    }
  },

  fetchPublicTimetable: async (params) => {
    try {
      const response = await api.get('/api/v1/timetable/public', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching public timetable:', error);
      throw error;
    }
  },

  fetchPublicCurrentWeekTimetable: async (lang) => {
    try {
      const response = await api.get('/api/v1/timetable/public/current-week', {
        headers: lang ? { 'Accept-Language': lang } : undefined,
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching public current week timetable:', error);
      throw error;
    }
  },

  fetchPrivateStatistics: async () => {
    try {
      const response = await api.get('/api/v1/statistics/private');
      return response.data;
    } catch (error) {
      console.error('Error fetching private statistics:', error);
      throw error;
    }
  },

  updatePrivateStatistics: async (statsData) => {
    try {
      const response = await api.patch('/api/v1/statistics/private', statsData);
      return response.data;
    } catch (error) {
      console.error('Error updating private statistics:', error);
      throw error;
    }
  },

  fetchEliteTeachers: async (params) => {
    try {
      const response = await api.get('/api/v1/elite-teachers/private', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching elite teachers:', error);
      throw error;
    }
  },

  fetchSystemTeachers: async () => {
    try {
      const response = await api.get('/api/v1/teachers/private/localized/all', {
        params: { limit: 1000 }
      });
      return response.data;
    } catch {
      try {
        const response2 = await api.get('/api/v1/teachers/localized/all', {
          params: { limit: 1000 }
        });
        return response2.data;
      } catch {
        try {
          const response3 = await api.get('/api/v1/teachers/public', {
            params: { limit: 1000 }
          });
          return response3.data;
        } catch (error) {
          console.error('Error fetching system teachers across endpoints:', error);
          throw error;
        }
      }
    }
  },

  fetchSystemStudents: async () => {
    try {
      const response = await api.get('/api/v1/students/localized/all', {
        params: { limit: 1000 }
      });
      return response.data;
    } catch {
      try {
        const response2 = await api.get('/api/v1/students/private/localized/all', {
          params: { limit: 1000 }
        });
        return response2.data;
      } catch (error) {
        console.error('Error fetching system students:', error);
        throw error;
      }
    }
  },

  fetchEliteTeacherById: async (id) => {
    try {
      const response = await api.get(`/api/v1/elite-teachers/private/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching elite teacher with id ${id}:`, error);
      throw error;
    }
  },

  addEliteTeacher: async (teacherData) => {
    try {
      const response = await api.post('/api/v1/elite-teachers/private', teacherData);
      return response.data;
    } catch (error) {
      console.error('Error adding elite teacher:', error);
      throw error;
    }
  },

  updateEliteTeacher: async (id, teacherData) => {
    try {
      const response = await api.patch(`/api/v1/elite-teachers/private/${id}`, teacherData);
      return response.data;
    } catch (error) {
      console.error(`Error updating elite teacher with id ${id}:`, error);
      throw error;
    }
  },

  deleteEliteTeacher: async (id) => {
    try {
      const response = await api.delete(`/api/v1/elite-teachers/private/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Error deleting elite teacher with id ${id}:`, error);
      throw error;
    }
  },

  fetchFeaturedStudents: async (params) => {
    try {
      const response = await api.get('/api/v1/featured-students/private', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching featured students:', error);
      throw error;
    }
  },

  fetchFeaturedStudentById: async (id) => {
    try {
      const response = await api.get(`/api/v1/featured-students/private/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching featured student with id ${id}:`, error);
      throw error;
    }
  },

  addFeaturedStudent: async (studentData) => {
    try {
      const payload = { ...studentData };
      delete payload.active;
      delete payload.isActive;
      const response = await api.post('/api/v1/featured-students/private', payload);
      return response.data;
    } catch (error) {
      console.error('Error adding featured student:', error);
      throw error;
    }
  },

  updateFeaturedStudent: async (id, studentData) => {
    try {
      const payload = { ...studentData };
      delete payload.active;
      delete payload.isActive;
      const response = await api.patch(`/api/v1/featured-students/private/${id}`, payload);
      return response.data;
    } catch (error) {
      console.error(`Error updating featured student with id ${id}:`, error);
      throw error;
    }
  },

  deleteFeaturedStudent: async (id) => {
    try {
      const response = await api.delete(`/api/v1/featured-students/private/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Error deleting featured student with id ${id}:`, error);
      throw error;
    }
  },

  fetchContactUs: async () => {
    try {
      const response = await api.get('/api/v1/contact-us/private');
      return response.data;
    } catch (error) {
      console.error('Error fetching contact-us info:', error);
      throw error;
    }
  },

  updateContactUs: async (contactData) => {
    try {
      const response = await api.patch('/api/v1/contact-us/private', contactData);
      return response.data;
    } catch (error) {
      console.error('Error updating contact-us info:', error);
      throw error;
    }
  },

  fetchPrivateTestimonials: async (params) => {
    try {
      const response = await api.get('/api/v1/testimonials/private', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching private testimonials:', error);
      throw error;
    }
  },

  addPrivateTestimonial: async (testimonialData) => {
    try {
      const isFormData = testimonialData instanceof FormData;
      const headers = isFormData ? { 'Content-Type': 'multipart/form-data' } : {};
      const response = await api.post('/api/v1/testimonials/private', testimonialData, { headers });
      return response.data;
    } catch (error) {
      console.error('Error adding private testimonial:', error);
      throw error;
    }
  },

  updatePrivateTestimonial: async (id, testimonialData) => {
    try {
      const isFormData = testimonialData instanceof FormData;
      const headers = isFormData ? { 'Content-Type': 'multipart/form-data' } : {};
      const response = await api.patch(`/api/v1/testimonials/private/${id}`, testimonialData, { headers });
      return response.data;
    } catch (error) {
      console.error(`Error updating private testimonial with id ${id}:`, error);
      throw error;
    }
  },

  deletePrivateTestimonial: async (id) => {
    try {
      const response = await api.delete(`/api/v1/testimonials/private/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Error deleting private testimonial with id ${id}:`, error);
      throw error;
    }
  },

  fetchExchangeRate: async () => {
    try {
      const response = await api.get('/api/v1/currencies/public/exchange-rate');
      return response.data;
    } catch (error) {
      console.error('Error fetching exchange rate:', error);
      throw error;
    }
  }
};
