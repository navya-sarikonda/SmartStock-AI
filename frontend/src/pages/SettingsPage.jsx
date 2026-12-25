import { useEffect, useState } from 'react';
import { authService } from '../services/authService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Card from '../components/common/Card';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';

const SettingsPage = () => {
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();
  const [name, setName] = useState(user?.name || '');
  const [companyName, setCompanyName] = useState(user?.companyName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [saving, setSaving] = useState(false);
  const [health, setHealth] = useState(null);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setCompanyName(user.companyName || '');
      setPhone(user.phone || '');
      setDepartment(user.department || '');
    }
  }, [user]);

  useEffect(() => {
    authService
      .getHealth()
      .then((res) => setHealth(res.data))
      .catch(() => setHealth(null));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ name, companyName, phone, department });
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-col gap-4">
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h2>Settings &amp; System Health</h2>
          <p>Manage your operator profile and inspect backend service connectivity.</p>
        </div>
      </div>

      <div className="grid-2">
        <Card title="Profile Information" subtitle="Update your display name and department">
          <form className="flex-col gap-4" onSubmit={handleSave}>
            <Input label="Full Name" value={name} onChange={(e) => setName(e.target.value)} required full />
            <Input
              label="Company Name"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              disabled={Boolean(user?.companyName)}
              full
            />
            <Input
              label="Phone Number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              full
            />
            <Input label="Email" value={user?.email || ''} disabled full />
            <Input
              label="Department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              full
            />
            <Input label="Role" value={user?.role || ''} disabled full />
            <div>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save Profile'}
              </Button>
            </div>
          </form>
        </Card>

        <Card title="Service Connectivity" subtitle="Live status reported by /api/v1/health">
          <div className="status-row">
            <span>Backend REST API</span>
            <Badge variant={health ? 'success' : 'danger'} dot>
              {health ? 'Operational' : 'Unreachable'}
            </Badge>
          </div>
          <div className="status-row">
            <span>MongoDB Atlas</span>
            <Badge variant={health?.database?.connected ? 'success' : 'warning'} dot>
              {health?.database?.connected ? 'Connected' : health?.database?.state || 'Disconnected'}
            </Badge>
          </div>
          <div className="status-row">
            <span>OpenAI API Key</span>
            <Badge variant={health?.openaiConfigured ? 'success' : 'warning'} dot>
              {health?.openaiConfigured ? 'Configured' : 'Not Set (Local Mode)'}
            </Badge>
          </div>
          <div className="status-row">
            <span>Server Uptime</span>
            <span className="mono">{health ? `${health.uptimeSeconds}s` : '—'}</span>
          </div>
          <p className="text-muted mt-4" style={{ fontSize: '0.8rem' }}>
            Configure <code className="mono">MONGODB_URI</code> and{' '}
            <code className="mono">OPENAI_API_KEY</code> inside{' '}
            <code className="mono">backend/.env</code>, then restart the backend server.
          </p>
        </Card>
      </div>
    </div>
  );
};

export default SettingsPage;

