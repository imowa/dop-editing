import { Routes, Route, Navigate } from 'react-router-dom';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminRegisters from './pages/admin/AdminRegisters';
import AdminTemplates from './pages/admin/AdminTemplates';
import AdminTemplateEditor from './pages/admin/AdminTemplateEditor';
import AdminTemplateVersions from './pages/admin/AdminTemplateVersions';
import AdminDriveSettings from './pages/admin/AdminDriveSettings';

// Customer Pages
import RegisterPage from './pages/RegisterPage';
import PhotoReviewPage from './pages/PhotoReviewPage';
import TemplateSelectPage from './pages/TemplateSelectPage';
import EditorPage from './pages/EditorPage';

function App() {
  return (
    <Routes>
      {/* Customer Routes */}
      <Route path="/" element={<RegisterPage />} />
      <Route path="/review" element={<PhotoReviewPage />} />
      <Route path="/templates" element={<TemplateSelectPage />} />
      <Route path="/editor" element={<EditorPage />} />

      {/* Admin Routes */}
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="/admin/registers" element={<AdminRegisters />} />
      <Route path="/admin/templates" element={<AdminTemplates />} />
      <Route path="/admin/templates/:id/versions" element={<AdminTemplateVersions />} />
      <Route path="/admin/templates/:id/versions/:versionId/slots" element={<AdminTemplateEditor />} />
      <Route path="/admin/drive" element={<AdminDriveSettings />} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
