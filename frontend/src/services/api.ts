import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface RegisterPayload {
  firstName: string;
  lastName: string;
  mobileNumber: string;
  countryCode: string;
  email: string;
  password: string;
}

export interface VerifyOtpPayload {
  mobileNumber: string;
  countryCode: string;
  otp: string;
  sessionId: string;
}

export const authAPI = {
  sendOTP: async (payload: RegisterPayload) => {
    const response = await api.post('/auth/send-otp', payload);
    return response.data;
  },
  
  verifyOTP: async (payload: VerifyOtpPayload) => {
    const response = await api.post('/auth/verify-otp', payload);
    return response.data;
  }
};

export interface AddressPayload {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
}

export interface SignatoryPayload {
  name: string;
  designation: string;
  email: string;
  mobile: string;
}

export interface ApplyAssociationPayload {
  name: string;
  legalStructure: string;
  establishmentYear: string;
  territoryScope: string;
  category: string;
  officialEmail: string;
  officialMobile: string;
  address: AddressPayload;
  signatory: SignatoryPayload;
}

export const associationAPI = {
  apply: async (payload: ApplyAssociationPayload, token: string) => {
    const response = await api.post('/associations/apply', payload, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    return response.data;
  },

  checkSlug: async (slug: string, token: string) => {
    const response = await api.get(`/associations/check-slug/${slug}`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    return response.data;
  }
};

export interface UpdateStatusPayload {
  status: string;
  notes?: string;
}

export const platformAPI = {
  getApplications: async (token: string, params?: { page?: number; limit?: number; status?: string; search?: string }) => {
    const response = await api.get('/platform/applications', {
      headers: {
        Authorization: `Bearer ${token}`
      },
      params
    });
    return response.data;
  },

  getApplicationById: async (id: string, token: string) => {
    const response = await api.get(`/platform/applications/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    return response.data;
  },

  updateStatus: async (id: string, payload: UpdateStatusPayload, token: string) => {
    const response = await api.post(`/platform/applications/${id}/status`, payload, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    return response.data;
  }
};


