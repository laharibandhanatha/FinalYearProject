import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../contexts/AuthContext'
import { api } from '../services/api'
import Layout from '../components/Layout'
import toast from 'react-hot-toast'
import { Users, MessageSquare, FileText, Calendar, User, MessageCircle, Shield } from 'lucide-react'
import TeamSkillValidation from '../components/TeamSkillValidation'
import TaskBoard from '../components/TaskBoard'
import FileUploadPanel from '../components/FileUploadPanel'

const TeamWorkspace = () => {
  const { teamId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const { data: team, isLoading } = useQuery({
    queryKey: ['team', teamId],
    queryFn: async () => {
      const res = await api.get(`/teams/${teamId}`)
      return res.data.team
    }
  })

  if (isLoading) {
    return (
      <Layout>
        <div className="text-center py-12">Loading team workspace...</div>
      </Layout>
    )
  }

  if (!team) {
    return (
      <Layout>
        <div className="text-center py-12 text-red-600">Team not found</div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-[#563420] rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-[#fdfbf7]">{team.name}</h1>
              <p className="mt-2 text-[#e8d9b8]">
                {team.project_title || team.hackathon_title}
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <span className="px-3 py-1 bg-[#6f563a] rounded-full text-sm text-[#fdfbf7]">
                {team.status}
              </span>
            </div>
          </div>
        </div>

        {/* Group Chat Option - project teams only */}
        {team.project_id && team.group_chat_id && (
          <div className="bg-[#563420] rounded-lg shadow-sm p-6 border-l-4 border-l-[#b56f37]">
            <h2 className="text-xl font-bold text-[#fdfbf7] mb-2 flex items-center">
              <MessageCircle className="w-5 h-5 mr-2 text-[#d98b45]" />
              Group Chat
            </h2>
            <p className="text-[#e8d9b8] mb-4 text-sm">
              Communicate with the mentor and all team members in a shared chat. Messages appear in your Messages section.
            </p>
            <button
              onClick={() => navigate(`/messages?group=${team.group_chat_id}`)}
              className="inline-flex items-center gap-2 px-5 py-3 bg-[#b56f37] text-white rounded-lg hover:bg-[#8f562d] font-medium transition-colors"
            >
              <MessageCircle className="w-5 h-5" />
              Open Group Chat
            </button>
          </div>
        )}

        {/* Team Skill Validation */}
        {team.project_id && (
          <div className="bg-[#563420] rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-bold text-[#fdfbf7] mb-4 flex items-center">
              <Shield className="w-5 h-5 mr-2 text-[#d98b45]" />
              Skill Validation
            </h2>
            <TeamSkillValidation teamId={team.id} />
          </div>
        )}

        {/* Team Members */}
        <div className="bg-[#563420] rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-bold text-[#fdfbf7] mb-4 flex items-center">
            <Users className="w-5 h-5 mr-2 text-[#d98b45]" />
            Team Members ({team.members?.length || 0})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {team.members?.map((member) => (
              <div
                key={member.id}
                className="border border-[#6f563a] rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center min-w-0">
                    <div className="w-12 h-12 bg-[#8f562d]/30 rounded-full flex items-center justify-center shrink-0">
                      <User className="w-6 h-6 text-[#d98b45]" />
                    </div>
                    <div className="ml-4 min-w-0">
                      <p className="font-semibold text-[#fdfbf7]">{member.user_name}</p>
                      <p className="text-sm text-[#e8d9b8] truncate">{member.user_email}</p>
                      <span className="inline-block mt-1 px-2 py-1 bg-[#6f563a] rounded text-xs text-[#fdfbf7]">
                        {member.role}
                      </span>
                    </div>
                  </div>
                  {member.user_id !== user?.id && (
                    <button
                      onClick={() => navigate(`/messages?with=${member.user_id}`)}
                      className="p-2 text-[#d98b45] hover:bg-[#faecd8] rounded-lg shrink-0"
                      title="Message"
                    >
                      <MessageCircle className="w-5 h-5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Workspace Sections */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Project Info */}
          <div className="bg-[#563420] rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-bold text-[#fdfbf7] mb-4 flex items-center">
              <FileText className="w-5 h-5 mr-2 text-[#d98b45]" />
              Project Details
            </h2>
            <div className="space-y-3 text-sm">
              <div>
                <p className="font-medium text-[#e8d9b8]">Description</p>
                <p className="text-[#e8d9b8] mt-1">
                  {team.description || 'No description available'}
                </p>
              </div>
            </div>
          </div>

          {/* Team Activity */}
          <div className="bg-[#563420] rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-bold text-[#fdfbf7] mb-4 flex items-center">
              <Calendar className="w-5 h-5 mr-2 text-[#d98b45]" />
              Team Activity
            </h2>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#e8d9b8]">Team Created</span>
                <span className="font-medium text-[#fdfbf7]">
                  {new Date(team.created_at).toLocaleDateString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Status</span>
                <span className="px-2 py-1 bg-purple-900/30 text-primary-300 rounded text-xs">
                  {team.status}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* File Upload */}
        <div className="bg-gray-900 rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-bold text-white mb-4 flex items-center">
            <FileText className="w-5 h-5 mr-2 text-primary-600" />
            Shared Files
          </h2>
          <FileUploadPanel
            teamId={team.id}
            isMentor={user?.id === team.project_creator_id}
            userId={user?.id}
          />
        </div>

        {/* Task Board */}
        <div className="bg-gray-900 rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-bold text-white mb-4 flex items-center">
            <MessageSquare className="w-5 h-5 mr-2 text-primary-600" />
            Tasks
          </h2>
          <TaskBoard
            teamId={team.id}
            teamMembers={team.members || []}
            isMentor={user?.id === team.project_creator_id}
          />
        </div>
      </div>
    </Layout>
  )
}

export default TeamWorkspace
