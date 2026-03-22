import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import toast from 'react-hot-toast'
import { UserPlus, CheckCircle2, XCircle, Mail, ArrowRight } from 'lucide-react'
import { api } from '../services/api'

const PASSWORD_RULES = [
  { label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { label: 'One uppercase letter (A-Z)', test: (p) => /[A-Z]/.test(p) },
  { label: 'One lowercase letter (a-z)', test: (p) => /[a-z]/.test(p) },
  { label: 'One number (0-9)', test: (p) => /\d/.test(p) },
  { label: 'One special character (!@#$%...)', test: (p) => /[!@#$%^&*(),.?":{}|<>\-_=+[\]\\/;'`~]/.test(p) },
]

const Register = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    role: 'student'
  })
  const [loading, setLoading] = useState(false)
  const [showPasswordHints, setShowPasswordHints] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const { register } = useAuth()
  const navigate = useNavigate()

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const passwordRulesStatus = PASSWORD_RULES.map(rule => ({
    ...rule,
    passed: rule.test(formData.password)
  }))

  const allRulesPassed = passwordRulesStatus.every(r => r.passed)

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!allRulesPassed) {
      toast.error('Password does not meet the requirements.')
      setShowPasswordHints(true)
      return
    }

    if (!formData.email.toLowerCase().endsWith('@srit.ac.in')) {
      toast.error('Only @srit.ac.in email addresses are allowed for registration.')
      return
    }

    setLoading(true)
    try {
      const response = await api.post('/auth/register', formData)
      if (response.data.approval_status === 'pending') {
        setSubmitted(true)
        toast.success('Registration submitted! Please wait for mentor approval.')
      }
    } catch (error) {
      const errorMsg = error.response?.data?.error || 'Registration failed'
      toast.error(errorMsg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#fdfbf7] via-[#faf6ed] to-[#fdfbf7] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-[#b56f37] to-[#d98b45] rounded-2xl shadow-lg mb-4">
            <UserPlus className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-3xl font-bold text-[#563420] mb-2">
            {submitted ? 'Registration Submitted' : 'Create your account'}
          </h2>
          <p className="text-[#8b6f47]">
            {submitted 
              ? 'Your account is pending approval from a mentor' 
              : 'Join SKILLCREW to find your perfect team'}
          </p>
        </div>

        <div className="card">
          {!submitted ? (
            <form className="space-y-5" onSubmit={handleSubmit}>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="first_name" className="block text-sm font-medium text-[#6f563a] mb-1.5">
                    First Name
                  </label>
                  <input
                    id="first_name"
                    name="first_name"
                    type="text"
                    required
                    className="input"
                    placeholder="John"
                    value={formData.first_name}
                    onChange={handleChange}
                  />
                </div>
                <div>
                  <label htmlFor="last_name" className="block text-sm font-medium text-[#6f563a] mb-1.5">
                    Last Name
                  </label>
                  <input
                    id="last_name"
                    name="last_name"
                    type="text"
                    required
                    className="input"
                    placeholder="Doe"
                    value={formData.last_name}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-[#6f563a] mb-1.5">
                  Email <span className="text-xs text-[#b56f37]">(@srit.ac.in only)</span>
                </label>
                <div className="relative">
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    className="input pl-10"
                    placeholder="you@srit.ac.in"
                    value={formData.email}
                    onChange={handleChange}
                  />
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#a88a58]" />
                </div>
                {formData.email && !formData.email.toLowerCase().endsWith('@srit.ac.in') && (
                  <p className="text-xs text-red-500 mt-1">Only @srit.ac.in email addresses are allowed</p>
                )}
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-[#6f563a] mb-1.5">
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  className="input"
                  placeholder="Create a strong password"
                  value={formData.password}
                  onChange={handleChange}
                  onFocus={() => setShowPasswordHints(true)}
                />
                {showPasswordHints && formData.password.length > 0 && (
                  <ul className="mt-2 space-y-1">
                    {passwordRulesStatus.map((rule, i) => (
                      <li
                        key={i}
                        className={`flex items-center gap-1.5 text-xs font-medium ${
                          rule.passed ? 'text-[#16a34a]' : 'text-red-500'
                        }`}
                      >
                        {rule.passed
                          ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          : <XCircle className="w-3.5 h-3.5 shrink-0" />
                        }
                        {rule.label}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <label htmlFor="role" className="block text-sm font-medium text-[#6f563a] mb-1.5">
                  Role
                </label>
                <select
                  id="role"
                  name="role"
                  className="input"
                  value={formData.role}
                  onChange={handleChange}
                >
                  <option value="student">Student</option>
                  <option value="mentor">Mentor</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={loading || !formData.email.toLowerCase().endsWith('@srit.ac.in')}
                className="btn btn-primary w-full py-2.5 flex items-center justify-center"
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Registering...
                  </span>
                ) : (
                  <span className="flex items-center">
                    Register <ArrowRight className="w-4 h-4 ml-2" />
                  </span>
                )}
              </button>

              <div className="text-center pt-2">
                <Link
                  to="/login"
                  className="text-sm text-[#b56f37] hover:text-[#8f562d] font-medium transition-colors"
                >
                  Already have an account? <span className="underline">Sign in</span>
                </Link>
              </div>
            </form>
          ) : (
            <div className="text-center py-8">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-[#faecd8] rounded-full mb-4">
                <Mail className="w-10 h-10 text-[#b56f37]" />
              </div>
              <h3 className="text-xl font-semibold text-[#563420] mb-2">
                Registration Submitted!
              </h3>
              <p className="text-[#8b6f47] mb-6">
                Your account is pending approval from a mentor.<br />
                You'll be able to login once your account is approved.
              </p>
              <Link
                to="/login"
                className="btn btn-primary"
              >
                Go to Login
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Register