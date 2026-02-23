import axios from 'axios';

export const validate = async (registerNumber) => {
    const res = await axios.post('/api/registers/validate', {
        register_number: registerNumber,
    });
    return res.data;
};

export const list = async () => {
    const res = await axios.get('/api/registers');
    return res.data;
};

export const create = async (data) => {
    const res = await axios.post('/api/registers', data);
    return res.data;
};

export const update = async (id, data) => {
    const res = await axios.put(`/api/registers/${id}`, data);
    return res.data;
};

export const remove = async (id) => {
    const res = await axios.delete(`/api/registers/${id}`);
    return res.data;
};
