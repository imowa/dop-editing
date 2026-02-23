import axios from 'axios';

export const login = async (username, password) => {
    const res = await axios.post('/api/auth/login', { username, password });
    return res.data;
};

export const logout = async () => {
    const res = await axios.post('/api/auth/logout');
    return res.data;
};

export const getMe = async () => {
    const res = await axios.get('/api/auth/me');
    return res.data;
};
