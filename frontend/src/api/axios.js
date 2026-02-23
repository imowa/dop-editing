import axios from 'axios';

const api = axios.create({
    baseURL: '/api', // Vite proxy will handle forwarding to backend
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    },
});

export default api;
