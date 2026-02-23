import axios from 'axios';

export const upload = async (registerId, formData) => {
    const res = await axios.post(`/api/photos/upload/${registerId}`, formData);
    return res.data;
};

export const list = async (registerId) => {
    const res = await axios.get(`/api/photos/${registerId}`);
    return res.data;
};

export const remove = async (photoId) => {
    const res = await axios.delete(`/api/photos/${photoId}`);
    return res.data;
};
