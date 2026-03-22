import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../services/api'
import Layout from '../components/Layout'
import toast from 'react-hot-toast'
import { Settings, Users, Briefcase, Activity, BarChart3, RotateCcw, Trash2, Ban, CheckCircle, Trophy, Flame, UserCheck, XCircle } from 'lucide-react'

const AdminDashboard = () => {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [showResetConfirm, setShowResetConfirm] = useState(false)
  const [showFullResetConfirm, setShowFullResetConfirm] = useState(false)
  const { data: stats, isLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const res = await api.get('/admin/stats')
      return res.data.stats
    }
  })

  const { data: logs, error: logsError } = useQuery({
    queryKey: ['admin-logs'],
    queryFn: async () => {
      const res = await api.get('/admin/logs')
      return res.data.logs || []
    }
  })

  const { data: usersData } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const res = await api.get('/admin/users')
      return res.data.users || []
    }
  })

  const { data: pendingUsers } = useQuery({
    queryKey: ['pending-users'],
    queryFn: async () => {
      const res = await api.get('/users/pending')
      return res.data.users || []
    }
  })

  // Streak analytics for admin
  const { data: streakAnalytics } = useQuery({
    queryKey: ['streak-analytics'],
    queryFn: async () => {
      const res = await api.get('/streaks/analytics')
      return res.data
    },
    staleTime: 60000
  })

  const resetProjectsMutation = useMutation({
    mutationFn: () => api.post('/admin/reset-projects'),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-stats'])
      queryClient.invalidateQueries(['admin-logs'])
      setShowResetConfirm(false)
      toast.success('Project data reset. Users and profiles preserved.')
    },
    onError: (e) => toast.error(e.response?.data?.error || 'Reset failed')
  })

  const resetFullMutation = useMutation({
    mutationFn: () => api.post('/admin/reset-full'),
    onSuccess: () => {
      setShowFullResetConfirm(false)
      toast.success('Full reset complete. You will need to register again.')
      localStorage.removeItem('token')
      navigate('/login')
      window.location.reload()
    },
    onError: (e) => toast.error(e.response?.data?.error || 'Reset failed')
  })

  const blockUserMutation = useMutation({
    mutationFn: (userId) => api.post(`/admin/users/${userId}/block`, { reason: 'Blocked by admin' }),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-users'])
      toast.success('User blocked successfully')
    },
    onError: (e) => toast.error(e.response?.data?.error || 'Failed to block user')
  })

  const unblockUserMutation = useMutation({
    mutationFn: (userId) => api.post(`/admin/users/${userId}/unblock`),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-users'])
      toast.success('User unblocked successfully')
    },
    onError: (e) => toast.error(e.response?.data?.error || 'Failed to unblock user')
  })

  const changeRoleMutation = useMutation({
    mutationFn: ({ userId, role }) => api.put(`/admin/users/${userId}/role`, { role }),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-users'])
      toast.success('User role updated successfully')
    },
    onError: (e) => toast.error(e.response?.data?.error || 'Failed to update role')
  })

  const deleteUserMutation = useMutation({
    mutationFn: (userId) => api.delete(`/admin/users/${userId}`),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-users'])
      queryClient.invalidateQueries(['admin-stats'])
      toast.success('User deleted successfully')
    },
    onError: (e) => toast.error(e.response?.data?.error || 'Failed to delete user')
  })

  const approveUserMutation = useMutation({
    mutationFn: (userId) => api.post(`/users/${userId}/approve`),
    onSuccess: () => {
      queryClient.invalidateQueries(['pending-users'])
      queryClient.invalidateQueries(['admin-users'])
      toast.success('User approved successfully')
    },
    onError: (e) => toast.error(e.response?.data?.error || 'Failed to approve user')
  })

  const rejectUserMutation = useMutation({
    mutationFn: ({ userId, reason }) => api.post(`/users/${userId}/reject`, { reason }),
    onSuccess: () => {
      queryClient.invalidateQueries(['pending-users'])
      queryClient.invalidateQueries(['admin-users'])
      toast.success('User rejected')
    },
    onError: (e) => toast.error(e.response?.data?.error || 'Failed to reject user')
  })

  if (isLoading) {
    return (
      <Layout>
        <div className="text-center py-12">Loading admin dashboard...</div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-[#563420] rounded-lg shadow-sm p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-[#fdfbf7]">Admin Dashboard</h1>
              <p className="mt-2 text-[#e8d9b8]">System overview and management</p>
            </div>
            <div className="flex flex-col items-stretch sm:items-end gap-2">
              <button
                onClick={() => setShowResetConfirm(true)}
                className="flex items-center justify-center px-4 py-2 border border-[#d98b45]/50 text-[#d98b45] rounded-lg hover:bg-[#6f563a]/30 w-full sm:w-auto"
                title="Reset projects, teams. Keeps users and profiles."
              >
                <RotateCcw className="w-5 h-5 mr-2" />
                Reset Projects
              </button>
              <button
                onClick={() => setShowFullResetConfirm(true)}
                className="flex items-center justify-center px-4 py-2 border border-red-300 text-red-700 rounded-lg hover:bg-red-900/10 w-full sm:w-auto"
                title="Remove all data. Fresh start."
              >
                <Trash2 className="w-5 h-5 mr-2" />
                Full Reset
              </button>
            </div>
          </div>
        </div>

        {/* Pending Users Section */}
        {pendingUsers && pendingUsers.length > 0 && (
          <div className="bg-[#563420] rounded-lg shadow-sm p-6 border-2 border-[#d98b45]">
            <h2 className="text-xl font-bold text-[#fdfbf7] mb-4 flex items-center">
              <UserCheck className="w-5 h-5 mr-2 text-[#d98b45]" />
              Pending User Approvals ({pendingUsers.length})
            </h2>
            <p className="text-sm text-[#e8d9b8] mb-4">
              New users awaiting approval. Approve to allow login, or reject to deny access.
            </p>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[#6f563a]">
                <thead className="bg-[#6f563a]">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[#e8d9b8] uppercase tracking-wider">
                      Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[#e8d9b8] uppercase tracking-wider">
                      Email
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[#e8d9b8] uppercase tracking-wider">
                      Role
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[#e8d9b8] uppercase tracking-wider">
                      Registered
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[#e8d9b8] uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-[#563420] divide-y divide-[#6f563a]">
                  {pendingUsers.map((user) => (
                    <tr key={user.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-[#fdfbf7]">
                          {user.full_name}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-[#e8d9b8]">{user.email}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-[#8f562d]/30 text-[#faecd8]">
                          {user.role}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-[#e8d9b8]">
                        {new Date(user.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-[#e8d9b8]">
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => approveUserMutation.mutate(user.id)}
                            disabled={approveUserMutation.isLoading}
                            className="flex items-center px-3 py-1.5 bg-[#16a34a] text-white rounded-lg hover:bg-[#15803d] disabled:opacity-50"
                          >
                            <CheckCircle className="w-4 h-4 mr-1" />
                            Approve
                          </button>
                          <button
                            onClick={() => {
                              const reason = prompt('Enter rejection reason (optional):')
                              rejectUserMutation.mutate({ userId: user.id, reason: reason || '' })
                            }}
                            disabled={rejectUserMutation.isLoading}
                            className="flex items-center px-3 py-1.5 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                          >
                            <XCircle className="w-4 h-4 mr-1" />
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Full reset confirmation */}
        {showFullResetConfirm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-[#563420] rounded-lg max-w-md w-full p-6 shadow-xl">
              <h3 className="text-lg font-semibold text-red-700 mb-2">Full System Reset?</h3>
              <p className="text-sm text-[#e8d9b8] mb-4">
                This will delete ALL data: users, profiles, projects, teams, messages. The database will be empty. You will need to register again. Application structure is unchanged.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowFullResetConfirm(false)}
                  className="px-4 py-2 border border-[#6f563a] rounded-md text-[#e8d9b8] hover:bg-[#6f563a]"
                >
                  Cancel
                </button>
                <button
                  onClick={() => resetFullMutation.mutate()}
                  disabled={resetFullMutation.isLoading}
                  className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50"
                >
                  {resetFullMutation.isLoading ? 'Resetting...' : 'Full Reset'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Reset projects confirmation */}
        {showResetConfirm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-[#563420] rounded-lg max-w-md w-full p-6 shadow-xl">
              <h3 className="text-lg font-semibold text-[#fdfbf7] mb-2">Reset Project Data?</h3>
              <p className="text-sm text-[#e8d9b8] mb-4">
                This will remove all projects, teams, hackathons, and matching data. Users and profiles will be kept. Mentors can create new projects; students will see no joined teams.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowResetConfirm(false)}
                  className="px-4 py-2 border border-[#6f563a] rounded-md text-[#e8d9b8] hover:bg-[#6f563a]"
                >
                  Cancel
                </button>
                <button
                  onClick={() => resetProjectsMutation.mutate()}
                  disabled={resetProjectsMutation.isLoading}
                  className="px-4 py-2 bg-[#b56f37] text-white rounded-md hover:bg-[#8f562d] disabled:opacity-50"
                >
                  {resetProjectsMutation.isLoading ? 'Resetting...' : 'Reset Projects'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Total Users"
            value={stats?.users?.total || 0}
            subtitle={`${stats?.users?.active || 0} active`}
            icon={Users}
            color="primary"
          />
          <StatCard
            title="Students"
            value={stats?.users?.students || 0}
            subtitle="Registered"
            icon={Users}
            color="accent"
          />
          <StatCard
            title="Projects"
            value={stats?.projects?.total || 0}
            subtitle={`${stats?.projects?.open || 0} open`}
            icon={Briefcase}
            color="purple"
          />
          <StatCard
            title="Teams"
            value={stats?.teams?.total || 0}
            subtitle={`${stats?.teams?.active || 0} active`}
            icon={Activity}
            color="blue"
          />
        </div>

        {/* Streak Analytics */}
        <div className="bg-[#563420] rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-bold text-[#fdfbf7] mb-5 flex items-center gap-2">
            <Flame className="w-5 h-5 text-[#d98b45]" />
            Learning Streak Analytics
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div className="bg-[#6f563a] rounded-xl p-4 text-center">
              <p className="text-xs text-[#e8d9b8] uppercase tracking-widest mb-1">Highest Streak</p>
              <div className="flex items-center justify-center gap-1">
                <Flame className="w-5 h-5 text-[#d98b45]" />
                <span className="text-3xl font-black text-[#fdfbf7]">{streakAnalytics?.highest_streak ?? '—'}</span>
              </div>
              <p className="text-[11px] text-[#a88a58] mt-1">days</p>
            </div>
            <div className="bg-[#6f563a] rounded-xl p-4 text-center">
              <p className="text-xs text-[#e8d9b8] uppercase tracking-widest mb-1">Avg Streak</p>
              <span className="text-3xl font-black text-[#fdfbf7]">{streakAnalytics?.average_streak ?? '—'}</span>
              <p className="text-[11px] text-[#a88a58] mt-1">days</p>
            </div>
            <div className="bg-[#6f563a] rounded-xl p-4 text-center">
              <p className="text-xs text-[#e8d9b8] uppercase tracking-widest mb-1">Active Today</p>
              <span className="text-3xl font-black text-[#22c55e]">{streakAnalytics?.total_active_students ?? '—'}</span>
              <p className="text-[11px] text-[#a88a58] mt-1">students</p>
            </div>
          </div>
          <h3 className="text-sm font-bold text-[#e8d9b8] uppercase tracking-wider mb-3">Top Streak Leaders</h3>
          {(!streakAnalytics?.top_students || streakAnalytics.top_students.length === 0) ? (
            <p className="text-[#a88a58] text-sm">No streak data yet.</p>
          ) : (
            <div className="space-y-2">
              {streakAnalytics.top_students.map((s, i) => (
                <div key={s.user_id} className="flex items-center justify-between bg-[#6f563a] rounded-xl px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black ${
                      i === 0 ? 'bg-[#d98b45] text-black' : i === 1 ? 'bg-[#c4a672] text-black' : i === 2 ? 'bg-[#8f562d] text-white' : 'bg-[#6f563a] text-[#e8d9b8]'
                    }`}>{i + 1}</span>
                    <span className="text-sm font-semibold text-[#fdfbf7]">{s.user_name}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Flame className="w-4 h-4 text-[#d98b45]" />
                    <span className="text-sm font-bold text-[#fdfbf7]">{s.streak_count}</span>
                    <span className="text-xs text-[#a88a58] ml-1">/ best: {s.longest_streak}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* User Breakdown */}
          <div className="bg-[#563420] rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-bold text-[#fdfbf7] mb-4 flex items-center">
              <Users className="w-5 h-5 mr-2 text-[#d98b45]" />
              User Breakdown
            </h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[#e8d9b8]">Students</span>
                <span className="font-semibold text-[#fdfbf7]">
                  {stats?.users?.students || 0}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#e8d9b8]">Mentors</span>
                <span className="font-semibold text-[#fdfbf7]">
                  {stats?.users?.mentors || 0}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#e8d9b8]">Admins</span>
                <span className="font-semibold text-[#fdfbf7]">
                  {stats?.users?.admins || 0}
                </span>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-[#6f563a]">
                <span className="font-medium text-[#fdfbf7]">Total Active</span>
                <span className="font-bold text-[#d98b45]">
                  {stats?.users?.active || 0}
                </span>
              </div>
            </div>
          </div>

          {/* Project Status */}
          <div className="bg-[#563420] rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-bold text-[#fdfbf7] mb-4 flex items-center">
              <Briefcase className="w-5 h-5 mr-2 text-[#d98b45]" />
              Project Status
            </h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[#e8d9b8]">Open</span>
                <span className="font-semibold text-[#fdfbf7]">
                  {stats?.projects?.open || 0}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#e8d9b8]">In Progress</span>
                <span className="font-semibold text-[#fdfbf7]">
                  {stats?.projects?.in_progress || 0}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#e8d9b8]">Completed</span>
                <span className="font-semibold text-[#fdfbf7]">
                  {stats?.projects?.completed || 0}
                </span>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-[#6f563a]">
                <span className="font-medium text-[#fdfbf7]">Total</span>
                <span className="font-bold text-[#d98b45]">
                  {stats?.projects?.total || 0}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Users List */}
        <div className="bg-[#563420] rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-bold text-[#fdfbf7] mb-4 flex items-center">
            <Users className="w-5 h-5 mr-2 text-[#d98b45]" />
            All Users ({usersData?.length || 0})
          </h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#6f563a]">
              <thead className="bg-[#6f563a]">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-[#e8d9b8] uppercase tracking-wider">
                    Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-[#e8d9b8] uppercase tracking-wider">
                    Email
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-[#e8d9b8] uppercase tracking-wider">
                    Role
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-[#e8d9b8] uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-[#e8d9b8] uppercase tracking-wider">
                    Blocked
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-[#e8d9b8] uppercase tracking-wider">
                    Approval
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-[#e8d9b8] uppercase tracking-wider">
                    Created
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-[#e8d9b8] uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-[#563420] divide-y divide-[#6f563a]">
                {usersData && usersData.length > 0 ? (
                  usersData.map((user) => (
                    <tr>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-[#fdfbf7]">
                          {user.full_name}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-[#e8d9b8]">{user.email}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-[#8f562d]/30 text-[#faecd8]">
                          {user.role}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${user.is_active
                            ? 'bg-[#16a34a]/30 text-[#22c55e]'
                            : 'bg-red-900/30 text-red-400'
                          }`}>
                          {user.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${user.is_blocked
                            ? 'bg-red-900/30 text-red-400'
                            : 'bg-[#16a34a]/30 text-[#22c55e]'
                          }`}>
                          {user.is_blocked ? 'Blocked' : 'Normal'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          user.approval_status === 'approved' ? 'bg-[#16a34a]/30 text-[#22c55e]' :
                          user.approval_status === 'pending' ? 'bg-yellow-900/30 text-yellow-400' :
                          user.approval_status === 'rejected' ? 'bg-red-900/30 text-red-400' :
                          'bg-[#6f563a]/30 text-[#e8d9b8]'
                        }`}>
                          {user.approval_status || 'approved'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-[#e8d9b8]">
                        {new Date(user.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-[#e8d9b8]">
                        <div className="flex items-center space-x-2">
                          {/* Role selector */}
                          <select
                            value={user.role}
                            onChange={(e) => {
                              if (e.target.value !== user.role) {
                                changeRoleMutation.mutate({ userId: user.id, role: e.target.value })
                              }
                            }}
                            className="bg-[#6f563a] text-[#fdfbf7] text-xs px-2 py-1 rounded border border-[#8f562d]"
                          >
                            <option value="student">Student</option>
                            <option value="mentor">Mentor</option>
                            <option value="admin">Admin</option>
                          </select>
                          
                          {/* Block/Unblock */}
                          {user.is_blocked ? (
                            <button
                              onClick={() => unblockUserMutation.mutate(user.id)}
                              className="text-[#22c55e] hover:text-[#16a34a] flex items-center"
                              title="Unblock user"
                            >
                              <CheckCircle className="w-4 h-4 mr-1" />
                              Unblock
                            </button>
                          ) : (
                            <button
                              onClick={() => blockUserMutation.mutate(user.id)}
                              className="text-red-400 hover:text-red-300 flex items-center"
                              title="Block user"
                            >
                              <Ban className="w-4 h-4 mr-1" />
                              Block
                            </button>
                          )}
                          
                          {/* Delete user */}
                          <button
                            onClick={() => {
                              if (window.confirm(`Are you sure you want to delete ${user.full_name}? This action cannot be undone.`)) {
                                deleteUserMutation.mutate(user.id)
                              }
                            }}
                            className="text-red-600 hover:text-red-400 flex items-center"
                            title="Delete user"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="px-6 py-4 text-center text-[#e8d9b8]">
                      No users found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Activity Logs */}
        <div className="bg-[#563420] rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-bold text-[#fdfbf7] mb-4 flex items-center">
            <Activity className="w-5 h-5 mr-2 text-[#d98b45]" />
            Recent Activity
          </h2>
          <div className="space-y-2">
            {logsError ? (
              <div className="text-center py-8 text-red-400">
                Error loading logs: {logsError.message}
              </div>
            ) : logs && logs.length > 0 ? (
              logs.slice(0, 10).map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between p-3 bg-[#6f563a] rounded-lg"
                >
                  <div>
                    <p className="text-sm font-medium text-[#fdfbf7]">{log.action}</p>
                    <p className="text-xs text-[#e8d9b8]">
                      {new Date(log.created_at).toLocaleString()}
                    </p>
                  </div>
                  <span className="text-xs text-[#e8d9b8]">
                    {log.entity_type} #{log.entity_id}
                  </span>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-[#a88a58]">No activity logs</div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  )
}

const StatCard = ({ title, value, subtitle, icon: Icon, color = 'primary' }) => {
  const colorClasses = {
    primary: 'bg-[#faecd8] text-[#b56f37]',
    accent: 'bg-[#faecd8] text-[#d98b45]',
    purple: 'bg-[#faecd8] text-[#b56f37]',
    blue: 'bg-[#faecd8] text-[#b56f37]'
  }

  return (
    <div className="bg-[#563420] rounded-lg shadow-sm p-6">
      <div className="flex items-center">
        <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
          <Icon className="w-6 h-6" />
        </div>
        <div className="ml-4">
          <p className="text-sm font-medium text-[#e8d9b8]">{title}</p>
          <p className="text-2xl font-bold text-[#fdfbf7]">{value}</p>
          {subtitle && <p className="text-xs text-[#a88a58] mt-1">{subtitle}</p>}
        </div>
      </div>
    </div>
  )
}

export default AdminDashboard
