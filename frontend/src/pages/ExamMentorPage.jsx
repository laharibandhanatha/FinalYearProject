import React, { useState } from 'react';
import Layout from '../components/Layout';
import { ShieldAlert, BookOpen, CheckSquare, Upload, Users, Search, Edit3, CheckCircle, XCircle, Code, ListPlus, Camera } from 'lucide-react';
import { io } from 'socket.io-client';

const ExamMentorPage = () => {
    const [activeTab, setActiveTab] = useState('prepare'); // prepare, review, assign, monitor, evaluate

    const [customQuestions, setCustomQuestions] = useState([]);

    // New state to manage form fields
    const [qType, setQType] = useState('MCQ');
    const [mcqOptions, setMcqOptions] = useState({ A: '', B: '', C: '', D: '' });
    const [correctAnswer, setCorrectAnswer] = useState('A');

    const [aiQuestions, setAiQuestions] = useState([]);

    const [students, setStudents] = useState([]);

    // Live Socket State
    const [liveStreams, setLiveStreams] = useState({});
    const socketRef = React.useRef(null);

    React.useEffect(() => {
        fetchResults(); // load submitted exams
    }, []);

    const fetchResults = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:5000/api/exam/results?role=mentor', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setStudents(data);
            }
        } catch (err) {
            console.error("Failed to load results:", err);
        }
    };

    React.useEffect(() => {
        // Connect mentor to receive streams
        socketRef.current = io('http://localhost:5000');
        socketRef.current.on('proctor_frame', (data) => {
            setLiveStreams(prev => ({
                ...prev,
                [data.studentId || data.studentName]: data.frame
            }));
        });

        return () => {
            if (socketRef.current) socketRef.current.disconnect();
        };
    }, []);

    const addCustomQuestion = async (e) => {
        e.preventDefault();
        const form = e.target;

        const newQuestion = {
            skill: form.skill.value,
            title: form.title.value,
            type: qType,
            status: 'approved' // custom questions auto-approved
        };

        if (qType === 'MCQ') {
            newQuestion.options = { ...mcqOptions };
            newQuestion.correct_answer = correctAnswer;
        }

        try {
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:5000/api/exam/questions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(newQuestion)
            });
            if (res.ok) {
                const q = await res.json();
                setCustomQuestions([...customQuestions, q]);
                form.reset();
                setMcqOptions({ A: '', B: '', C: '', D: '' });
                setCorrectAnswer('A');
                alert("Question added correctly.");
            }
        } catch (err) {
            console.error("Failed adding custom question", err);
        }
    };

    const finalizeAutoScore = async (resultId) => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`http://localhost:5000/api/exam/evaluate/${resultId}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ feedback: 'Auto-score finalized automatically.' })
            });
            if (res.ok) fetchResults();
        } catch (err) {
            console.error(err);
        }
    };

    const handleApproveAi = (id) => {
        setAiQuestions(aiQuestions.map(q => q.id === id ? { ...q, status: 'approved' } : q));
    };
    const handleRejectAi = (id) => {
        setAiQuestions(aiQuestions.map(q => q.id === id ? { ...q, status: 'rejected' } : q));
    };

    return (
        <Layout>
            <div className="max-w-7xl mx-auto p-6 mt-4 min-h-screen text-gray-200">
                <h1 className="text-3xl font-bold mb-8 text-white flex items-center">
                    <BookOpen className="w-8 h-8 mr-3 text-primary-400" /> Exam Management Center
                </h1>

                {/* Navigation Tabs */}
                <div className="flex border-b mb-8 space-x-2 md:space-x-8 overflow-x-auto">
                    {[
                        { id: 'prepare', icon: Upload, label: 'Upload Questions' },
                        { id: 'review', icon: ListPlus, label: 'Review AI Qs' },
                        { id: 'assign', icon: Users, label: 'Assign Exams' },
                        { id: 'monitor', icon: ShieldAlert, label: 'Live Monitor' },
                        { id: 'evaluate', icon: CheckSquare, label: 'Evaluate & Grade' }
                    ].map((tab) => {
                        const Icon = tab.icon;
                        return (
                            <button
                                key={tab.id}
                                className={`pb-4 px-2 font-bold border-b-2 flex items-center whitespace-nowrap transition-colors ${activeTab === tab.id
                                    ? 'border-primary-400 text-primary-400'
                                    : 'border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-600'
                                    }`}
                                onClick={() => setActiveTab(tab.id)}
                            >
                                <Icon className="w-5 h-5 mr-2" /> {tab.label}
                            </button>
                        )
                    })}
                </div>

                {activeTab === 'prepare' && (
                    <div className="bg-gray-900 p-8 rounded-xl shadow-sm border border-gray-800">
                        <h2 className="text-xl font-bold mb-6 text-white">Upload Custom Questions</h2>
                        <p className="text-gray-400 mb-6">Manually inject problem statements tailored to specific skills into the exam generator pool.</p>

                        <form onSubmit={addCustomQuestion} className="bg-gray-800 p-6 rounded-lg border border-gray-700 space-y-4 mb-8">
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                <input
                                    type="text" name="skill" required placeholder="Target Skill e.g. Node.js"
                                    className="border border-gray-700 p-3 rounded focus:ring-2 focus:ring-primary-500 bg-gray-900 text-white placeholder-gray-500"
                                />
                                <input
                                    type="text" name="title" required placeholder="Question Title / Prompt"
                                    className="md:col-span-2 border border-gray-700 p-3 rounded focus:ring-2 focus:ring-primary-500 bg-gray-900 text-white placeholder-gray-500"
                                />
                                <select
                                    name="type"
                                    value={qType}
                                    onChange={(e) => setQType(e.target.value)}
                                    className="border border-gray-700 p-3 rounded focus:ring-2 focus:ring-primary-500 bg-gray-900 text-white shadow-sm"
                                >
                                    <option value="MCQ">Multiple Choice</option>
                                    <option value="Short Answer">Short Answer</option>
                                    <option value="Coding">Coding Problem</option>
                                </select>
                            </div>

                            {qType === 'MCQ' && (
                                <div className="mt-4 p-4 border border-purple-500/30 bg-purple-900/20 rounded-lg">
                                    <h4 className="text-sm font-bold text-gray-200 mb-3">Define MCQ Options & Correct Answer</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {['A', 'B', 'C', 'D'].map((opt) => (
                                            <div key={opt} className="flex items-center gap-2">
                                                <span className="font-bold text-gray-300 w-6">{opt}.</span>
                                                <input
                                                    type="text"
                                                    required
                                                    placeholder={`Option ${opt}`}
                                                    value={mcqOptions[opt]}
                                                    onChange={e => setMcqOptions({ ...mcqOptions, [opt]: e.target.value })}
                                                    className="border border-gray-700 p-2 rounded focus:ring-2 focus:ring-primary-500 flex-1 bg-gray-900 text-white text-sm placeholder-gray-500"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                    <div className="mt-4 flex items-center gap-4">
                                        <label className="font-bold text-sm text-gray-300">Correct Answer:</label>
                                        <div className="flex gap-4">
                                            {['A', 'B', 'C', 'D'].map((opt) => (
                                                <label key={opt} className="flex items-center cursor-pointer">
                                                    <input
                                                        type="radio"
                                                        name="correct"
                                                        value={opt}
                                                        checked={correctAnswer === opt}
                                                        onChange={() => setCorrectAnswer(opt)}
                                                        className="mr-1 text-primary-500 focus:ring-primary-500 bg-gray-900 border-gray-700"
                                                    />
                                                    <span className="font-bold text-gray-300">{opt}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}

                            <button className="bg-primary-600 text-white px-8 py-3 rounded-lg font-bold shadow hover:bg-primary-500 transition">
                                Add to Database
                            </button>
                        </form>

                        <div>
                            <h3 className="font-semibold text-gray-300 mb-4 border-b border-gray-700 pb-2 flex items-center uppercase tracking-wider text-sm">
                                Custom Question Bank ({customQuestions.length})
                            </h3>
                            <ul className="space-y-3">
                                {customQuestions.map((q) => (
                                    <li key={q.id} className="bg-gray-800 p-4 border border-gray-700 rounded-lg shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                                        <div className="flex flex-col">
                                            <span className="font-bold text-white">{q.title}</span>
                                            <span className="text-sm font-medium text-gray-400">Skill: {q.skill}</span>
                                        </div>
                                        <span className="bg-purple-900/50 text-primary-300 border border-purple-500/30 text-xs px-3 py-1 rounded-full font-bold self-start md:self-auto">{q.type}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                )}

                {activeTab === 'review' && (
                    <div className="bg-gray-900 p-8 rounded-xl shadow border border-gray-800">
                        <h2 className="text-xl font-bold mb-4 text-white">Review AI-Generated Questions</h2>
                        <p className="text-gray-400 mb-6">Inspect, approve, edit, or reject the dynamic coding questions generated by the AI engine.</p>

                        <div className="grid grid-cols-1 gap-4 mt-6">
                            {aiQuestions.map((q) => (
                                <div key={q.id} className="border border-gray-800 rounded-xl p-5 flex flex-col md:flex-row justify-between items-start md:items-center transition hover:shadow-md hover:border-gray-700">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-2">
                                            <span className="bg-purple-900/40 text-primary-400 font-bold px-2 py-0.5 rounded text-xs border border-purple-500/30">AI DRAFT</span>
                                            <h3 className="font-bold text-lg text-gray-200">{q.title}</h3>
                                        </div>
                                        <p className="text-sm text-gray-500 font-medium">Target Skill: {q.skill} | Configured Test Cases: {q.testCases}</p>
                                    </div>

                                    <div className="mt-4 md:mt-0 flex items-center gap-3">
                                        {q.status === 'pending' ? (
                                            <>
                                                <button className="flex items-center text-sm font-bold text-gray-400 hover:text-primary-400 bg-gray-800 hover:bg-gray-700 px-3 py-2 rounded border border-gray-700 transition">
                                                    <Edit3 className="w-4 h-4 mr-1" /> Edit
                                                </button>
                                                <button onClick={() => handleApproveAi(q.id)} className="flex items-center text-sm font-bold text-green-400 hover:text-white bg-green-900/20 hover:bg-green-600 px-3 py-2 rounded border border-green-800 transition">
                                                    <CheckCircle className="w-4 h-4 mr-1" /> Approve
                                                </button>
                                                <button onClick={() => handleRejectAi(q.id)} className="flex items-center text-sm font-bold text-red-400 hover:text-white bg-red-900/20 hover:bg-red-600 px-3 py-2 rounded border border-red-800 transition">
                                                    <XCircle className="w-4 h-4 mr-1" /> Reject
                                                </button>
                                            </>
                                        ) : (
                                            <span className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider ${q.status === 'approved' ? 'bg-green-900/30 text-green-400 border border-green-800' : 'bg-red-900/30 text-red-400 border border-red-800'}`}>
                                                {q.status}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {activeTab === 'assign' && (
                    <div className="bg-gray-900 p-8 rounded-xl shadow border border-gray-800">
                        <h2 className="text-xl font-bold mb-4 text-white">Assign Targeted Exams</h2>
                        <p className="text-gray-400 mb-6">Map specific students to required skill evaluations. AI will provision the test environment accordingly.</p>

                        <div className="flex bg-gray-800 border border-gray-700 p-3 rounded-lg max-w-md mb-8 focus-within:ring-2 ring-primary-500 focus-within:bg-gray-900 transition">
                            <Search className="w-5 h-5 text-gray-400 mr-2" />
                            <input type="text" placeholder="Search student roster..." className="bg-transparent outline-none w-full font-medium text-white placeholder-gray-500" />
                        </div>

                        <div className="overflow-x-auto border border-gray-800 rounded-lg">
                            <table className="w-full text-left bg-gray-900">
                                <thead className="bg-gray-800 border-b border-gray-700 text-gray-400">
                                    <tr>
                                        <th className="py-4 px-6 font-bold uppercase text-xs tracking-wider">Student Profile</th>
                                        <th className="py-4 px-6 font-bold uppercase text-xs tracking-wider">Target Exam Skill</th>
                                        <th className="py-4 px-6 font-bold uppercase text-xs tracking-wider">Date/Duration</th>
                                        <th className="py-4 px-6 font-bold uppercase text-xs tracking-wider">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-800">
                                    {students.filter(s => s.status === 'In Progress' || s.status === 'Submitted').map(student => (
                                        <tr key={student.id} className="hover:bg-gray-800 transition">
                                            <td className="py-4 px-6 font-bold text-white">{student.user_name}</td>
                                            <td className="py-4 px-6">
                                                <span className="bg-purple-900/30 text-primary-400 px-3 py-1 rounded-full font-bold uppercase text-xs border border-purple-500/30">
                                                    {student.skill}
                                                </span>
                                            </td>
                                            <td className="py-4 px-6 text-sm text-gray-400">Active Test</td>
                                            <td className="py-4 px-6">
                                                <button className="bg-primary-600 text-white font-bold px-4 py-2 rounded-lg text-sm hover:bg-primary-500 shadow-md">Modify Session</button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {activeTab === 'monitor' && (
                    <div className="space-y-6">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-xl font-bold text-white">Live Exam Monitoring Hub</h2>
                            <div className="bg-red-900/40 text-red-500 px-4 py-2 rounded-lg font-bold flex items-center shadow-sm border border-red-500/30">
                                <div className="w-3 h-3 bg-red-500 rounded-full mr-2 animate-pulse" /> REC Active Session
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {students.filter(s => s.status === 'In Progress').map(student => (
                                <div key={student.id} className="bg-gray-900 p-0 rounded-xl border border-gray-800 shadow-sm relative overflow-hidden flex flex-col">
                                    {student.proctoring_flags > 0 && (
                                        <div className="absolute top-0 right-0 bg-red-600/90 text-white text-xs px-3 py-1 font-bold rounded-bl uppercase z-10 shadow-md">
                                            {student.proctoring_flags} ALERT{student.proctoring_flags > 1 ? 'S' : ''}
                                        </div>
                                    )}

                                    <div className="p-4 border-b border-gray-800 bg-gray-950">
                                        <h3 className="font-bold text-lg text-white">{student.user_name}</h3>
                                        <p className="text-sm font-medium text-gray-400">{student.skill}</p>
                                    </div>

                                    <div className="bg-black h-48 flex flex-col items-center justify-center text-gray-500 text-xs relative overflow-hidden">
                                        {liveStreams[student.user_id] || liveStreams[student.user_name] ? (
                                            <img
                                                src={liveStreams[student.user_id] || liveStreams[student.user_name]}
                                                alt={`Stream ${student.user_name}`}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <>
                                                <Camera className="w-8 h-8 opacity-20 mb-2" />
                                                [Waiting for Stream Feed]
                                            </>
                                        )}
                                        <div className="absolute bottom-2 left-2 flex items-center gap-2">
                                            <span className="bg-black/70 text-white px-2 py-0.5 rounded shadow text-[10px] uppercase font-bold tracking-wider">Live</span>
                                        </div>
                                    </div>

                                    <div className="p-4 bg-gray-900">
                                        {student.proctoring_flags > 3 ? (
                                            <div className="border border-red-800/50 text-red-400 text-xs p-3 bg-red-900/20 rounded-lg shadow-sm">
                                                <strong className="block mb-1 text-red-500 border-b border-red-800/50 pb-1">CRITICAL INCIDENT</strong>
                                                Suspicious activity detected. Multiple faces or extended gaze off-screen.
                                            </div>
                                        ) : student.proctoring_flags > 0 ? (
                                            <div className="border border-orange-800/50 text-orange-400 text-xs p-3 bg-orange-900/20 rounded-lg shadow-sm">
                                                <strong className="block mb-1 text-orange-500">WARNING</strong> Look away detected.
                                            </div>
                                        ) : (
                                            <div className="border border-green-800/50 text-green-400 text-xs p-3 bg-green-900/20 rounded-lg shadow-sm flex items-center">
                                                <CheckCircle className="w-4 h-4 mr-2" /> Continuous monitoring verified. Good standing.
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {activeTab === 'evaluate' && (
                    <div className="bg-gray-900 p-8 rounded-xl shadow border border-gray-800">
                        <h2 className="text-xl font-bold mb-4 text-white">Final Evaluation & Override</h2>
                        <p className="text-gray-400 mb-8">Review auto-graded submissions, check incident logs, and manually approve or override final scores.</p>

                        <div className="space-y-6">
                            {students.filter(s => s.status === 'Submitted').map(student => (
                                <div key={student.id} className="border border-gray-800 bg-gray-950 p-6 rounded-xl flex flex-col lg:flex-row justify-between lg:items-center gap-6 shadow-sm hover:shadow-md hover:border-gray-700 transition">
                                    <div className="flex-1">
                                        <h3 className="font-bold text-xl text-white">{student.user_name}</h3>
                                        <div className="flex gap-4 mt-2 text-sm">
                                            <span className="text-gray-400 font-medium">Exam: {student.skill}</span>
                                            <span className="text-gray-600">|</span>
                                            <span className="text-red-400 font-bold">{student.proctoring_flags} Flags Recorded</span>
                                        </div>
                                    </div>

                                    <div className="bg-gray-900 border border-gray-800 rounded-lg p-3 lg:min-w-[200px] flex items-center gap-3">
                                        <div className="flex-1">
                                            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">AI Assessed Score</p>
                                            <p className="text-lg font-bold text-white">{student.score || 0}</p>
                                        </div>
                                    </div>

                                    <div className="flex lg:flex-col gap-3">
                                        <button className="flex-1 bg-gray-800 text-white px-5 py-2.5 rounded-lg text-sm font-bold shadow-sm hover:bg-gray-700 border border-gray-700 transition flex items-center justify-center">
                                            <Edit3 className="w-4 h-4 mr-2" /> Deep Review & Override
                                        </button>
                                        <button onClick={() => finalizeAutoScore(student.id)} className="flex-1 bg-green-900/30 text-green-400 border border-green-800/50 px-5 py-2.5 rounded-lg text-sm font-bold shadow-sm hover:bg-green-900/50 transition">
                                            Finalize Auto-Score
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

            </div>
        </Layout>
    );
};

export default ExamMentorPage;
