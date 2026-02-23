import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list, create, update } from '../../api/registers';
import { upload, list as listPhotos } from '../../api/photos';
import { uploadRegisterToDrive, getRegisterUploadStatus, getDriveStatus } from '../../api/drive';
import useAdminAuth from '../../hooks/useAdminAuth';
import Spinner from '../../components/common/Spinner';
import { Plus, ChevronDown, ChevronUp, Upload, X, Users, Check } from 'lucide-react';

const AdminRegisters = () => {
    const { isLoading: authLoading } = useAdminAuth();
    const navigate = useNavigate();

    const [registers, setRegisters] = useState([]);
    const [loading, setLoading] = useState(true);
    const [expandedId, setExpandedId] = useState(null);
    const [photos, setPhotos] = useState({});
    const [selectedFiles, setSelectedFiles] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState({
        register_number: '',
        customer_name: '',
        session_date: new Date().toISOString().split('T')[0],
    });
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [driveStatus, setDriveStatus] = useState(null);
    const [uploadingDrive, setUploadingDrive] = useState({});
    const [driveResults, setDriveResults] = useState({});

    useEffect(() => {
        if (!authLoading) {
            fetchRegisters();
            getDriveStatus().then(r => setDriveStatus(r.data)).catch(console.error);
        }
    }, [authLoading]);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (params.get('drive') === 'connected') {
            setSuccess('Google Drive connected successfully');
            window.history.replaceState({}, '', '/admin/registers');
            setTimeout(() => setSuccess(''), 4000);
        }
        if (params.get('drive') === 'error') {
            setError('Google Drive connection failed');
            window.history.replaceState({}, '', '/admin/registers');
            setTimeout(() => setError(''), 4000);
        }
    }, []);

    const fetchRegisters = async () => {
        try {
            const data = await list();
            setRegisters(data);
        } catch {
            setError('Failed to load registers.');
        } finally {
            setLoading(false);
        }
    };

    const handleExpand = async (reg) => {
        const newId = expandedId === reg.id ? null : reg.id;
        setExpandedId(newId);
        if (newId) {
            try {
                const data = await listPhotos(reg.id);
                setPhotos((prev) => ({ ...prev, [newId]: data }));
            } catch {
                setPhotos((prev) => ({ ...prev, [newId]: [] }));
            }
        }
    };

    const handleCreate = async () => {
        setError('');
        if (!formData.register_number || !formData.customer_name) {
            setError('Register number and customer name are required.');
            return;
        }
        try {
            await create(formData);
            setSuccess('Register created successfully.');
            setShowForm(false);
            setFormData({ register_number: '', customer_name: '', session_date: new Date().toISOString().split('T')[0] });
            fetchRegisters();
            setTimeout(() => setSuccess(''), 3000);
        } catch {
            setError('Failed to create register. Number may already exist.');
        }
    };

    const handleToggleActive = async (reg) => {
        try {
            await update(reg.id, { is_active: reg.is_active ? 0 : 1 });
            fetchRegisters();
        } catch {
            setError('Failed to update register.');
        }
    };

    const handleUpload = async (registerId) => {
        if (!selectedFiles || selectedFiles.length === 0) {
            setError('Please select files first.');
            return;
        }
        setUploading(true);
        setError('');
        try {
            const formData = new FormData();
            for (let i = 0; i < selectedFiles.length; i++) {
                formData.append('photos', selectedFiles[i]);
            }
            await upload(registerId, formData);
            const data = await listPhotos(registerId);
            setPhotos((prev) => ({ ...prev, [registerId]: data }));
            setSelectedFiles(null);
            setSuccess('Photos uploaded successfully.');
            setTimeout(() => setSuccess(''), 3000);
        } catch {
            setError('Failed to upload photos.');
        } finally {
            setUploading(false);
        }
    };

    const handleDriveUpload = async (registerId) => {
        setUploadingDrive(prev => ({ ...prev, [registerId]: true }));
        try {
            const res = await uploadRegisterToDrive(registerId);
            setDriveResults(prev => ({ ...prev, [registerId]: res.data }));
            setSuccess(`Uploaded ${res.data.photo_count} photos to Drive successfully.`);
            setTimeout(() => setSuccess(''), 4000);
        } catch (e) {
            const errMsg = e.response?.data?.error || 'Upload failed';
            setDriveResults(prev => ({
                ...prev,
                [registerId]: { error: errMsg }
            }));
            setError(errMsg);
            setTimeout(() => setError(''), 4000);
        } finally {
            setUploadingDrive(prev => ({ ...prev, [registerId]: false }));
        }
    };

    if (authLoading) {
        return (
            <div className="min-h-screen bg-[#09090f] flex items-center justify-center">
                <Spinner size="lg" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#09090f] page-enter">

            {/* Top bar */}
            <div className="h-14 glass-strong border-b border-white/[0.06] flex items-center justify-between px-6 shrink-0 sticky top-0 z-20">
                <div className="flex items-center gap-3">
                    <button onClick={() => navigate('/admin')} className="text-gray-500 hover:text-white text-sm transition-colors hover:-translate-x-0.5 transform duration-150">
                        ← Back
                    </button>
                    <span className="text-gray-600">/</span>
                    <span className="text-white font-semibold text-sm">Registers</span>
                </div>
                <button
                    onClick={() => { setShowForm(!showForm); setError(''); }}
                    className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-sm font-semibold px-4 py-2 rounded-xl shadow-glow-sm hover:shadow-glow transition-all duration-200 flex items-center gap-1.5 active:scale-95"
                >
                    {showForm ? <><X size={14} /> Cancel</> : <><Plus size={14} /> New Register</>}
                </button>
            </div>

            <div className="p-6 max-w-5xl mx-auto">

                {/* Feedback messages */}
                {error && (
                    <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-xl mb-4 flex items-center gap-2">
                        <X size={16} /> {error}
                    </div>
                )}
                {success && (
                    <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm px-4 py-3 rounded-xl mb-4 flex items-center gap-2">
                        <Check size={16} /> {success}
                    </div>
                )}

                {/* New register form */}
                {showForm && (
                    <div className="glass border border-white/[0.06] rounded-2xl p-5 mb-6 shadow-card overflow-hidden">
                        <h3 className="text-white font-semibold mb-4 text-sm">Create New Register</h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-medium text-gray-400 tracking-wide uppercase">Register Number *</label>
                                <input
                                    type="text"
                                    placeholder="e.g. REG-001"
                                    value={formData.register_number}
                                    onChange={(e) => setFormData({ ...formData, register_number: e.target.value.toUpperCase() })}
                                    className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-2.5 text-sm outline-none focus:border-violet-500/60 focus:bg-violet-500/5 focus:ring-2 focus:ring-violet-500/20 transition-all duration-200"
                                />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-medium text-gray-400 tracking-wide uppercase">Customer Name *</label>
                                <input
                                    type="text"
                                    placeholder="Customer full name"
                                    value={formData.customer_name}
                                    onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                                    className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-2.5 text-sm outline-none focus:border-violet-500/60 focus:bg-violet-500/5 focus:ring-2 focus:ring-violet-500/20 transition-all duration-200"
                                />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-medium text-gray-400 tracking-wide uppercase">Session Date</label>
                                <input
                                    type="date"
                                    value={formData.session_date}
                                    onChange={(e) => setFormData({ ...formData, session_date: e.target.value })}
                                    className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-2.5 text-sm outline-none focus:border-violet-500/60 focus:bg-violet-500/5 focus:ring-2 focus:ring-violet-500/20 transition-all duration-200"
                                />
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={handleCreate}
                                className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-sm font-semibold px-5 py-2.5 rounded-xl shadow-glow-sm hover:shadow-glow transition-all duration-200 active:scale-95"
                            >
                                Create Register
                            </button>
                            <button
                                onClick={() => { setShowForm(false); setError(''); }}
                                className="glass-strong border border-white/10 hover:border-white/20 hover:bg-white/5 text-gray-300 text-sm px-5 py-2.5 rounded-xl transition-all duration-200"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                )}

                {/* Registers table */}
                {loading ? (
                    <div className="flex items-center justify-center h-48">
                        <Spinner size="lg" />
                    </div>
                ) : registers.length === 0 ? (
                    <div className="text-center text-gray-500 py-20 glass rounded-2xl border border-white/[0.06]">
                        <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-3">
                            <Users size={20} className="text-gray-400" />
                        </div>
                        <p className="text-white">No registers yet</p>
                        <p className="text-sm mt-1 text-gray-500">Click "+ New Register" to create one.</p>
                    </div>
                ) : (
                    <div className="glass rounded-2xl border border-white/[0.06] overflow-hidden shadow-card">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="bg-white/[0.02] border-b border-white/[0.06]">
                                    <th className="text-left text-gray-500 text-xs font-medium px-5 py-3 uppercase tracking-wider">Register #</th>
                                    <th className="text-left text-gray-500 text-xs font-medium px-5 py-3 uppercase tracking-wider">Customer</th>
                                    <th className="text-left text-gray-500 text-xs font-medium px-5 py-3 uppercase tracking-wider hidden sm:table-cell">Date</th>
                                    <th className="text-left text-gray-500 text-xs font-medium px-5 py-3 uppercase tracking-wider">Status</th>
                                    <th className="text-left text-gray-500 text-xs font-medium px-5 py-3 uppercase tracking-wider"></th>
                                </tr>
                            </thead>
                            <tbody>
                                {registers.map((reg) => (
                                    <React.Fragment key={reg.id}>
                                        {/* Main row */}
                                        <tr
                                            onClick={() => handleExpand(reg)}
                                            className="border-b border-white/[0.04] hover:bg-white/[0.03] cursor-pointer transition-colors"
                                        >
                                            <td className="px-5 py-4 text-violet-400 font-mono font-semibold">
                                                {reg.register_number}
                                            </td>
                                            <td className="px-5 py-4 text-white font-medium">{reg.customer_name}</td>
                                            <td className="px-5 py-4 text-gray-400 hidden sm:table-cell">{reg.session_date || '—'}</td>
                                            <td className="px-5 py-4">
                                                <span
                                                    onClick={(e) => { e.stopPropagation(); handleToggleActive(reg); }}
                                                    className={`inline-flex items-center px-2.5 py-1 text-[10px] font-bold uppercase rounded-full cursor-pointer transition-all duration-200 border ${reg.is_active
                                                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/25'
                                                        : 'bg-gray-500/10 text-gray-500 border-gray-500/20 hover:bg-gray-500/20'
                                                        }`}
                                                    title={reg.is_active ? 'Click to deactivate' : 'Click to activate'}
                                                >
                                                    {reg.is_active ? 'Active' : 'Inactive'}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4 text-right">
                                                <button className="text-gray-500 hover:text-violet-400 transition-colors">
                                                    {expandedId === reg.id ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                                                </button>
                                            </td>
                                        </tr>

                                        {/* Expanded detail row */}
                                        {expandedId === reg.id && (
                                            <tr key={`detail-${reg.id}`}>
                                                <td colSpan={5} className="bg-black/30 px-6 py-6 border-b border-white/[0.06] shadow-inner">
                                                    <div className="flex flex-col gap-6">

                                                        {/* Upload section */}
                                                        <div>
                                                            <div className="flex items-center gap-2 mb-3">
                                                                <Upload size={14} className="text-violet-400" />
                                                                <p className="text-gray-400 text-xs uppercase tracking-wider font-semibold">
                                                                    Upload Photos
                                                                </p>
                                                            </div>
                                                            <div className="flex items-center gap-3 flex-wrap">
                                                                <label className="flex-1 max-w-sm glass border border-white/10 hover:border-violet-500/40 rounded-xl px-4 py-2 cursor-pointer transition-colors flex items-center gap-2">
                                                                    <span className="text-sm text-gray-400 truncate">
                                                                        {selectedFiles ? `${selectedFiles.length} file(s) selected` : 'Select JPG/PNG files...'}
                                                                    </span>
                                                                    <input
                                                                        type="file"
                                                                        multiple
                                                                        name="photos"
                                                                        accept="image/*"
                                                                        onChange={(e) => setSelectedFiles(e.target.files)}
                                                                        className="hidden"
                                                                    />
                                                                </label>
                                                                <button
                                                                    onClick={() => handleUpload(reg.id)}
                                                                    disabled={uploading || !selectedFiles}
                                                                    className="bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold px-5 py-2 rounded-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2 active:scale-95"
                                                                >
                                                                    {uploading ? <Spinner size="sm" /> : <Upload size={14} />}
                                                                    {uploading ? 'Uploading...' : 'Upload Now'}
                                                                </button>
                                                            </div>
                                                        </div>

                                                        {/* Photo thumbnails */}
                                                        <div>
                                                            <div className="flex items-center justify-between mb-3 border-t border-white/[0.06] pt-5">
                                                                <p className="text-gray-400 text-xs uppercase tracking-wider font-semibold">
                                                                    Uploaded Photos ({photos[reg.id]?.length || 0})
                                                                </p>
                                                            </div>
                                                            {photos[reg.id]?.length > 0 ? (
                                                                <div className="flex flex-wrap gap-3">
                                                                    {photos[reg.id].map((photo) => {
                                                                        const url = photo.thumb_url || (photo.filename ? `/uploads/photos/${photo.filename}` : photo);
                                                                        return (
                                                                            <div key={photo.id || url} className="relative group rounded-xl overflow-hidden border border-white/10 hover:border-violet-500/40 transition-colors shadow-sm">
                                                                                <img
                                                                                    src={url}
                                                                                    loading="lazy"
                                                                                    alt=""
                                                                                    className="w-24 h-24 object-cover"
                                                                                />
                                                                                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                                                                    {/* Could add delete button here in future */}
                                                                                </div>
                                                                            </div>
                                                                        );
                                                                    })}
                                                                </div>
                                                            ) : (
                                                                <div className="bg-white/[0.02] border border-white/[0.04] rounded-xl p-4 text-center">
                                                                    <p className="text-gray-500 text-sm">No photos uploaded to this register yet.</p>
                                                                </div>
                                                            )}

                                                            {/* Google Drive Upload */}
                                                            {driveStatus?.connected && photos[reg.id]?.length > 0 && (
                                                                <div className="mt-4 pt-4 border-t border-white/[0.06] flex flex-wrap items-center gap-4">
                                                                    <button
                                                                        onClick={() => handleDriveUpload(reg.id)}
                                                                        disabled={uploadingDrive[reg.id]}
                                                                        className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-sm transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shadow-glow-sm"
                                                                    >
                                                                        {uploadingDrive[reg.id] ? 'Uploading to Drive...' : 'Upload to Google Drive'}
                                                                    </button>
                                                                    {driveResults[reg.id]?.folder_url && (
                                                                        <a href={driveResults[reg.id].folder_url}
                                                                            target="_blank" rel="noopener noreferrer"
                                                                            className="text-sm text-blue-400 hover:text-blue-300 underline font-medium">
                                                                            Open in Drive ({driveResults[reg.id].photo_count} photos)
                                                                        </a>
                                                                    )}
                                                                    {driveResults[reg.id]?.error && (
                                                                        <p className="text-sm text-red-400">{driveResults[reg.id].error}</p>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>

                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </React.Fragment>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminRegisters;
