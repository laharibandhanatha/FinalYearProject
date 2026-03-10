import React, { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../contexts/AuthContext'
import { api } from '../services/api'
import Layout from '../components/Layout'
import SkillsInput from '../components/SkillsInput'
import SkillsSection from '../components/SkillsSection'
import toast from 'react-hot-toast'
import {
  User, Plus, Search, Sparkles, Users, Briefcase,
  TrendingUp, Info, CheckCircle, XCircle
} from 'lucide-react'
import Leaderboard from '../components/Leaderboard'

const AVAILABILITY_OPTIONS = [
  { value: '', label: 'Select availability' },
  { value: '5-10 hours per week', label: '5-10 hours per week' },
  { value: '10-20 hours per week', label: '10-20 hours per week' },
  { value: '30-40 hours per week', label: '30-40 hours per week' },
  { value: '40-50 hours per week', label: '40-50 hours per week' },
  { value: '50-60 hours per week', label: '50-60 hours per week' },
  { value: '60-70 hours per week', label: '60-70 hours per week' },
  { value: '70-80 hours per week', label: '70-80 hours per week' },
  { value: '80-90 hours per week', label: '80-90 hours per week' },
  { value: '90-100 hours per week', label: '90-100 hours per week' }
]

const DEPARTMENT_OPTIONS = ['CSE', 'CAD', 'CSM', 'CIV', 'EEE', 'ECE', 'MEC']

const EMPTY_PROFILE_DATA = {
  skills_description: '',
  interests_description: '',
  experience_description: '',
  availability_description: '',
  year_of_study: '',
  department: '',
  gpa: ''
}

const StudentDashboard = () => {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [showProfileModal, setShowProfileModal] = useState(false)
  const [rejectedProjects, setRejectedProjects] = useState(() => {
    const key = user?.id ? `rejectedProjects_${user.id}` : 'rejectedProjects'
    const stored = localStorage.getItem(key)
    return stored ? JSON.parse(stored) : []
  })
  const [profileData, setProfileData] = useState(EMPTY_PROFILE_DATA)

  // Fetch profile - key includes user id for cache isolation per user
  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['profile', user?.id],
    queryFn: async () => {
      const res = await api.get('/profiles')
      return res.data.profile
    },
    retry: false,
    enabled: !!user?.id
  })

  // Fetch recommendations - key includes user id for per-user cache
  const { data: recommendations, isLoading: recLoading } = useQuery({
    queryKey: ['recommendations', user?.id],
    queryFn: async () => {
      const res = await api.get('/matching/recommendations')
      return res.data.recommendations || []
    },
    enabled: !!profile && !!user?.id
  })

  // Fetch teams
  const { data: teamsData } = useQuery({
    queryKey: ['teams'],
    queryFn: async () => {
      const res = await api.get('/teams')
      return res.data.teams || []
    }
  })

  // Create/Update profile mutation
  const profileMutation = useMutation({
    mutationFn: async (data) => {
      try {
        if (profile) {
          return await api.put('/profiles', data)
        } else {
          return await api.post('/profiles', data)
        }
      } catch (error) {
        console.error('Profile save error:', error)
        console.error('Error response:', error.response?.data)
        throw error
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] })
      queryClient.invalidateQueries({ queryKey: ['recommendations'] })
      setShowProfileModal(false)
      toast.success('Profile saved successfully!')
    },
    onError: (error) => {
      const errorMessage = error.response?.data?.error || error.message || 'Failed to save profile'
      console.error('Profile mutation error:', errorMessage)
      toast.error(errorMessage)
    }
  })

  useEffect(() => {
    if (profile) {
      setProfileData({
        skills_description: profile.skills_description || '',
        interests_description: profile.interests_description || '',
        experience_description: profile.experience_description || '',
        availability_description: profile.availability_description || '',
        year_of_study: profile.year_of_study || '',
        department: profile.department || '',
        gpa: profile.gpa || ''
      })
    } else {
      setProfileData(EMPTY_PROFILE_DATA)
    }
  }, [profile])

  const handleProfileSubmit = (e) => {
    e.preventDefault()
    if (!profileData.skills_description?.trim()) {
      toast.error('Please add at least one skill')
      return
    }
    profileMutation.mutate(profileData)
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-gray-900 rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-white">Welcome back, {user?.first_name}!</h1>
              <p className="mt-2 text-gray-400">Manage your profile and discover team opportunities</p>
            </div>
            <button
              onClick={() => {
                if (!profile) setProfileData(EMPTY_PROFILE_DATA)
                setShowProfileModal(true)
              }}
              className="flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
            >
              <User className="w-5 h-5 mr-2" />
              {profile ? 'Edit Profile' : 'Create Profile'}
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-gray-900 rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-3 bg-purple-900/30 rounded-lg">
                <Users className="w-6 h-6 text-primary-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-400">My Teams</p>
                <p className="text-2xl font-bold text-white">{teamsData?.length || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-gray-900 rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-3 bg-purple-900/30 rounded-lg">
                <Briefcase className="w-6 h-6 text-primary-400" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-400">Recommendations</p>
                <p className="text-2xl font-bold text-white">{recommendations?.length || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-gray-900 rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-3 bg-purple-100 rounded-lg">
                <TrendingUp className="w-6 h-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-400">Profile Status</p>
                <p className="text-2xl font-bold text-white">
                  {profile?.is_complete ? 'Complete' : 'Incomplete'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Profile Modal */}
        {showProfileModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-gray-900 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b">
                <h2 className="text-2xl font-bold text-white">Create/Edit Profile</h2>
                <p className="text-sm text-gray-400 mt-1">Fill in your details to get better matches</p>
              </div>
              <form onSubmit={handleProfileSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Skills *
                  </label>
                  <SkillsInput
                    value={profileData.skills_description}
                    onChange={(val) => setProfileData({ ...profileData, skills_description: val })}
                    placeholder="Type to search (e.g., sql, react, python)..."
                  />
                  <p className="text-xs text-gray-400 mt-1">Type a skill to see related suggestions from all domains</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Interests
                  </label>
                  <textarea
                    value={profileData.interests_description}
                    onChange={(e) => setProfileData({ ...profileData, interests_description: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                    rows="2"
                    placeholder="e.g., AI, Web Development, Data Science"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Experience
                  </label>
                  <textarea
                    value={profileData.experience_description}
                    onChange={(e) => setProfileData({ ...profileData, experience_description: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                    rows="2"
                    placeholder="e.g., 2 years of web development, 1 hackathon win"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Availability
                  </label>
                  <select
                    value={profileData.availability_description}
                    onChange={(e) => setProfileData({ ...profileData, availability_description: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                  >
                    {(() => {
                      const hasCustom = profileData.availability_description && !AVAILABILITY_OPTIONS.find(o => o.value === profileData.availability_description)
                      return (
                        <>
                          {AVAILABILITY_OPTIONS.map((opt) => (
                            <option key={opt.value || 'empty'} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                          {hasCustom && (
                            <option value={profileData.availability_description}>
                              Current: {profileData.availability_description}
                            </option>
                          )}
                        </>
                      )
                    })()}
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Year</label>
                    <select
                      value={profileData.year_of_study}
                      onChange={(e) => setProfileData({ ...profileData, year_of_study: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                    >
                      <option value="">Select year</option>
                      <option value="1">1st Year</option>
                      <option value="2">2nd Year</option>
                      <option value="3">3rd Year</option>
                      <option value="4">4th Year</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Department</label>
                    <select
                      value={profileData.department}
                      onChange={(e) => setProfileData({ ...profileData, department: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                    >
                      <option value="">Select department</option>
                      {DEPARTMENT_OPTIONS.map((dept) => (
                        <option key={dept} value={dept}>{dept}</option>
                      ))}
                      {profileData.department && !DEPARTMENT_OPTIONS.includes(profileData.department) && (
                        <option value={profileData.department}>{profileData.department}</option>
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">CGPA</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="10"
                      value={profileData.gpa}
                      onChange={(e) => setProfileData({ ...profileData, gpa: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                      placeholder="0.00 - 10.00"
                    />
                  </div>
                </div>
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowProfileModal(false)}
                    className="px-4 py-2 border border-gray-300 rounded-md text-gray-300 hover:bg-gray-950"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={profileMutation.isLoading}
                    className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
                  >
                    {profileMutation.isLoading ? 'Saving...' : 'Save Profile'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Skills & Assessment */}
        {profile && <SkillsSection />}

        {/* Exam Results */}
        {profile && <StudentExamResults />}

        {/* Leaderboard */}
        {profile && <Leaderboard userRole="student" />}

        {/* Recommendations */}
        <div className="bg-gray-900 rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white flex items-center">
              <Sparkles className="w-5 h-5 mr-2 text-primary-600" />
              AI Recommendations
            </h2>
          </div>
          {recLoading ? (
            <div className="text-center py-8">Loading recommendations...</div>
          ) : recommendations?.length > 0 ? (
            <div className="space-y-4">
              {recommendations
                .filter(rec => !rejectedProjects.includes(rec.project.id))
                .slice(0, 5)
                .map((rec) => (
                  <ProjectCard
                    key={rec.project.id}
                    recommendation={rec}
                    onReject={(projectId) => {
                      setRejectedProjects(prev => {
                        const updated = [...prev, projectId]
                        const key = user?.id ? `rejectedProjects_${user.id}` : 'rejectedProjects'
                        localStorage.setItem(key, JSON.stringify(updated))
                        return updated
                      })
                    }}
                  />
                ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400">
              No recommendations available. Complete your profile to get matches!
            </div>
          )}
        </div>

        {/* My Teams */}
        <div className="bg-gray-900 rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-bold text-white mb-4 flex items-center">
            <Users className="w-5 h-5 mr-2 text-primary-600" />
            My Teams
          </h2>
          {teamsData?.length > 0 ? (
            <div className="space-y-4">
              {teamsData.map((team) => (
                <TeamCard key={team.id} team={team} />
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400">
              You're not part of any teams yet. Check recommendations above!
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}

const ProjectCard = ({ recommendation, onReject }) => {
  const { project, similarity, similarity_id } = recommendation
  const [showExplanation, setShowExplanation] = useState(false)
  const [explanation, setExplanation] = useState(null)
  const [isJoining, setIsJoining] = useState(false)
  const queryClient = useQueryClient()

  const fetchExplanation = async () => {
    try {
      let res
      if (similarity_id) {
        res = await api.get(`/matching/explanation/${similarity_id}`)
        setExplanation(res.data.explanation)
      } else {
        // If no similarity_id, use project-based explanation
        res = await api.get(`/matching/explanation/project/${project.id}`)
        setExplanation(res.data.explanation)
      }
      setShowExplanation(true)
    } catch (error) {
      toast.error('Failed to load explanation')
    }
  }

  const handleJoin = async () => {
    setIsJoining(true)
    try {
      // First compute similarities if not done
      if (!similarity_id) {
        await api.post(`/matching/compute-similarities/${project.id}`)
      }

      // Create or join a team for this project
      const res = await api.post('/teams', {
        name: `${project.title} - My Team`,
        project_id: project.id,
        description: `Team for ${project.title}`
      })

      toast.success('Successfully joined the project!')
      queryClient.invalidateQueries(['teams'])
      queryClient.invalidateQueries({ queryKey: ['recommendations'] })
      // Remove from recommendations immediately
      if (onReject) {
        onReject(project.id)
      }
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to join project')
    } finally {
      setIsJoining(false)
    }
  }

  const handleReject = () => {
    if (onReject) {
      onReject(project.id)
    }
    toast.success('Recommendation dismissed')
  }

  return (
    <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-white">{project.title}</h3>
          <p className="text-sm text-gray-400 mt-1 line-clamp-2">{project.description}</p>
          <div className="mt-3 flex items-center space-x-4 text-sm text-gray-400">
            <span>Team Size: {project.min_team_size}-{project.max_team_size}</span>
            <span>Status: {project.status}</span>
            {recommendation.matching_skills && recommendation.matching_skills.length > 0 && (
              <span className="text-primary-400">
                {recommendation.skill_overlap_count} matching skill{recommendation.skill_overlap_count !== 1 ? 's' : ''}
              </span>
            )}
          </div>
          {recommendation.matching_skills && recommendation.matching_skills.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {recommendation.matching_skills.slice(0, 5).map((skill, idx) => (
                <span key={idx} className="px-2 py-1 bg-purple-900/30 text-primary-300 rounded text-xs">
                  {skill}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="ml-4 text-right">
          <div className="inline-flex items-center px-3 py-1 bg-purple-900/30 text-primary-300 rounded-full text-sm font-medium">
            <TrendingUp className="w-4 h-4 mr-1" />
            {(similarity * 100).toFixed(0)}% Match
          </div>
        </div>
      </div>
      <div className="mt-4 flex items-center space-x-2">
        <button
          onClick={fetchExplanation}
          className="text-sm text-primary-600 hover:text-primary-300 flex items-center"
        >
          <Info className="w-4 h-4 mr-1" />
          Why this match?
        </button>
        <button
          onClick={handleJoin}
          disabled={isJoining || project.status !== 'open'}
          className="ml-auto px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
        >
          {isJoining ? 'Joining...' : 'Join Project'}
        </button>
        <button
          onClick={handleReject}
          className="px-4 py-2 border border-gray-300 text-gray-300 rounded-lg hover:bg-gray-950 text-sm font-medium"
        >
          Reject
        </button>
      </div>
      {showExplanation && explanation && (
        <div className="mt-4 p-4 bg-purple-900/10 rounded-lg border border-purple-800">
          <div className="text-sm text-gray-200 whitespace-pre-line">
            {explanation.explanation_text}
          </div>
          {explanation.overlapping_skills?.length > 0 && (
            <div className="mt-3 pt-3 border-t border-purple-800">
              <p className="text-xs font-semibold text-gray-300 mb-2">Matching Skills:</p>
              <div className="flex flex-wrap gap-2">
                {explanation.overlapping_skills.map((skill, idx) => (
                  <span key={idx} className="px-2 py-1 bg-purple-900/30 text-primary-300 rounded text-xs font-medium">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}
          {explanation.strengths?.length > 0 && (
            <div className="mt-2">
              <p className="text-xs font-semibold text-gray-300">Your Strengths:</p>
              <ul className="text-xs text-gray-400 mt-1 list-disc list-inside">
                {explanation.strengths.map((strength, idx) => (
                  <li key={idx}>{strength}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

const TeamCard = ({ team }) => {
  return (
    <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-white">{team.name}</h3>
          <p className="text-sm text-gray-400 mt-1">
            {team.project_title || team.hackathon_title}
          </p>
          <div className="mt-2 flex items-center space-x-4 text-sm text-gray-400">
            <span>{team.member_count} members</span>
            <span className="px-2 py-1 bg-gray-800 rounded">{team.status}</span>
          </div>
        </div>
        <a
          href={`/team/${team.id}`}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
        >
          View Workspace
        </a>
      </div>
    </div>
  )
}

const StudentExamResults = () => {
  const { data: results, isLoading, refetch } = useQuery({
    queryKey: ['exam-results'],
    queryFn: async () => {
      const res = await api.get('/exam/results')
      return res.data || []
    },
    staleTime: 0,
    cacheTime: 0
  })

  const getStatusColor = (status) => {
    switch (status) {
      case 'COMPLETED':
      case 'Graded':
        return 'text-green-400';
      case 'IN_PROGRESS':
        return 'text-yellow-400';
      case 'TERMINATED':
        return 'text-red-400';
      default:
        return 'text-gray-200';
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'COMPLETED':
        return 'Completed';
      case 'Graded':
        return 'Graded';
      case 'IN_PROGRESS':
        return 'In Progress';
      case 'TERMINATED':
        return 'Terminated';
      case 'NOT_STARTED':
        return 'Not Started';
      default:
        return status;
    }
  };

  const latestResultsBySkill = React.useMemo(() => {
    if (!results || results.length === 0) return [];
    
    const bySkill = {};
    results.forEach(r => {
      if (!bySkill[r.skill] || new Date(r.timestamp) > new Date(bySkill[r.skill].timestamp)) {
        bySkill[r.skill] = r;
      }
    });
    
    return Object.values(bySkill).sort((a, b) => 
      new Date(b.timestamp) - new Date(a.timestamp)
    );
  }, [results]);

  if (isLoading) return <div className="text-gray-400 text-center py-4">Loading exam results...</div>

  if (!latestResultsBySkill || latestResultsBySkill.length === 0) return null;

  return (
    <div className="bg-gray-900 rounded-lg shadow-sm p-6 border border-purple-900/30">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-white flex items-center">
          <CheckCircle className="w-5 h-5 mr-2 text-purple-600" />
          Exam Results
        </h2>
        <button 
          onClick={() => refetch()} 
          className="text-xs text-purple-400 hover:text-purple-300"
        >
          Refresh
        </button>
      </div>
      <div className="space-y-4">
        {latestResultsBySkill.map((r) => (
          <div key={r.attempt_id || r.id} className="bg-gray-950 border border-gray-800 p-4 rounded-lg flex flex-col items-start gap-4">
            <div className="flex w-full justify-between items-start md:items-center">
              <div>
                <h3 className="font-bold text-purple-300">{r.skill} Assessment</h3>
                <p className="text-xs text-gray-400 mt-1">
                  {r.timestamp ? `Attempt on ${new Date(r.timestamp).toLocaleDateString()} at ${new Date(r.timestamp).toLocaleTimeString()}` : 'No timestamp'}
                </p>
              </div>
              <div className="mt-3 md:mt-0 flex gap-4">
                <div className="text-center">
                  <span className="block text-xs text-gray-400 uppercase tracking-widest">Score</span>
                  <span className={`font-bold ${r.score >= 60 ? 'text-green-500' : 'text-red-500'}`}>
                    {r.overridden_score !== null && r.overridden_score !== undefined ? r.overridden_score : r.score}%
                  </span>
                </div>
                <div className="text-center">
                  <span className="block text-xs text-gray-400 uppercase tracking-widest">Status</span>
                  <span className={`font-bold ${getStatusColor(r.status)}`}>
                    {getStatusLabel(r.status)}
                  </span>
                </div>
              </div>
            </div>
            {r.mentor_feedback && (
              <div className="w-full bg-black/40 p-3 rounded-lg border border-purple-500/20 text-sm text-gray-300">
                <strong className="text-purple-400">Mentor Feedback: </strong>
                {r.mentor_feedback}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

export default StudentDashboard
