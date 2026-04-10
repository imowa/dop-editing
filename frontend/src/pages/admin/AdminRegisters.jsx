import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list, create, update } from '../../api/registers';
import { upload, list as listPhotos } from '../../api/photos';
import { uploadRegisterToDrive, getRegisterUploadStatus, getDriveStatus } from '../../api/drive';
import useAdminAuth from '../../hooks/useAdminAuth';
import Spinner from '../../components/common/Spinner';
import { Plus, ChevronDown, ChevronUp, Upload, X, Users, Check, ExternalLink, Image as ImageIcon } from 'lucide-react';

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
            <div className="h-screen bg-surface-base flex items-center justify-center page-enter">
                <Spinner size="lg" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-surface-base flex flex-col relative overflow-hidden page-enter">
            {/* Ambient Background */}
            <div className="absolute top-0 right-0 w-[40%] h-[40%] bg-accent/5 blur-[120px] rounded-full pointer-events-none" />
            
            {/* Top Bar Dock */}
            <div className="w-full flex justify-center pt-6 px-4 md:px-8 shrink-0 relative z-40">
                <div className="glass-strong rounded-full px-6 py-3 flex items-center justify-between w-full max-w-7xl shadow-card backdrop-blur-3xl border border-white/10">
                    <div className="flex items-center gap-3">
                        <button 
                            onClick={() => navigate('/admin')} 
                            className="text-text-muted hover:text-white text-sm font-medium transition-colors hover:-translate-x-1 duration-200"
                        >
                            &larr; Dashboard
                        </button>
                        <span className="text-white/20">/</span>
                        <span className="text-white font-bold text-sm tracking-wide uppercase">Registers</span>
                    </div>
                    <button
                        onClick={() => { setShowForm(!showForm); setError(''); }}
                        className="bg-accent hover:bg-accent-glow text-white text-sm font-bold px-5 py-2 rounded-full shadow-glow-sm hover:shadow-glow transition-all duration-300 ease-spring flex items-center gap-2 active:scale-95"
                    >
                        {showForm ? <><X size={16} /> Cancel</> : <><Plus size={16} /> New Session</>}
                    </button>
                </div>
            </div>

            <div className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-8 py-8 relative z-10 flex flex-col gap-6">

                {/* Feedback Tags */}
                {error && (
                    <div className="animate-fade-in-up bg-red-500/10 border border-red-500/30 text-red-400 text-sm font-medium px-4 py-3 rounded-2xl flex items-center gap-3 shadow-[0_0_15px_rgba(239,68,68,0.1)]">
                        <X size={16} className="shrink-0" /> {error}
                    </div>
                )}
                {success && (
                    <div className="animate-fade-in-up bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm font-medium px-4 py-3 rounded-2xl flex items-center gap-3 shadow-[0_0_15px_rgba(52,211,153,0.1)]">
                        <Check size={16} className="shrink-0" /> {success}
                    </div>
                )}

                {/* Form Module */}
                <div className={`overflow-hidden transition-all duration-500 ease-spring ${showForm ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'}`}>
                    <div className="glass-ultra rounded-[2rem] p-8 border border-white/10 shadow-card">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center border border-accent/30">
                                <Plus size={16} className="text-accent" />
                            </div>
                            <h3 className="text-xl font-bold text-white tracking-tight">Create New Session</h3>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                            <div className="flex flex-col gap-2">
                                <label className="text-xs font-bold text-text-muted tracking-widest uppercase ml-1">Register Key</label>
                                <input
                                    type="text"
                                    placeholder="e.g. REG-001"
                                    value={formData.register_number}
                                    onChange={(e) => setFormData({ ...formData, register_number: e.target.value.toUpperCase() })}
                                    className="w-full bg-surface-elevated/50 border border-white/10 text-white rounded-2xl px-5 py-3 outline-none focus:border-accent/50 focus:bg-accent/5 focus:ring-4 focus:ring-accent/10 transition-all duration-300 font-mono tracking-wider"
                                />
                            </div>
                            <div className="flex flex-col gap-2">
                                <label className="text-xs font-bold text-text-muted tracking-widest uppercase ml-1">Customer Name</label>
                                <input
                                    type="text"
                                    placeholder="Full name"
                                    value={formData.customer_name}
                                    onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                                    className="w-full bg-surface-elevated/50 border border-white/10 text-white rounded-2xl px-5 py-3 outline-none focus:border-accent/50 focus:bg-accent/5 focus:ring-4 focus:ring-accent/10 transition-all duration-300"
                                />
                            </div>
                            <div className="flex flex-col gap-2">
                                <label className="text-xs font-bold text-text-muted tracking-widest uppercase ml-1">Session Date</label>
                                <input
                                    type="date"
                                    value={formData.session_date}
                                    onChange={(e) => setFormData({ ...formData, session_date: e.target.value })}
                                    className="w-full bg-surface-elevated/50 border border-white/10 text-white rounded-2xl px-5 py-3 outline-none focus:border-accent/50 focus:bg-accent/5 focus:ring-4 focus:ring-accent/10 transition-all duration-300"
                                    style={{ colorScheme: 'dark' }}
                                />
                            </div>
                        </div>
                        <div className="flex justify-end pr-2">
                            <button
                                onClick={handleCreate}
                                className="bg-accent hover:bg-accent-glow text-white text-sm font-bold px-8 py-3 rounded-full shadow-glow-sm hover:shadow-glow transition-all duration-300 ease-spring active:scale-95"
                            >
                                Initialize Session
                            </button>
                        </div>
                    </div>
                </div>

                {/* Main Table Area */}
                {loading ? (
                    <div className="flex items-center justify-center p-20 glass-ultra rounded-[2rem]">
                        <Spinner size="lg" />
                    </div>
                ) : registers.length === 0 ? (
                    <div className="glass-ultra rounded-[2rem] p-16 border border-white/10 text-center animate-fade-in-up">
                        <div className="w-20 h-20 bg-surface-elevated rounded-3xl flex items-center justify-center mx-auto mb-6 border border-white/5 shadow-inner">
                            <Users size={32} className="text-text-muted opacity-50" />
                        </div>
                        <h2 className="text-2xl font-bold text-white mb-2">No Active Registers</h2>
                        <p className="text-text-muted max-w-sm mx-auto">Click "New Session" in the top bar to generate a register key for a customer.</p>
                    </div>
                ) : (
                    <div className="glass-ultra rounded-[2rem] border border-white/10 overflow-hidden shadow-card animate-fade-in-up">
                        <div className="overflow-x-auto min-h-[400px]">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b border-white/10 bg-surface-elevated/30">
                                        <th className="text-left text-text-muted text-xs font-bold px-6 py-5 uppercase tracking-widest">Register Key</th>
                                        <th className="text-left text-text-muted text-xs font-bold px-6 py-5 uppercase tracking-widest">Customer Details</th>
                                        <th className="text-left text-text-muted text-xs font-bold px-6 py-5 uppercase tracking-widest hidden sm:table-cell">Date</th>
                                        <th className="text-left text-text-muted text-xs font-bold px-6 py-5 uppercase tracking-widest">Status</th>
                                        <th className="px-6 py-5"></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {registers.map((reg) => (
                                        <React.Fragment key={reg.id}>
                                            <tr
                                                onClick={() => handleExpand(reg)}
                                                className="border-b border-white/[0.04] hover:bg-white/[0.02] cursor-pointer transition-colors group"
                                            >
                                                <td className="px-6 py-5">
                                                    <div className="inline-flex items-center px-3 py-1.5 rounded-lg bg-surface-elevated border border-white/5 font-mono text-accent font-bold tracking-wide">
                                                        {reg.register_number}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-5 text-white font-medium text-base">
                                                    {reg.customer_name}
                                                </td>
                                                <td className="px-6 py-5 text-text-muted font-medium hidden sm:table-cell">
                                                    {reg.session_date || '—'}
                                                </td>
                                                <td className="px-6 py-5">
                                                    <span
                                                        onClick={(e) => { e.stopPropagation(); handleToggleActive(reg); }}
                                                        className={`inline-flex items-center px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-full cursor-pointer transition-all duration-300 border ${reg.is_active
                                                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20 hover:border-emerald-500/30'
                                                            : 'bg-white/5 text-text-muted border-white/10 hover:bg-white/10 hover:text-white'
                                                            }`}
                                                    >
                                                        {reg.is_active ? 'Active' : 'Archived'}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-5 text-right">
                                                    <div className="w-8 h-8 rounded-full flex items-center justify-center bg-transparent group-hover:bg-white/5 transition-colors ml-auto">
                                                        {expandedId === reg.id ? <ChevronUp size={18} className="text-white" /> : <ChevronDown size={18} className="text-text-muted group-hover:text-white transition-colors" />}
                                                    </div>
                                                </td>
                                            </tr>

                                            {/* Expanded Workspace */}
                                            {expandedId === reg.id && (
                                                <tr key={`detail-${reg.id}`}>
                                                    <td colSpan={5} className="bg-surface-elevated/40 px-6 py-8 border-b border-white/[0.06] shadow-inner relative overflow-hidden">
                                                        <div className="absolute top-0 left-0 w-1 h-full bg-accent" />
                                                        
                                                        <div className="flex flex-col gap-8 max-w-5xl">
                                                            
                                                            {/* Upload Control */}
                                                            <div className="glass border border-white/10 rounded-2xl p-6 flex flex-col sm:flex-row items-center gap-6 justify-between flex-wrap">
                                                                <div className="flex items-center gap-4">
                                                                    <div className="w-12 h-12 rounded-2xl bg-accent/10 flex items-center justify-center border border-accent/20">
                                                                        <ImageIcon size={20} className="text-accent" />
                                                                    </div>
                                                                    <div>
                                                                        <h4 className="text-white font-bold tracking-wide">Photo Assets</h4>
                                                                        <p className="text-sm text-text-muted mt-0.5">Upload high-res images for this session.</p>
                                                                    </div>
                                                                </div>
                                                                
                                                                <div className="flex items-center gap-3 w-full sm:w-auto">
                                                                    <label className="flex-1 sm:flex-initial bg-surface-elevated hover:bg-white/10 border border-white/10 hover:border-accent/40 rounded-xl px-5 py-2.5 cursor-pointer transition-all flex items-center justify-center gap-2">
                                                                        <span className="text-sm font-medium text-white/80">
                                                                            {selectedFiles ? `${selectedFiles.length} files selected` : 'Select JPG/PNG'}
                                                                        </span>
                                                                        <input type="file" multiple accept="image/*" onChange={(e) => setSelectedFiles(e.target.files)} className="hidden" />
                                                                    </label>
                                                                    
                                                                    <button
                                                                        onClick={() => handleUpload(reg.id)}
                                                                        disabled={uploading || !selectedFiles}
                                                                        className="bg-accent hover:bg-accent-glow text-white text-sm font-bold px-6 py-2.5 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 active:scale-95 shadow-glow-sm"
                                                                    >
                                                                        {uploading ? <Spinner size="sm" /> : <Upload size={16} />}
                                                                        {uploading ? 'Processing...' : 'Upload'}
                                                                    </button>
                                                                </div>
                                                            </div>

                                                            {/* Thumbnail Grid & Cloud Integration */}
                                                            <div>
                                                                <div className="flex items-center justify-between mb-4">
                                                                    <h4 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                                                                        <div className="w-1.5 h-1.5 rounded-full bg-accent" />
                                                                        Asset Library <span className="text-text-muted">({photos[reg.id]?.length || 0})</span>
                                                                    </h4>
                                                                </div>
                                                                
                                                                {photos[reg.id]?.length > 0 ? (
                                                                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4">
                                                                        {photos[reg.id].map((photo) => {
                                                                            const url = photo.thumb_url || (photo.filename ? `/uploads/photos/${photo.filename}` : photo);
                                                                            return (
                                                                                <div key={photo.id || url} className="aspect-square relative group rounded-2xl overflow-hidden border border-white/10 hover:border-accent/50 transition-all hover:shadow-glow-sm">
                                                                                    <img src={url} loading="lazy" alt="" className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-500 ease-out" />
                                                                                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                                                                                </div>
                                                                            );
                                                                        })}
                                                                    </div>
                                                                ) : (
                                                                    <div className="p-8 border border-white/5 border-dashed rounded-2xl text-center text-text-muted text-sm font-medium">
                                                                        No assets ingested.
                                                                    </div>
                                                                )}

                                                                {/* Cloud Sync Tool */}
                                                                {driveStatus?.connected && photos[reg.id]?.length > 0 && (
                                                                    <div className="mt-8 pt-6 border-t border-white/5 flex flex-wrap items-center gap-4">
                                                                        <button
                                                                            onClick={() => handleDriveUpload(reg.id)}
                                                                            disabled={uploadingDrive[reg.id]}
                                                                            className="px-6 py-2.5 bg-blue-600/20 hover:bg-blue-600/40 border border-blue-500/30 text-blue-400 hover:text-blue-300 font-bold rounded-xl text-sm transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                                                                        >
                                                                            <Cloud size={16} /> 
                                                                            {uploadingDrive[reg.id] ? 'Syncing...' : 'Sync to Google Drive'}
                                                                        </button>
                                                                        
                                                                        {driveResults[reg.id]?.folder_url && (
                                                                            <a href={driveResults[reg.id].folder_url}
                                                                                target="_blank" rel="noopener noreferrer"
                                                                                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-sm text-text-muted hover:text-white font-medium transition-colors border border-white/10">
                                                                                Google Drive Link <ExternalLink size={14} />
                                                                            </a>
                                                                        )}
                                                                        
                                                                        {driveResults[reg.id]?.error && (
                                                                            <span className="text-sm font-medium text-red-400 bg-red-400/10 px-3 py-1 rounded-lg border border-red-400/20">
                                                                                {driveResults[reg.id].error}
                                                                            </span>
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
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminRegisters;
