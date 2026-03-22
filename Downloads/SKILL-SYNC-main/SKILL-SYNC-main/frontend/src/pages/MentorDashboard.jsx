import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../services/api'
import Layout from '../components/Layout'
import toast from 'react-hot-toast'
import { 
  Plus, Briefcase, Users, Sparkles, Settings, 
  CheckCircle, XCircle, Play, Eye, UsersRound, Flame 
} from 'lucide-react'

const MentorDashboard = () => {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [showProjectModal, setShowProjectModal] = useState(false)
  const [projectData, setProjectData] = useState({
    title: '',
    description: '',
    required_skills: '',
    min_team_size: 3,
    max_team_size: 5,
    preferred_team_size: 4,
    deadline: ''
  })

  // Fetch projects
  const { data: projectsData } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const res = await api.get('/projects/projects')
      return res.data.projects || []
    }
  })

  // Fetch hackathons
  const { data: hackathonsData } = useQuery({
    queryKey: ['hackathons'],
    queryFn: async () => {
      const res = await api.get('/projects/hackathons')
      return res.data.hackathons || []
    }
  })

  // Fetch student streaks for monitoring
  const { data: studentStreaks = [] } = useQuery({
    queryKey: ['student-streaks'],
    queryFn: async () => {
      const res = await api.get('/streaks/students')
      return res.data || []
    },
    staleTime: 60000
  })

  // Create project mutation
  const projectMutation = useMutation({
    mutationFn: async (data) => {
      return api.post('/projects/projects', data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['projects'])
      setShowProjectModal(false)
      toast.success('Project created successfully!')
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Failed to create project')
    }
  })

  const handleProjectSubmit = (e) => {
    e.preventDefault()
    projectMutation.mutate(projectData)
  }


  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-[#563420] rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-[#fdfbf7]">Mentor Dashboard</h1>
              <p className="mt-2 text-[#e8d9b8]">Manage projects, hackathons, and team formation</p>
            </div>
            <button
              onClick={() => setShowProjectModal(true)}
              className="flex items-center px-4 py-2 bg-[#b56f37] text-white rounded-lg hover:bg-[#8f562d]"
            >
              <Plus className="w-5 h-5 mr-2" />
              Create Project
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#563420] rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-3 bg-[#6f563a]/30 rounded-lg">
                <Briefcase className="w-6 h-6 text-[#d98b45]" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-[#e8d9b8]">Total Projects</p>
                <p className="text-2xl font-bold text-[#fdfbf7]">{projectsData?.length || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-[#563420] rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-3 bg-[#6f563a]/30 rounded-lg">
                <Users className="w-6 h-6 text-[#d98b45]" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-[#e8d9b8]">Hackathons</p>
                <p className="text-2xl font-bold text-[#fdfbf7]">{hackathonsData?.length || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-[#563420] rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-3 bg-[#faecd8] rounded-lg">
                <Sparkles className="w-6 h-6 text-[#b56f37]" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-[#e8d9b8]">Teams Formed</p>
                <p className="text-2xl font-bold text-[#fdfbf7]">
                  {projectsData?.filter(p => (p.teams?.reduce((sum, t) => sum + (t.member_count || 0), 0) || 0) >= p.preferred_team_size).length || 0}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Student Streak Monitor */}
        <div className="bg-[#563420] rounded-lg shadow-sm p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="p-2 bg-[#8f562d]/30 rounded-lg">
              <Flame className="w-5 h-5 text-[#d98b45]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#fdfbf7]">Student Learning Streaks</h2>
              <p className="text-xs text-[#e8d9b8]">Monitor student consistency — view only</p>
            </div>
          </div>

          {studentStreaks.length === 0 ? (
            <p className="text-[#a88a58] text-sm text-center py-8">No student streak data yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-[#6f563a] text-[11px] uppercase tracking-widest text-[#a88a58]">
                    <th className="pb-3 pr-4">Student</th>
                    <th className="pb-3 pr-4 text-center">Current Streak</th>
                    <th className="pb-3 pr-4 text-center">Best Streak</th>
                    <th className="pb-3 pr-4">Last Active</th>
                    <th className="pb-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#6f563a]">
                  {studentStreaks.map((s) => (
                    <tr key={s.user_id} className="hover:bg-[#6f563a]/20 transition-colors">
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-[#8f562d]/40 flex items-center justify-center text-xs font-bold text-[#faecd8]">
                            {s.user_name.charAt(0)}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-[#fdfbf7]">{s.user_name}</p>
                            <p className="text-[11px] text-[#a88a58]">{s.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Flame className={`w-4 h-4 ${s.streak_count >= 7 ? 'text-[#d98b45]' : s.streak_count >= 3 ? 'text-[#e5a264]' : 'text-[#a88a58]'}`} />
                          <span className="text-[#fdfbf7] font-bold">{s.streak_count}</span>
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-center">
                        <span className="text-[#e8d9b8] font-medium">{s.longest_streak}</span>
                      </td>
                      <td className="py-3 pr-4">
                        <span className="text-xs text-[#e8d9b8]">
                          {s.last_active_date ? new Date(s.last_active_date).toLocaleDateString() : 'Never'}
                        </span>
                      </td>
                      <td className="py-3 text-center">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-semibold ${
                          s.is_active
                            ? 'bg-[#16a34a]/30 text-[#22c55e]'
                            : 'bg-[#6f563a] text-[#a88a58]'
                        }`}>
                          {s.is_active ? <CheckCircle className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                          {s.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {showProjectModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-[#563420] rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-[#6f563a]">
                <h2 className="text-2xl font-bold text-[#fdfbf7]">Create New Project</h2>
              </div>
              <form onSubmit={handleProjectSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[#e8d9b8] mb-1">
                    Project Title *
                  </label>
                  <input
                    type="text"
                    value={projectData.title}
                    onChange={(e) => setProjectData({...projectData, title: e.target.value})}
                    className="w-full px-3 py-2 border border-[#6f563a] rounded-md focus:ring-[#d98b45] focus:border-[#d98b45] bg-[#6f563a]/20 text-[#fdfbf7]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#e8d9b8] mb-1">
                    Description *
                  </label>
                  <textarea
                    value={projectData.description}
                    onChange={(e) => setProjectData({...projectData, description: e.target.value})}
                    className="w-full px-3 py-2 border border-[#6f563a] rounded-md focus:ring-[#d98b45] focus:border-[#d98b45] bg-[#6f563a]/20 text-[#fdfbf7]"
                    rows="4"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#e8d9b8] mb-1">
                    Required Skills
                  </label>
                  <textarea
                    value={projectData.required_skills}
                    onChange={(e) => setProjectData({...projectData, required_skills: e.target.value})}
                    className="w-full px-3 py-2 border border-[#6f563a] rounded-md focus:ring-[#d98b45] focus:border-[#d98b45] bg-[#6f563a]/20 text-[#fdfbf7]"
                    rows="2"
                    placeholder="e.g., Python, React, Machine Learning"
                  />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-[#e8d9b8] mb-1">Min Team Size</label>
                    <input
                      type="number"
                      min="2"
                      max="10"
                      value={projectData.min_team_size}
                      onChange={(e) => setProjectData({...projectData, min_team_size: parseInt(e.target.value)})}
                      className="w-full px-3 py-2 border border-[#6f563a] rounded-md focus:ring-[#d98b45] focus:border-[#d98b45] bg-[#6f563a]/20 text-[#fdfbf7]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#e8d9b8] mb-1">Max Team Size</label>
                    <input
                      type="number"
                      min="2"
                      max="10"
                      value={projectData.max_team_size}
                      onChange={(e) => setProjectData({...projectData, max_team_size: parseInt(e.target.value)})}
                      className="w-full px-3 py-2 border border-[#6f563a] rounded-md focus:ring-[#d98b45] focus:border-[#d98b45] bg-[#6f563a]/20 text-[#fdfbf7]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#e8d9b8] mb-1">Preferred Size</label>
                    <input
                      type="number"
                      min="2"
                      max="10"
                      value={projectData.preferred_team_size}
                      onChange={(e) => setProjectData({...projectData, preferred_team_size: parseInt(e.target.value)})}
                      className="w-full px-3 py-2 border border-[#6f563a] rounded-md focus:ring-[#d98b45] focus:border-[#d98b45] bg-[#6f563a]/20 text-[#fdfbf7]"
                    />
          </div>
        </div>
                <div>
                  <label className="block text-sm font-medium text-[#e8d9b8] mb-1">Deadline</label>
                  <input
                    type="datetime-local"
                    value={projectData.deadline}
                    onChange={(e) => setProjectData({...projectData, deadline: e.target.value})}
                    className="w-full px-3 py-2 border border-[#6f563a] rounded-md focus:ring-[#d98b45] focus:border-[#d98b45] bg-[#6f563a]/20 text-[#fdfbf7]"
                  />
                </div>
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowProjectModal(false)}
                    className="px-4 py-2 border border-[#6f563a] rounded-md text-[#e8d9b8] hover:bg-[#6f563a]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={projectMutation.isLoading}
                    className="px-4 py-2 bg-[#b56f37] text-white rounded-md hover:bg-[#8f562d] disabled:opacity-50"
                  >
                    {projectMutation.isLoading ? 'Creating...' : 'Create Project'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Projects List */}
        <div className="bg-[#563420] rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-bold text-[#fdfbf7] mb-4">Projects</h2>
          {projectsData?.length > 0 ? (
            <div className="space-y-4">
              {projectsData.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  navigate={navigate}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400">
              No projects yet. Create one to get started!
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}

const ProjectCard = ({ project, navigate }) => {
  // Count total students who have joined this project
  const totalJoined = project.teams?.reduce((sum, team) => sum + (team.member_count || 0), 0) || 0
  
  // Border color based on completeness
  const getStatusBorder = () => {
    if (totalJoined === 0) return 'border-red-500 shadow-[0_0_10px_rgba(239,68,68,0.1)]'
    if (totalJoined < project.preferred_team_size) return 'border-yellow-500 shadow-[0_0_10px_rgba(234,179,8,0.1)]'
    return 'border-green-500 shadow-[0_0_10px_rgba(34,197,94,0.1)]'
  }

  return (
    <div className={`border-2 rounded-lg p-4 hover:shadow-lg transition-all duration-300 bg-gray-900 ${getStatusBorder()}`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-semibold text-white">{project.title}</h3>
            {totalJoined > 0 && (
              <button
                onClick={() => navigate(`/project/${project.id}/workspace`)}
                className="inline-flex items-center gap-1 px-2 py-1 text-sm text-primary-600 hover:bg-primary-50 rounded transition-colors"
                title="View team members"
              >
                <UsersRound className="w-4 h-4" />
                View Team
              </button>
            )}
          </div>
          <p className="text-sm text-gray-400 mt-1 line-clamp-2">{project.description}</p>
          <div className="mt-3 flex items-center space-x-4 text-sm text-gray-400">
            <span>Team Size: {project.min_team_size}-{project.max_team_size}</span>
            <span className="px-2 py-1 bg-gray-800 rounded">{project.status}</span>
            <span className="font-medium text-primary-600">
              {project.teams?.length || 0} team{project.teams?.length !== 1 ? 's' : ''} formed
            </span>
            <span className="text-gray-400">
              {totalJoined} student{totalJoined !== 1 ? 's' : ''} joined
            </span>
          </div>
        </div>
      </div>
      {project.teams && project.teams.length > 0 && (
        <div className="mt-4 pt-4 border-t">
          <p className="text-sm font-medium text-gray-300 mb-2">Formed Teams:</p>
          <div className="space-y-2">
            {project.teams.map((team) => (
              <div key={team.id} className="flex items-center justify-between text-sm bg-gray-950 p-2 rounded">
                <span className="text-gray-300 font-medium">{team.name}</span>
                <span className="text-gray-400">{team.member_count} member{team.member_count !== 1 ? 's' : ''}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {totalJoined > 0 && (!project.teams || project.teams.length === 0) && (
        <div className="mt-4 pt-4 border-t">
          <p className="text-sm text-gray-400">
            {totalJoined} student{totalJoined !== 1 ? 's' : ''} joined. 
            {totalJoined < project.preferred_team_size 
              ? ` Need ${project.preferred_team_size - totalJoined} more to auto-form teams.`
              : ' Teams will be auto-formed when enough students join.'}
          </p>
        </div>
      )}
    </div>
  )
}

export default MentorDashboard
