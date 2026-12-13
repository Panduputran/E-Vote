import { useState, useEffect, useCallback, useMemo } from 'react';
import apiClient, { formatApiErrorMessage } from '../utils/apiClient';
import { useAuth } from '../context/AuthContext';
import { 
  Users,
  Shield,
  Clock,
  UserPlus,
  RefreshCw, 
  AlertCircle, 
  CheckCircle2, 


  Search, 
  X, 



} from 'lucide-react';
import {
  PageHeader,
  Button,
  Modal,
  Badge,
  Input,
  Select,
  DropdownSelect,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  EmptyState,
  TableRowsSkeleton,
} from '../components/ui';
import { MetricTile, Panel } from '../components/dashboard';

export default function UserManagement() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  // Form State
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    full_name: '',
    password: '',
    role: 'operator',
  });
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const handleCloseModal = useCallback(() => {
    setModalOpen(false);
    setFormError('');
    setFormSuccess('');
    setFormData({ username: '', email: '', full_name: '', password: '', role: 'operator' });
  }, []);

  const handleOpenModal = useCallback(() => {
    setFormError('');
    setFormSuccess('');
    setFormData({ username: '', email: '', full_name: '', password: '', role: 'operator' });
    setModalOpen(true);
  }, []);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/auth/list');
      setUsers(res.data || []);
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    apiClient.get('/auth/list')
      .then((res) => {
        if (isMounted) setUsers(res.data || []);
      })
      .catch(() => {
        if (isMounted) setUsers([]);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!formData.username.trim() || !formData.email.trim() || !formData.password.trim() || !formData.full_name.trim()) {
      setFormError('All fields are required.');
      return;
    }

    setFormLoading(true);
    setFormError('');
    setFormSuccess('');

    try {
      await apiClient.post('/auth/register', formData);
      setFormSuccess(`User '${formData.username}' has been successfully created.`);
      fetchUsers();
      setTimeout(() => {
        handleCloseModal();
      }, 1200);
    } catch (err) {
      const detail = formatApiErrorMessage(err, 'Failed to register new user.');
      setFormError(detail);
    } finally {
      setFormLoading(false);
    }
  };

  const formatDate = (isoStr) => {
    if (!isoStr) return '-';
    try {
      const d = new Date(isoStr);
      return {
        date: d.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' }),
        time: d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }),
      };
    } catch {
      return { date: isoStr, time: '' };
    }
  };

  // Metrics calculation
  const totalUsers = users.length;
  const activeUsers = useMemo(() => users.filter((u) => u.is_active).length, [users]);
  const adminUsers = useMemo(() => users.filter((u) => u.role === 'admin').length, [users]);
  const operatorUsers = useMemo(() => users.filter((u) => u.role === 'operator' || u.role === 'viewer').length, [users]);
  const activeRate = totalUsers > 0 ? (activeUsers / totalUsers) * 100 : 100;

  // Filtered users list
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        q === '' ||
        (u.full_name && u.full_name.toLowerCase().includes(q)) ||
        (u.username && u.username.toLowerCase().includes(q)) ||
        (u.email && u.email.toLowerCase().includes(q));
      return matchesRole && matchesSearch;
    });
  }, [users, roleFilter, searchQuery]);

  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-6 py-6 space-y-5 saas-page-enter">
      
      {/* 1. Header & Actions Toolbar */}
      <PageHeader
        title="User Management"
        description="Manage portal user accounts, authorization roles (RBAC), and team access permissions."
        actions={
          <div className="flex items-center gap-2.5 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              icon={RefreshCw}
              onClick={fetchUsers}
              loading={loading}
              className="h-9 px-3.5"
              title="Refresh users list"
            >
              Refresh
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={UserPlus}
              onClick={handleOpenModal}
              className="h-9 px-3.5"
            >
              Add User
            </Button>
          </div>
        }
      />

      {/* 2. 4 Metric KPI Strip with Analytics Theme */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile
          label="Total Registered Users"
          value={totalUsers.toLocaleString('en-US')}
          hint="All system accounts across roles"
          icon={Users}
          accent="brand"
          loading={loading}
          type="none"
        />

        <MetricTile
          label="Active Accounts"
          value={activeUsers.toLocaleString('en-US')}
          hint={`${activeRate.toFixed(0)}% account activation status`}
          icon={CheckCircle2}
          accent="valid"
          loading={loading}
          type="progress"
          progressValue={activeRate}
          progressLabel="Active Ratio"
          progressColor="var(--color-valid)"
        />

        <MetricTile
          label="Administrators"
          value={adminUsers.toLocaleString('en-US')}
          unit="Admins"
          hint="Full security & pipeline privileges"
          icon={Shield}
          accent="premi"
          loading={loading}
          type="none"
        />

        <MetricTile
          label="Operators & Viewers"
          value={operatorUsers.toLocaleString('en-US')}
          unit="Members"
          hint="Bordereau ingestion & data audit"
          icon={Users}
          accent="claim"
          loading={loading}
          type="none"
        />
      </div>

      {/* 3. Main User Directory Panel */}
      <Panel
        title="User Directory & Access Control"
        description="List of registered team members, security roles, and activity records"
        badge={`${filteredUsers.length} Users`}
        padded={false}
      >
        {/* Search & Filter Bar */}
        <div className="p-4 border-b border-[var(--color-line)] bg-[var(--color-surface)] space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search by name, username, or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9.5 pr-9 h-9 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] text-[length:var(--text-body-sm)] text-[var(--color-ink)] placeholder-[var(--color-ink-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)]/20 focus:border-[var(--color-brand)] transition-all font-medium"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear user search input"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Role Filter & Reset */}
            <div className="flex items-center gap-2">
              <DropdownSelect
                value={roleFilter}
                onChange={setRoleFilter}
                options={[
                  { value: 'ALL', label: 'All Roles' },
                  { value: 'admin', label: 'Administrator' },
                  { value: 'operator', label: 'Operator' },
                  { value: 'viewer', label: 'Viewer' },
                ]}
                searchable={false}
                className="w-36"
              />

              {(searchQuery || roleFilter !== 'ALL') && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearchQuery('');
                    setRoleFilter('ALL');
                  }}
                  icon={X}
                  className="h-9 px-3"
                  title="Reset filter"
                >
                  Reset
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Users Table */}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User Account</TableHead>
              <TableHead>Username</TableHead>
              <TableHead>Email Address</TableHead>
              <TableHead align="center">Role</TableHead>
              <TableHead align="center">Status</TableHead>
              <TableHead>Registered At</TableHead>
              <TableHead>Last Activity</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRowsSkeleton
                rows={7}
                columns={7}
                columnTypes={['text', 'code', 'text', 'badge', 'badge', 'text', 'text']}
              />
            ) : filteredUsers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-12">
                  <EmptyState
                    title="No users found"
                    description={searchQuery ? `No user matching "${searchQuery}".` : 'No registered users available.'}
                    actionLabel="Add New User"
                    onAction={handleOpenModal}
                  />
                </TableCell>
              </TableRow>
            ) : (
              filteredUsers.map((u) => {
                const isCurrent = currentUser?.username === u.username;
                const isAdmin = u.role === 'admin';
                const createdTime = formatDate(u.created_at);
                const lastLoginTime = formatDate(u.last_login_at);

                return (
                  <TableRow key={u.id} className="hover:bg-[var(--color-surface-sunken)] transition-colors">
                    
                    {/* User Account with Initial Avatar */}
                    <TableCell className="whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-[var(--radius-control)] flex items-center justify-center font-bold text-xs shrink-0 ${
                          isAdmin 
                            ? 'bg-[var(--color-brand)] text-white shadow-xs' 
                            : 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)]'
                        }`}>
                          {u.full_name ? u.full_name.charAt(0).toUpperCase() : u.username.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-[var(--color-ink)] text-[length:var(--text-body-sm)]">
                              {u.full_name}
                            </span>
                            {isCurrent && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--color-valid-soft)] text-[var(--color-valid)] border border-[var(--color-valid)]/30">
                                You
                              </span>
                            )}
                          </div>
                          <span className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)] block">
                            ID: #{u.id}
                          </span>
                        </div>
                      </div>
                    </TableCell>

                    {/* Username */}
                    <TableCell className="font-mono text-[length:var(--text-body-sm)] text-[var(--color-ink)] font-medium">
                      @{u.username}
                    </TableCell>

                    {/* Email */}
                    <TableCell className="text-[var(--color-ink)]">
                      {u.email}
                    </TableCell>

                    {/* Role */}
                    <TableCell align="center">
                      <Badge tone={isAdmin ? 'brand' : u.role === 'operator' ? 'premi' : 'neutral'}>
                        {u.role ? u.role.toUpperCase() : 'OPERATOR'}
                      </Badge>
                    </TableCell>

                    {/* Status */}
                    <TableCell align="center">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        u.is_active 
                          ? 'bg-[var(--color-valid-soft)] text-[var(--color-valid)] border border-[var(--color-valid)]/30' 
                          : 'bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border border-[var(--color-line)]'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${u.is_active ? 'bg-[var(--color-valid)]' : 'bg-[var(--color-ink-muted)]'}`} />
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </TableCell>

                    {/* Created At */}
                    <TableCell className="whitespace-nowrap">
                      <span className="text-[length:var(--text-caption)] font-medium text-[var(--color-ink)] block">
                        {createdTime.date}
                      </span>
                      <span className="text-[length:var(--text-caption)] font-mono text-[var(--color-ink-muted)]">
                        {createdTime.time}
                      </span>
                    </TableCell>

                    {/* Last Login */}
                    <TableCell className="whitespace-nowrap">
                      {u.last_login_at ? (
                        <>
                          <span className="text-[length:var(--text-caption)] font-medium text-[var(--color-ink)] block">
                            {lastLoginTime.date}
                          </span>
                          <span className="text-[length:var(--text-caption)] font-mono text-[var(--color-ink-muted)]">
                            {lastLoginTime.time}
                          </span>
                        </>
                      ) : (
                        <span className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)] italic">
                          Never
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Panel>

      {/* Modal Tambah Pengguna */}
      <Modal
        open={modalOpen}
        onClose={handleCloseModal}
        title="Add New User Account"
        description="Register a team member with role-based access to the workspace."
        size="md"
        actions={
          <div className="flex items-center justify-end gap-2.5 w-full">
            <Button
              variant="secondary"
              onClick={handleCloseModal}
              disabled={formLoading}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleCreateUser}
              loading={formLoading}
              icon={UserPlus}
            >
              Register User
            </Button>
          </div>
        }
      >
        <form onSubmit={handleCreateUser} className="space-y-4 text-[length:var(--text-body-sm)]">
          {formError && (
            <div className="p-3 bg-[var(--color-danger-soft)] border border-[var(--color-danger)]/30 rounded-[var(--radius-control)] text-[var(--color-danger)] flex items-center gap-2 text-[length:var(--text-caption)]">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{typeof formError === 'string' ? formError : String(formError)}</span>
            </div>
          )}

          {formSuccess && (
            <div className="p-3 bg-[var(--color-valid-soft)] border border-[var(--color-valid)]/30 rounded-[var(--radius-control)] text-[var(--color-valid)] flex items-center gap-2 text-[length:var(--text-caption)]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{formSuccess}</span>
            </div>
          )}

          <Input
            id="field_full_name"
            label="Full Name"
            placeholder="Enter full name"
            value={formData.full_name}
            onChange={(e) => setFormData((prev) => ({ ...prev, full_name: e.target.value }))}
            required
            autoComplete="name"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              id="field_username"
              label="Username"
              placeholder="Enter username"
              value={formData.username}
              onChange={(e) => setFormData((prev) => ({ ...prev, username: e.target.value }))}
              required
              autoComplete="username"
            />

            <Select
              id="field_role"
              label="Authorization Role"
              value={formData.role}
              onChange={(e) => setFormData((prev) => ({ ...prev, role: e.target.value }))}
              options={[
                { value: 'operator', label: 'Operator (Ingest & Validate)' },
                { value: 'admin', label: 'Administrator (Full Access)' },
                { value: 'viewer', label: 'Viewer (Read Only)' },
              ]}
            />
          </div>

          <Input
            id="field_email"
            type="email"
            label="Corporate Email Address"
            placeholder="name@company.com"
            value={formData.email}
            onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
            required
            autoComplete="email"
          />

          <Input
            id="field_password"
            type="password"
            label="Initial Account Password"
            placeholder="Minimum 6 characters"
            value={formData.password}
            onChange={(e) => setFormData((prev) => ({ ...prev, password: e.target.value }))}
            required
            autoComplete="new-password"
          />
        </form>
      </Modal>
    </div>
  );
}
