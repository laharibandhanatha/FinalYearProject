import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../services/api'
import { CheckCircle, AlertCircle, ClipboardList, Play, BookOpen, FileText } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const AVAILABLE_SKILLS = [
  'Python', 'Java', 'JavaScript', 'C++', 'C', 'Data Structures', 
  'Algorithms', 'SQL', 'React', 'Node.js', 'Machine Learning',
  'Artificial Intelligence', 'Web Development', 'Mobile Development'
]

const SkillsSection = () => {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const { data: skillsData } = useQuery({
    queryKey: ['my-skills'],
    queryFn: async () => {
      const res = await api.get('/skills/my-skills')
      return res.data.skills || []
    }
  })

  const { data: assignedExams } = useQuery({
    queryKey: ['assigned-exams'],
    queryFn: async () => {
      try {
        const res = await api.get('/exam/my-assigned')
        return res.data || []
      } catch {
        return []
      }
    }
  })

  const skills = skillsData || []
  const assigned = assignedExams || []
  
  const passedCount = skills.filter(s => s.status === 'passed' || s.status === 'verified').length
  const failedCount = skills.filter(s => s.status === 'failed').length
  const unverifiedCount = skills.filter(s => s.status === 'unverified').length

  const mySkillNames = skills.map(s => s.skill_name.toLowerCase())
  const availableForExam = AVAILABLE_SKILLS.filter(s => !mySkillNames.includes(s.toLowerCase()))

  return (
    <div className="space-y-6">
      {/* Assigned Exams Section */}
      {assigned.length > 0 && (
        <div className="bg-[#faecd8] rounded-xl shadow-sm p-6 border border-[#d98b45]/30">
          <h2 className="text-xl font-bold text-[#563420] flex items-center mb-4">
            <FileText className="w-5 h-5 mr-2 text-[#b56f37]" />
            Assigned Exams
          </h2>
          <p className="text-sm text-[#8b6f47] mb-4">
            Your mentor has assigned these exams to you:
          </p>
          <div className="flex flex-wrap gap-3">
            {assigned.map((exam) => (
              <button
                key={exam.id}
                onClick={() => navigate(`/exam?skill=${encodeURIComponent(exam.skill_name)}`)}
                className="px-4 py-2 bg-[#b56f37] text-white font-bold rounded-lg hover:bg-[#8f562d] transition flex items-center"
              >
                <Play className="w-4 h-4 mr-2" />
                Take {exam.skill_name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="bg-[#faf6ed] rounded-xl shadow-sm p-6 border border-[#e8d9b8]">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-[#563420] flex items-center">
              <ClipboardList className="w-5 h-5 mr-2 text-[#b56f37]" />
              Skill Verification
            </h2>
            <p className="text-sm text-[#8b6f47] mt-1">
              Pass practical assessments to unlock project recommendations.
            </p>
          </div>
        </div>

        {skills.length === 0 ? (
          <div className="text-center py-8 bg-[#fdfbf7] rounded-xl border-2 border-dashed border-[#e8d9b8]">
            <p className="text-[#8b6f47] text-sm">Add skills in your profile to start verification.</p>
            <p className="text-[#a88a58] text-xs mt-2">Use the skills section above to add your skills.</p>
          </div>
        ) : (
          <>
            <div className="flex gap-4 mb-6 text-xs font-bold uppercase tracking-wider">
              <span className="flex items-center gap-1.5 text-[#16a34a] bg-[#16a34a]/10 px-2.5 py-1 rounded-full border border-[#16a34a]/20">
                <CheckCircle className="w-3.5 h-3.5" />
                {passedCount} Verified
              </span>
              {failedCount > 0 && (
                <span className="flex items-center gap-1.5 text-red-600 bg-red-600/10 px-2.5 py-1 rounded-full border border-red-600/20">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {failedCount} Failed
                </span>
              )}
              <span className="flex items-center gap-1.5 text-[#d98b45] bg-[#d98b45]/10 px-2.5 py-1 rounded-full border border-[#d98b45]/20">
                <AlertCircle className="w-3.5 h-3.5" />
                {unverifiedCount} Unverified
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {skills.map((skill) => {
                const isPassed = skill.status === 'passed' || skill.status === 'verified';
                const isFailed = skill.status === 'failed';

                return (
                  <div
                    key={skill.id}
                    className={`flex items-center justify-between p-4 rounded-xl border transition-all ${isPassed ? 'bg-[#fdfbf7] border-[#16a34a]/30' :
                      isFailed ? 'bg-[#fdfbf7] border-red-600/30' :
                        'bg-[#fdfbf7] border-[#e8d9b8]'
                    }`}
                  >
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-[#563420]">{skill.skill_name}</span>
                      <span className="text-[10px] font-medium text-[#8b6f47] mt-0.5">
                        {isPassed ? `Score: ${skill.assessment_score}%` :
                          isFailed ? 'Verification Failed' : 'Action Required'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {isPassed ? (
                        <CheckCircle className="w-5 h-5 text-[#16a34a]" />
                      ) : isFailed ? (
                        <AlertCircle className="w-5 h-5 text-red-600" />
                      ) : (
                        <button
                          onClick={() => navigate(`/exam?skill=${encodeURIComponent(skill.skill_name)}`)}
                          className="text-xs font-medium text-[#b56f37] hover:underline"
                        >
                          Take Exam
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default SkillsSection