
import axios from 'axios';

const baseURL =
  import.meta.env.VITE_API_URL || 'https://agrigrade-chqk.onrender.com/api';

const api = axios.create({
  baseURL,
  withCredentials: true,
});

export const getErrorMessage = (
  error,
  fallback = 'Something went wrong. Please try again.'
) => {
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
};

export default api;
