import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Mail, MessageSquare, CheckSquare, FolderKanban } from 'lucide-react'
import { api } from '../services/api'
import { formatTimestamp } from '../utils/time'

const TYPE_CONFIG = {
  all: { label: 'All' },
  message: { label: 'Messages', icon: MessageSquare },
  task: { label: 'Tasks', icon: CheckSquare },
  project: { label: 'Projects', icon: FolderKanban }
}

const NotificationDropdown = ({ unreadCount = 0 }) => {
  const [open, setOpen] = useState(false)
  const [activeType, setActiveType] = useState('all')
  const navigate = useNavigate()
  const containerRef = useRef(null)
  const queryClient = useQueryClient()

  const { data: notificationsData = [], isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await api.get('/notifications')
      return res.data.notifications || []
    },
    enabled: open // only fetch when dropdown is open
  })

  const markAsReadMutation = useMutation({
    mutationFn: async (msgId) => {
      await api.put(`/messages/${msgId}/read`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['messages-unread'])
      queryClient.invalidateQueries(['notifications'])
    }
  })

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!open) return
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  const handleToggle = () => {
    setOpen((prev) => !prev)
  }

  const handleNavigate = (notification) => {
    // Mark as read when clicked
    if (notification.id) {
      markAsReadMutation.mutate(notification.id)
    }

    const type = (notification.type || 'message').toLowerCase()

    if (type === 'message') {
      if (notification.sender_id) {
        navigate(`/messages?with=${notification.sender_id}`)
      } else {
        navigate('/messages')
      }
    } else if (type === 'task') {
      const task = notification.meta?.task
      if (task?.team_id) {
        navigate(`/team/${task.team_id}`)
      }
    } else if (type === 'project') {
      const project = notification.meta?.project
      if (project?.id) {
        navigate(`/project/${project.id}/workspace`)
      }
    }

    setOpen(false)
  }

  const filteredNotifications =
    activeType === 'all'
      ? notificationsData
      : notificationsData.filter((n) => (n.type || 'message').toLowerCase() === activeType)

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={handleToggle}
        className="relative flex items-center p-2 text-cream-300 hover:text-primary-500 rounded-lg hover:bg-brown-700"
        title="Messages & Notifications"
      >
        <Mail className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-brown-800 border border-brown-600 rounded-lg shadow-lg z-50">
          <div className="px-4 py-3 border-b border-brown-600">
            <p className="text-sm font-semibold text-cream-100">Notifications</p>
            <div className="mt-2 flex gap-2">
              {['all', 'message', 'task', 'project'].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setActiveType(type)}
                  className={`px-2 py-1 rounded-full text-xs font-medium ${
                    activeType === type
                      ? 'bg-primary-600 text-white'
                      : 'bg-brown-700 text-cream-300 hover:bg-brown-600'
                  }`}
                >
                  {TYPE_CONFIG[type].label}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto">
            {isLoading ? (
              <div className="px-4 py-3 text-sm text-cream-400">Loading...</div>
            ) : filteredNotifications.length === 0 ? (
              <div className="px-4 py-6 text-sm text-cream-400 text-center">
                No notifications yet.
              </div>
            ) : (
              filteredNotifications.map((n) => {
                const type = (n.type || 'message').toLowerCase()
                const typeConfig = TYPE_CONFIG[type] || TYPE_CONFIG.message
                const TypeIcon = typeConfig.icon || MessageSquare

                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleNavigate(n)}
                    className="w-full px-4 py-3 text-left hover:bg-brown-700 border-b border-brown-600 last:border-b-0"
                  >
                    <div className="flex items-start gap-2">
                      <span className="mt-0.5">
                        <TypeIcon className="w-4 h-4 text-primary-500" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold uppercase tracking-wide text-cream-400">
                            {typeConfig.label}
                          </span>
                          <span className="text-[11px] text-cream-500">
                            {formatTimestamp(n.created_at)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-sm text-cream-100 truncate">
                          {n.content}
                        </p>
                      </div>
                    </div>
                  </button>
                )
              })
            )}
          </div>

          <div className="px-4 py-2 border-t border-brown-600">
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                navigate('/messages')
              }}
              className="w-full text-xs text-primary-500 hover:text-primary-400 font-medium text-center"
            >
              View all messages
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default NotificationDropdown

