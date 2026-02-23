import axios from 'axios';

export const list = async () => {
    const res = await axios.get('/api/templates');
    return res.data;
};

export const getOne = async (id) => {
    const res = await axios.get(`/api/templates/${id}`);
    return res.data;
};

export const create = async (formData) => {
    const res = await axios.post('/api/templates', formData);
    return res.data;
};

export const update = async (id, data) => {
    const res = await axios.put(`/api/templates/${id}`, data);
    return res.data;
};

export const updateBgColor = async (id, bg_color) => {
    const res = await axios.put(`/api/templates/${id}/bg-color`, { bg_color });
    return res.data;
};

export const remove = async (id) => {
    const res = await axios.delete(`/api/templates/${id}`);
    return res.data;
};

export const listVersions = async (id) => {
    const res = await axios.get(`/api/templates/${id}/versions`);
    return res.data;
};

export const addVersion = async (id, formData) => {
    const res = await axios.post(`/api/templates/${id}/versions`, formData);
    return res.data;
};

export const setCurrentVersion = async (templateId, versionId) => {
    const res = await axios.put(`/api/templates/${templateId}/versions/${versionId}/set-current`);
    return res.data;
};

export const archiveVersion = async (templateId, versionId) => {
    const res = await axios.put(`/api/templates/${templateId}/versions/${versionId}/archive`);
    return res.data;
};

export const getSlots = async (versionId) => {
    const res = await axios.get(`/api/templates/versions/${versionId}/slots`);
    return res.data;
};

export const saveSlots = async (versionId, slots) => {
    const res = await axios.post(`/api/templates/versions/${versionId}/slots`, { slots });
    return res.data;
};
