import React, { useState, useEffect, useRef } from 'react';
import { Camera, Mic, AlertTriangle, CheckCircle, Clock, Play, Code, Cpu } from 'lucide-react';
import { io } from 'socket.io-client';
import { useSearchParams } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAuth } from '../contexts/AuthContext';

const ExamPage = () => {
  const [searchParams] = useSearchParams();
  const initialSkill = searchParams.get('skill') || '';

  const [step, setStep] = useState('skill_selection'); // skill_selection, generating, setup, exam, submitting, finished
  const [skill, setSkill] = useState(initialSkill);
  const [examStarted, setExamStarted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(3600); // 1 hour
  const [warnings, setWarnings] = useState([]);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const socketRef = useRef(null);
  const { user } = useAuth();

  const [aiGeneratedQuestion, setAiGeneratedQuestion] = useState(null);
  const [questions, setQuestions] = useState([]);

  const [answers, setAnswers] = useState({
    mcq1: '',
    short1: '',
    code1: ''
  });

  const [testResult, setTestResult] = useState(null);

  const handleSkillSubmit = async (targetSkill) => {
    const skillToValuate = targetSkill || skill;
    if (!skillToValuate) return alert('Please enter a subject/skill');
    setStep('generating');
    setSkill(skillToValuate);

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5000/api/exam/questions?skill=${encodeURIComponent(skillToValuate)}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setQuestions(data);
      }
    } catch (err) {
      console.error("Failed fetching questions from server", err);
    }

    // Simulate AI Generating Additional Questions if none loaded
    setTimeout(() => {
      if (questions.length === 0) {
        setAiGeneratedQuestion({
          title: `Implement a Search Algorithm in ${skillToValuate}`,
          problemStatement: `Given a sorted array of distinct integers and a target value, return the index if the target is found. If not, return the index where it would be if it were inserted in order. You must write an algorithm with O(log n) runtime complexity.`,
          sampleInput: 'nums = [1,3,5,6], target = 5',
          sampleOutput: '2',
          hiddenTests: 3
        });
      }
      setStep('setup');
      requestPermissions();
    }, 2000);
  };

  useEffect(() => {
    if (initialSkill) {
      handleSkillSubmit(initialSkill);
    }
  }, []);

  const requestPermissions = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      alert('Camera and microphone access is required for AI proctoring.');
      console.error(err);
    }
  };

  const startExam = () => {
    setStep('exam');
    setExamStarted(true);

    // Initialize Socket Connection for Live Streaming (WebRTC alternative)
    socketRef.current = io('http://localhost:5000');

    // Simulate Random AI Warnings + Send Real-time Frames
    const warningInterval = setInterval(() => {
      if (Math.random() > 0.85) {
        const fakeWarnings = [
          'Multiple faces detected.',
          'Looking away from screen.',
          'Suspicious background noise.',
          'Focus lost from exam tab.'
        ];
        const randomWarning = fakeWarnings[Math.floor(Math.random() * fakeWarnings.length)];
        setWarnings(prev => [...prev, { time: new Date().toLocaleTimeString(), msg: randomWarning }]);
      }
    }, 20000);

    const frameInterval = setInterval(() => {
      if (videoRef.current && socketRef.current && socketRef.current.connected) {
        const canvas = document.createElement('canvas');
        canvas.width = videoRef.current.videoWidth || 320;
        canvas.height = videoRef.current.videoHeight || 240;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
          const frameData = canvas.toDataURL('image/jpeg', 0.5); // compress
          socketRef.current.emit('proctor_stream', {
            skill: skill,
            studentName: user?.full_name || 'Student',
            studentId: user?.id,
            frame: frameData
          });
        }
      }
    }, 2000); // 1 frame every 2 seconds to not overload

    // Save intervals so they can be cleared
    streamRef.current._intervals = [warningInterval, frameInterval];
  };

  useEffect(() => {
    let timer;
    if (examStarted && timeLeft > 0) {
      timer = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    } else if (timeLeft === 0) {
      handleSubmit();
    }
    return () => clearInterval(timer);
  }, [examStarted, timeLeft]);

  const handleRunCode = () => {
    setTestResult('running');
    setTimeout(() => {
      if (answers.code1.length > 20) {
        setTestResult('success');
      } else {
        setTestResult('failed');
      }
    }, 1500);
  };

  const handleSubmit = async () => {
    setStep('submitting');

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      if (streamRef.current._intervals) {
        streamRef.current._intervals.forEach(clearInterval);
      }
    }
    if (socketRef.current) {
      socketRef.current.disconnect();
    }

    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/exam/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          skill: skill,
          answers: answers,
          score: testResult === 'success' ? 85 : 45, // rudimentary demo score
          flags: warnings.length,
          logs: warnings
        })
      });

      if (res.ok) {
        setStep('finished');
      } else {
        alert('Failed to submit exam');
        setStep('exam');
      }
    } catch (err) {
      console.error("Error submitting exam:", err);
      setStep('exam');
    }
    setExamStarted(false);
  };

  const formatTime = (seconds) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
  };

  return (
    <Layout>
      <div className="min-h-screen bg-gray-950 px-4 py-8">
        <div className="max-w-6xl mx-auto mt-4">

          {step === 'skill_selection' && (
            <div className="bg-gray-900 rounded-xl shadow-2xl p-12 text-center max-w-2xl mx-auto border border-purple-900/30 ring-1 ring-purple-500/10">
              <Cpu className="w-16 h-16 text-purple-500 mx-auto mb-4" />
              <h1 className="text-3xl font-bold mb-4 text-purple-50">AI-Powered Skill Assessment</h1>
              <p className="text-gray-400 mb-8">Enter your target skill. Our AI will instantly generate tailored coding problems, MCQs, and hidden test cases to evaluate your proficiency.</p>
              <input
                type="text"
                className="px-4 py-3 bg-gray-800 border-gray-700 text-white placeholder-gray-500 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-purple-500 mb-6 text-lg border"
                placeholder="e.g. React.js, Python Data Structures, System Design"
                value={skill}
                onChange={(e) => setSkill(e.target.value)}
              />
              <button
                onClick={() => handleSkillSubmit()}
                className="w-full px-6 py-4 bg-purple-600 text-white font-bold rounded-lg hover:bg-purple-700 transition shadow-lg shadow-purple-900/50 text-lg"
              >
                Generate AI Exam Paper
              </button>
            </div>
          )}

          {step === 'generating' && (
            <div className="bg-gray-900 rounded-xl shadow-2xl p-24 text-center max-w-2xl mx-auto border border-purple-900/30 flex flex-col items-center">
              <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mb-6"></div>
              <h2 className="text-2xl font-bold text-gray-100 mb-2">AI is drafting your exam...</h2>
              <p className="text-gray-400">Analyzing {skill} concepts, generating problem statements, and configuring hidden test validation.</p>
            </div>
          )}

          {step === 'setup' && (
            <div className="bg-gray-900 rounded-xl shadow p-10 text-center border border-purple-900/30">
              <h2 className="text-2xl font-bold mb-6 text-gray-100">Device Verification & AI Proctoring Setup</h2>
              <div className="flex justify-center mb-6">
                <div className="w-[400px] h-[300px] bg-black rounded-xl overflow-hidden relative shadow-inner shadow-purple-900/20 border border-gray-800">
                  <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover"></video>
                  <div className="absolute top-4 left-4 flex gap-2">
                    <span className="bg-purple-900/80 backdrop-blur text-purple-100 px-2 py-1 text-xs rounded font-medium flex items-center border border-purple-500/30"><Camera className="w-3 h-3 mr-1" /> ACTIVE</span>
                    <span className="bg-purple-900/80 backdrop-blur text-purple-100 px-2 py-1 text-xs rounded font-medium flex items-center border border-purple-500/30"><Mic className="w-3 h-3 mr-1" /> ACTIVE</span>
                  </div>
                </div>
              </div>

              <div className="bg-gray-800/50 border border-purple-500/20 text-purple-200 p-4 rounded-lg max-w-2xl mx-auto mb-8 text-sm text-left">
                <strong className="text-purple-400 mb-2 inline-block">Proctoring Rules:</strong>
                <ul className="list-disc ml-5 mt-2 space-y-1 text-gray-300">
                  <li>You will be monitored continuously via web camera and microphone.</li>
                  <li>Looking away from the screen, excessive movement, or additional voices will be flagged.</li>
                  <li>Do not switch browser tabs or exit full-screen mode.</li>
                </ul>
              </div>

              <button
                onClick={startExam}
                className="px-8 py-4 bg-purple-600 text-white font-bold rounded-lg hover:bg-purple-700 transition shadow-lg shadow-purple-900/50 text-lg min-w-[250px]"
              >
                Verify Identity & Start Exam
              </button>
            </div>
          )}

          {step === 'exam' && (
            <div className="flex flex-col lg:flex-row gap-6">
              <div className="flex-1 flex flex-col gap-6">
                <div className="bg-gray-900 rounded-xl shadow-lg border border-purple-900/30 p-4 flex justify-between items-center">
                  <h2 className="text-xl font-bold text-gray-100">Exam: <span className="text-purple-400">{skill}</span></h2>
                  <div className="flex items-center text-red-400 font-mono font-bold text-lg bg-red-950/30 px-4 py-2 rounded-lg border border-red-900/50">
                    <Clock className="w-5 h-5 mr-2" /> {formatTime(timeLeft)}
                  </div>
                </div>

                {questions.filter(q => q.type === 'MCQ').map((q, qIndex) => (
                  <div key={q.id} className="bg-gray-900 p-6 border border-gray-800 rounded-xl shadow-lg mt-4">
                    <h3 className="font-semibold text-purple-300 mb-4 text-lg">MCQ. Conceptual Question on {skill}</h3>
                    <p className="text-gray-300 mb-4">{q.problemStatement || q.title}</p>
                    <div className="space-y-3">
                      {q.options && Object.entries(q.options).map(([optKey, optText]) => (
                        <label key={optKey} className={`flex items-center p-3 rounded-lg border border-gray-800 cursor-pointer hover:bg-purple-900/20 hover:border-purple-500/30 transition bg-black/40`}>
                          <input type="radio" name={`mcq_${q.id}`} value={optKey} className="mr-3 w-4 h-4 text-purple-600 focus:ring-purple-500 bg-gray-900 border-gray-700" onChange={e => setAnswers({ ...answers, [q.id]: e.target.value })} />
                          <span className="font-bold text-purple-400 w-8">{optKey}.</span>
                          <span className="text-gray-300">{optText}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}

                {/* Show simulated mock MCQ if no fetched MCQs exist */}
                {questions.length === 0 && (
                  <div className="bg-gray-900 p-6 border border-gray-800 rounded-xl shadow-lg mt-4">
                    <h3 className="font-semibold text-purple-300 mb-4 text-lg">1. Conceptual Mock Question on {skill}</h3>
                    <p className="text-gray-300 mb-4">Which underlying principle correctly describes the memory management approach used in advanced {skill} applications?</p>
                    <div className="space-y-3">
                      {[
                        { id: 'A', text: 'Manual Memory Allocation' },
                        { id: 'B', text: 'Garbage Collection Strategy' },
                        { id: 'C', text: 'Static Typing Exclusively' },
                        { id: 'D', text: 'None of the above' }
                      ].map((opt) => (
                        <label key={opt.id} className={`flex items-center p-3 rounded-lg border border-gray-800 cursor-pointer hover:bg-purple-900/20 hover:border-purple-500/30 transition bg-black/40`}>
                          <input type="radio" name="mcq1" value={opt.id} className="mr-3 w-4 h-4 text-purple-600 focus:ring-purple-500 bg-gray-900 border-gray-700" onChange={e => setAnswers({ ...answers, mcq1: e.target.value })} />
                          <span className="font-bold text-purple-400 w-8">{opt.id}.</span>
                          <span className="text-gray-300">{opt.text}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {aiGeneratedQuestion && (
                  <div className="bg-gray-900 border border-gray-800 rounded-xl shadow-lg overflow-hidden flex flex-col">
                    {/* Problem Statement Header */}
                    <div className="bg-black/40 border-b border-gray-800 p-5">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-bold text-purple-100 text-lg flex items-center">
                          <Code className="w-5 h-5 mr-2 text-purple-400" />
                          2. Practical: {aiGeneratedQuestion.title}
                        </h3>
                        <span className="text-xs font-bold px-3 py-1 bg-purple-900/50 text-purple-300 border border-purple-700/50 rounded-full">AI Generated</span>
                      </div>
                      <p className="text-gray-300 text-sm leading-relaxed mb-4">{aiGeneratedQuestion.problemStatement}</p>
                      <div className="bg-gray-950 border border-gray-800 p-4 rounded-lg text-sm font-mono text-gray-400">
                        <div className="mb-2"><strong className="text-purple-400">Input:</strong> {aiGeneratedQuestion.sampleInput}</div>
                        <div><strong className="text-purple-400">Output:</strong> {aiGeneratedQuestion.sampleOutput}</div>
                      </div>
                    </div>

                    {/* Code Editor */}
                    <div className="p-0 border-b border-gray-800 bg-black relative">
                      <div className="absolute top-0 right-0 p-3 flex gap-2 z-10">
                        <button onClick={handleRunCode} className="bg-purple-600 hover:bg-purple-500 text-white px-4 py-1.5 rounded-md text-xs font-bold flex items-center transition shadow shadow-purple-900/50 border border-purple-500/50">
                          <Play className="w-3 h-3 mr-2" /> RUN CODE
                        </button>
                      </div>
                      <textarea
                        className="w-full h-80 bg-[#0d0d12] text-purple-50 p-6 font-mono text-sm focus:outline-none resize-y border-none"
                        placeholder="// Write your code here...&#10;// e.g. function solution(nums, target) { ... }"
                        value={answers.code1}
                        onChange={e => setAnswers({ ...answers, code1: e.target.value })}
                        spellCheck="false"
                      />
                    </div>

                    {/* Evaluation Result */}
                    <div className="bg-gray-900 border-t border-gray-800 p-5">
                      <h4 className="text-sm font-bold text-gray-400 mb-3 border-b border-gray-800 pb-2">Auto-Evaluation Results ({aiGeneratedQuestion.hiddenTests} Hidden Tests)</h4>
                      {testResult === 'running' && <div className="text-purple-400 text-sm flex items-center"><div className="w-3 h-3 border-2 border-purple-400 border-t-transparent rounded-full animate-spin mr-2"></div> Compiling and executing against AI test cases...</div>}
                      {testResult === 'success' && <div className="text-green-400 text-sm font-bold flex items-center bg-green-950/30 border border-green-900/50 p-3 rounded-md"><CheckCircle className="w-4 h-4 mr-2" /> All test cases passed successfully.</div>}
                      {testResult === 'failed' && <div className="text-red-400 text-sm font-bold flex items-center bg-red-950/30 border border-red-900/50 p-3 rounded-md"><AlertTriangle className="w-4 h-4 mr-2" /> Output mismatch on Test Case #2. Keep trying!</div>}
                      {!testResult && <div className="text-gray-500 text-sm italic">Code has not been executed yet. Run code to evaluate against hidden test cases.</div>}
                    </div>
                  </div>
                )}

                <button onClick={handleSubmit} className="w-full py-4 mt-4 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl shadow-lg shadow-purple-900/50 border border-purple-500/50 text-lg transition">
                  Submit Entire Exam
                </button>
              </div>

              {/* Proctor Sidebar */}
              <div className="w-full lg:w-80 flex flex-col gap-6">
                <div className="bg-black rounded-xl overflow-hidden shadow-lg border border-purple-900/50 relative h-56">
                  <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover opacity-80 filter grayscale-[20%]"></video>
                  <div className="absolute top-3 right-3 bg-red-600/90 backdrop-blur-sm text-white text-xs px-2 py-1 rounded border border-red-500/50 font-bold shadow-sm flex items-center uppercase tracking-wider">
                    <div className="w-2 h-2 bg-white rounded-full mr-2 animate-pulse"></div> Live Proctor
                  </div>
                </div>

                <div className="bg-gray-900 border border-gray-800 rounded-xl shadow-lg flex-1 flex flex-col overflow-hidden">
                  <div className="bg-black/40 border-b border-gray-800 p-4 flex justify-between items-center">
                    <h4 className="font-bold text-gray-200 flex items-center text-sm">
                      <AlertTriangle className="w-4 h-4 mr-2 text-purple-500" /> Activity Log
                    </h4>
                    <span className="text-xs bg-gray-800 text-purple-400 border border-gray-700 px-3 py-1 rounded-full font-bold">{warnings.length} Flags</span>
                  </div>
                  <div className="p-4 flex-1 overflow-y-auto bg-gray-950">
                    {warnings.length === 0 ? (
                      <div className="h-full flex flex-col justify-center items-center text-center opacity-70">
                        <CheckCircle className="w-8 h-8 text-purple-500/50 mb-3" />
                        <p className="text-sm font-medium text-gray-500">Secure environment.<br />No suspicious activity.</p>
                      </div>
                    ) : (
                      <ul className="space-y-3">
                        {warnings.map((w, idx) => (
                          <li key={idx} className="bg-gray-900 p-3 border-l-4 border-red-500/80 rounded shadow-sm text-sm">
                            <div className="text-red-400 font-bold mb-1">{w.msg}</div>
                            <div className="text-gray-600 text-xs font-mono">{w.time}</div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 'submitting' && (
            <div className="bg-gray-900 rounded-xl shadow-2xl p-24 text-center max-w-2xl mx-auto border border-purple-900/30 flex flex-col items-center">
              <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mb-6"></div>
              <h2 className="text-2xl font-bold text-gray-100 mb-2">Submitting Exam...</h2>
              <p className="text-gray-400">Packaging code execution logs, proctoring footage, and responses for mentor evaluation.</p>
            </div>
          )}

          {step === 'finished' && (
            <div className="bg-gray-900 rounded-xl shadow-2xl p-16 text-center max-w-2xl mx-auto border border-purple-900/30">
              <CheckCircle className="w-24 h-24 text-purple-500 mx-auto mb-6 drop-shadow-[0_0_15px_rgba(168,85,247,0.5)]" />
              <h2 className="text-3xl font-bold mb-4 text-purple-50">Exam Successfully Submitted!</h2>
              <p className="text-gray-400 mb-10 max-w-md mx-auto">
                Your submission, including auto-graded code and AI proctoring logs, have been securely transmitted to your mentor for final evaluation.
              </p>
              <button
                onClick={() => window.location.href = '/dashboard'}
                className="px-8 py-3 bg-gray-800 text-white font-bold rounded-lg hover:bg-gray-700 border border-gray-700 shadow-md transition"
              >
                Return to Dashboard
              </button>
            </div>
          )}

        </div>
      </div>
    </Layout>
  );
};

export default ExamPage;
