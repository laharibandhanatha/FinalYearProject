import React from 'react'
import Layout from '../components/Layout'
import Leaderboard from '../components/Leaderboard'
import { Trophy, Sparkles } from 'lucide-react'

const LeaderboardPage = () => {
  return (
    <Layout>
      <div className="max-w-5xl mx-auto space-y-12 py-8 px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center p-3 bg-[#6f563a]/20 rounded-2xl border border-[#d98b45]/30 mb-2 animate-bounce">
            <Trophy className="w-8 h-8 text-[#d98b45]" />
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-[#563420] tracking-tight">
            Global <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#b56f37] to-[#d98b45]">Leaderboard</span>
          </h1>
          <p className="text-lg text-[#8b6f47] max-w-2xl mx-auto">
            Recognizing excellence and skill mastery. Compete with top talent from across the platform and climb the ranks.
          </p>
          <div className="flex items-center justify-center gap-2 text-sm font-medium text-[#b56f37]">
            <Sparkles className="w-4 h-4" />
            <span>Updated in real-time based on assessment performance</span>
          </div>
        </div>

        {/* Leaderboard View Container */}
        <div className="bg-[#fdfbf7] rounded-[2.5rem] p-4 sm:p-10 shadow-large border border-[#e8d9b8] relative overflow-hidden">
          {/* Subtle background decorative elements */}
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#d98b45] to-transparent opacity-50"></div>
          <div className="absolute -top-24 -right-24 w-64 h-64 bg-[#faecd8] rounded-full blur-3xl opacity-50 -z-10"></div>
          <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-[#faecd8] rounded-full blur-3xl opacity-50 -z-10"></div>
          
          <Leaderboard userRole="student" />
        </div>

        {/* Footer Info */}
        <div className="text-center text-[#a88a58] text-sm">
          <p>Scoring is based on accuracy, complexity, and completion time of skill assessments.</p>
        </div>
      </div>
    </Layout>
  )
}

export default LeaderboardPage
