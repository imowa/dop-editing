import api from './axios';

export const getDriveStatus = () => api.get('/drive/status');
export const startDriveOAuth = () => { window.location.href = '/api/drive/oauth/start'; };
export const disconnectDrive = () => api.post('/drive/disconnect');
export const setDriveFolder = (folderName) => api.post('/drive/folder', { folderName });
export const uploadRegisterToDrive = (registerId) => api.post(`/drive/upload/${registerId}`);
export const getRegisterUploadStatus = (registerId) => api.get(`/drive/upload-status/${registerId}`);
