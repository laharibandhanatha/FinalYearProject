import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../contexts/AuthContext'
import { api } from '../services/api'
import { LogOut, User, LayoutDashboard, Users, Settings, BookOpen } from 'lucide-react'
import NotificationDropdown from './NotificationDropdown'

const Layout = ({ children }) => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['messages-unread'],
    queryFn: async () => {
      const res = await api.get('/messages/unread-count')
      return res.data.unread_count || 0
    },
    enabled: !!user
  })

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const getNavigationLinks = () => {
    if (user?.role === 'admin') {
      return [
        { path: '/admin', label: 'Admin Dashboard', icon: Settings },
        { path: '/mentor', label: 'Mentor View', icon: Users },
        { path: '/exam-mentor', label: 'Exam Control', icon: BookOpen },
        { path: '/dashboard', label: 'Student View', icon: LayoutDashboard },
        { path: '/exam', label: 'Take Exam', icon: BookOpen }
      ]
    } else if (user?.role === 'mentor') {
      return [
        { path: '/mentor', label: 'Mentor Dashboard', icon: Users },
        { path: '/exam-mentor', label: 'Exam Control', icon: BookOpen },
        { path: '/dashboard', label: 'Student View', icon: LayoutDashboard },
        { path: '/exam', label: 'Take Exam', icon: BookOpen }
      ]
    } else {
      return [
        { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { path: '/exam', label: 'Take Exam', icon: BookOpen }
      ]
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 text-gray-200">
      {/* Navbar */}
      <nav className="bg-gray-900 shadow-sm border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex">
              <Link to="/dashboard" className="flex items-center">
                <span className="text-2xl font-bold text-primary-400">SynapseLink</span>
              </Link>
              <div className="hidden sm:ml-6 sm:flex sm:space-x-8">
                {getNavigationLinks().map((link) => {
                  const Icon = link.icon
                  return (
                    <Link
                      key={link.path}
                      to={link.path}
                      className="inline-flex items-center px-1 pt-1 text-sm font-medium text-gray-300 hover:text-primary-400 border-b-2 border-transparent hover:border-primary-500 transition-colors"
                    >
                      <Icon className="w-4 h-4 mr-2" />
                      {link.label}
                    </Link>
                  )
                })}
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <NotificationDropdown unreadCount={unreadCount} />
              <div className="flex items-center space-x-2 text-sm text-gray-300">
                <User className="w-4 h-4 text-primary-400" />
                <span>{user?.full_name || user?.email}</span>
                <span className="px-2 py-1 text-xs bg-purple-900/30 text-primary-300 border border-purple-500/30 rounded-full font-bold">
                  {user?.role}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center px-3 py-2 text-sm font-medium text-gray-400 hover:text-red-400 transition-colors"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  )
}

export default Layout
