import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate, useParams } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider, useSocket } from './context/SocketContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Send } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import LandingPage from './LandingPage';
import { 
  Users, LogOut, Home, TrendingUp, MessageSquare, Clock, 
  Send as SendIcon, Search, BarChart3, X, Zap, Hash, Loader, MapPin, Plus
} from 'lucide-react';

import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';


ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend);

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <div className="flex justify-center items-center h-screen"><div className="spinner"></div></div>;
  return isAuthenticated ? children : <Navigate to="/login" />;
};

// Navigation Component
const Navigation = () => {
  const { user, logout } = useAuth();
  const { connected } = useSocket();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-20 items-center">
          {/* Logo Section */}
          <div className="flex items-center gap-10">
            <Link to="/" className="flex items-center gap-2 text-2xl font-black text-indigo-600 tracking-tighter">
              <div className="bg-indigo-600 p-1.5 rounded-lg shadow-lg shadow-indigo-200">
                <Zap className="w-5 h-5 text-white fill-current" />
              </div>
              <span>POPL</span>
            </Link>
            
            {/* Desktop Links */}
            <div className="hidden md:flex items-center gap-1">
              <Link to="/home" className="flex items-center gap-2 px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-indigo-600 transition-all font-semibold">
                <Home size={18} /> <span>Home</span>
              </Link>
              <Link to="/trending" className="flex items-center gap-2 px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-indigo-600 transition-all font-semibold">
                <TrendingUp size={18} /> <span>Trending</span>
              </Link>
              {user?.role === 'admin' && (
                <Link to="/admin" className="flex items-center gap-2 px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-indigo-600 transition-all font-semibold">
                  <BarChart3 size={18} /> <span>Admin</span>
                </Link>
              )}
            </div>
          </div>

          {/* Right Section */}
          <div className="flex items-center gap-6">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-full border border-slate-200">
              <div className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`}></div>
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                {connected ? 'Live' : 'Offline'}
              </span>
            </div>
            
            <div className="flex items-center gap-4 pl-4 border-l border-slate-200">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold text-slate-900 leading-none">{user?.name}</p>
                <p className="text-[10px] text-indigo-500 font-black uppercase mt-1 tracking-tighter">Verified User</p>
              </div>
              <button 
                onClick={handleLogout} 
                className="p-2.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all active:scale-90"
              >
                <LogOut size={20} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};
// Login Page
const LoginPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const success = isLogin ? await login(email, password) : await register(name, email, password);
    setLoading(false);
    if (success) navigate('/home');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:20px_20px]">
      <div className="bg-white/80 backdrop-blur-xl border border-slate-200 max-w-md w-full p-10 rounded-[2.5rem] shadow-2xl shadow-indigo-100/50">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center bg-indigo-600 w-16 h-16 rounded-2xl shadow-xl shadow-indigo-200 mb-6 transform -rotate-6">
            <Zap className="w-8 h-8 text-white fill-current" />
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            {isLogin ? 'Welcome back' : 'Join the club'}
          </h1>
          <p className="text-slate-500 mt-2 font-medium">Connect instantly with like-minded people.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {!isLogin && (
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400 uppercase ml-2">Name</label>
              <input 
                type="text" value={name} onChange={(e) => setName(e.target.value)} 
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-300"
                placeholder="Full Name" required 
              />
            </div>
          )}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-400 uppercase ml-2">Email</label>
            <input 
              type="email" value={email} onChange={(e) => setEmail(e.target.value)} 
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-300"
              placeholder="name@email.com" required 
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-400 uppercase ml-2">Password</label>
            <input 
              type="password" value={password} onChange={(e) => setPassword(e.target.value)} 
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-300"
              placeholder="••••••••" required 
            />
          </div>
          
          <button 
            type="submit" 
            disabled={loading} 
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-2xl shadow-lg shadow-indigo-200 active:scale-95 transition-all flex items-center justify-center gap-2 mt-4"
          >
            {loading ? <Loader className="animate-spin" size={20} /> : (isLogin ? 'Sign In' : 'Create Account')}
          </button>
        </form>

        <div className="mt-8 pt-8 border-t border-slate-100 text-center">
          <button 
            onClick={() => setIsLogin(!isLogin)} 
            className="text-sm font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
          >
            {isLogin ? "Don't have an account? Create one" : 'Already have an account? Sign in'}
          </button>
        </div>
      </div>
    </div>
  );
};

// Home Page - Intent Creation & Matching
const HomePage = () => {
  const [intent, setIntent] = useState('');
  const [expiryMinutes, setExpiryMinutes] = useState(30);
  const [loading, setLoading] = useState(false);
  const [activeIntents, setActiveIntents] = useState([]);
  const [groups, setGroups] = useState([]);
  const [location, setLocation] = useState(null);
  const [locationName, setLocationName] = useState("");

  const { socket } = useSocket();
  const navigate = useNavigate();

  useEffect(() => {
    fetchActiveIntents();
    fetchGroups();
  }, []);

  useEffect(() => {
    if (!socket) return;

    socket.on('match_found', (data) => {
      console.log('Match found!', data);
      setTimeout(() => {
        fetchActiveIntents();
        fetchGroups();
      }, 1000);
    });

    socket.on('user_joined', (data) => {
      fetchGroups();
    });

    socket.on('group_expired', (data) => {
      toast.error(`Group "${data.groupName}" has expired`);
      fetchGroups();
    });

    return () => {
      socket.off('match_found');
      socket.off('user_joined');
      socket.off('group_expired');
    };
  }, [socket]);

  useEffect(() => {
    const interval = setInterval(() => {
      fetchGroups();
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchActiveIntents = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/intents/active`);
      if (response.data.success) setActiveIntents(response.data.intents);
    } catch (error) {
      console.error('Error fetching intents:', error);
    }
  };

  const getUserLocation = () => {
  if (!navigator.geolocation) {
    toast.error("Geolocation not supported");
    return;
  }

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      const { latitude, longitude } = position.coords;
      setLocation({ latitude, longitude });

      // Optional: convert to city name
      const res = await axios.get(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
      );

      setLocationName(res.data.city || res.data.locality || "Unknown");
      toast.success("Location detected");
    },
    () => {
      toast.error("Location permission denied");
    }
  );
};

  const fetchGroups = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/groups`);
      if (response.data.success) setGroups(response.data.groups.filter(g => g.userIsActive));
    } catch (error) {
      console.error('Error fetching groups:', error);
    }
  };

  const handleCreateIntent = async (e) => {
    e.preventDefault();
    if (!intent.trim()) return;
    
    setLoading(true);
    try {
      const response = await axios.post(`${API_URL}/api/intents`, { 
        rawIntent: intent,
        expiryMinutes: expiryMinutes,
        location : location
      });
      if (response.data.success) {
        toast.success(response.data.message);
        setIntent('');
        fetchActiveIntents();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error creating intent');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        
        {/* Header Section */}
        <header className="mb-10">
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
            Find your <span className="text-indigo-600">tribe.</span>
          </h1>
          <p className="text-slate-500 mt-2 text-lg">NLP - powered matchmaking for instant communities.</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Main Action Column */}
          <div className="lg:col-span-8 space-y-8">
            <section className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 md:p-8 transition-all hover:shadow-md">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-slate-800">Create New Intent</h2>
                <button
                  type="button"
                  onClick={getUserLocation}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                    locationName 
                    ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200' 
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <MapPin className="w-4 h-4" />
                  {locationName || "Add Location"}
                </button>
              </div>

              <form onSubmit={handleCreateIntent} className="space-y-6">
                <div className="relative group">
                  <textarea
                    value={intent}
                    onChange={(e) => setIntent(e.target.value)}
                    placeholder="E.g., 'Looking for a UI designer to jam on a fintech app' or 'LFG Valorant competitive silver rank'"
                    className="w-full min-h-[140px] p-5 rounded-2xl bg-slate-50 border-none ring-1 ring-slate-200 focus:ring-2 focus:ring-indigo-500 transition-all resize-none text-slate-700 placeholder:text-slate-400"
                    required
                  />
                  <div className="absolute bottom-4 right-4 opacity-40 group-focus-within:opacity-100 transition-opacity">
                    <Zap className="w-5 h-5 text-indigo-500" />
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-semibold text-slate-700">Duration</label>
                    <span className="text-xs text-slate-400">How long should your request stay active?</span>
                  </div>
                  
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[15, 30, 60, 120].map((minutes) => (
                      <button
                        key={minutes}
                        type="button"
                        onClick={() => setExpiryMinutes(minutes)}
                        className={`py-3 rounded-xl border transition-all text-sm font-medium ${
                          expiryMinutes === minutes
                            ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-200'
                            : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-300'
                        }`}
                      >
                        {minutes < 60 ? `${minutes}m` : `${minutes / 60}h`}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-4 p-3 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Custom</span>
                    <input
                      type="number"
                      min="15"
                      max="1440"
                      value={expiryMinutes}
                      onChange={(e) => setExpiryMinutes(parseInt(e.target.value) || 30)}
                      className="w-20 bg-transparent border-b border-slate-300 focus:border-indigo-500 outline-none text-center font-bold text-indigo-600"
                    />
                    <span className="text-xs text-slate-400 font-medium">minutes (max 24h)</span>
                  </div>
                </div>

                <button 
                  type="submit" 
                  disabled={loading || !intent.trim()} 
                  className="w-full bg-slate-900 hover:bg-black text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-3 transition-all disabled:opacity-50 disabled:cursor-not-allowed transform active:scale-[0.98]"
                >
                  {loading ? <Loader className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
                  <span>{loading ? 'Analyzing Intent...' : 'Launch Search'}</span>
                </button>
              </form>
            </section>

            {/* Active Intents Feed */}
            {activeIntents.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-[0.2em] ml-2">Active Pulsing Intents</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {activeIntents.map(intent => (
                    <div key={intent._id} className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm relative overflow-hidden group">
                      <div className="relative z-10">
                        <p className="text-slate-700 font-medium line-clamp-2 mb-3">{intent.rawIntent}</p>
                        <div className="flex flex-wrap gap-2 mb-4">
                          {intent.extractedTags.map(tag => (
                            <span key={tag} className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-1 rounded-md uppercase tracking-tight">#{tag}</span>
                          ))}
                        </div>
                        
                        <div className="flex items-center justify-between">
                          {intent.status === 'matched' ? (
                            <button 
                              onClick={() => navigate(`/group/${intent.matchedGroupId}`)}
                              className="text-indigo-600 text-xs font-bold flex items-center gap-1 hover:gap-2 transition-all"
                            >
                              Go to Group <ChevronRight className="w-3 h-3" />
                            </button>
                          ) : (
                            <div className="flex items-center gap-2 text-amber-500">
                              <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
                              <span className="text-[11px] font-bold uppercase">Searching...</span>
                            </div>
                          )}
                        </div>
                      </div>
                      {intent.status === 'matched' && (
                        <div className="absolute top-0 right-0 p-2">
                           <div className="bg-green-100 text-green-600 p-1 rounded-full"><Plus className="w-3 h-3 rotate-45" /></div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar: Communities */}
          <div className="lg:col-span-4">
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 sticky top-8">
              <div className="flex items-center gap-2 mb-6">
                <div className="p-2 bg-indigo-50 rounded-lg">
                  <Users className="w-5 h-5 text-indigo-600" />
                </div>
                <h2 className="text-xl font-bold text-slate-800 text-nowrap">Your Communities</h2>
              </div>

              <div className="space-y-4">
                {groups.length === 0 ? (
                  <div className="text-center py-12 px-4 border-2 border-dashed border-slate-100 rounded-2xl">
                    <MessageSquare className="w-10 h-10 text-slate-200 mx-auto mb-3" />
                    <p className="text-slate-400 text-sm">No active groups yet.<br/>Your matches will appear here.</p>
                  </div>
                ) : (
                  groups.map(group => (
                    <div
                      key={group._id}
                      onClick={() => navigate(`/group/${group._id}`)}
                      className="group p-4 rounded-2xl border border-slate-50 bg-slate-50 hover:bg-white hover:border-indigo-100 hover:shadow-lg hover:shadow-indigo-50/50 transition-all cursor-pointer"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-bold text-slate-800 group-hover:text-indigo-600 transition-colors">{group.name}</h3>
                        {group.unreadCount > 0 && (
                          <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full ring-4 ring-white">
                            {group.unreadCount}
                          </span>
                        )}
                      </div>
                      
                      <div className="flex items-center justify-between mt-4">
                        <div className="flex items-center gap-3 text-slate-500">
                          <div className="flex items-center gap-1">
                            <Users className="w-3 h-3" />
                            <span className="text-xs font-medium">{group.activeMemberCount}</span>
                          </div>
                          {group.timeRemaining > 0 && (
                            <div className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              <span className="text-xs font-medium">{Math.ceil(group.timeRemaining / 1000 / 60)}m left</span>
                            </div>
                          )}
                        </div>
                        <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded ${
                          group.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'
                        }`}>
                          {group.status}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
};

// Group Chat Page


const GroupChatPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const { socket, joinRoom, leaveRoom, sendMessage, sendTyping } = useSocket();

  const currentUser = JSON.parse(localStorage.getItem("user"));
  const currentUserId = currentUser?._id;

  const [group, setGroup] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [typing, setTyping] = useState([]);
  const [timeLeft, setTimeLeft] = useState(null);

  // Call states
  const [inCall, setInCall] = useState(false);
  const [callType, setCallType] = useState(null);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const peerConnection = useRef(null);

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  /* ---------------- INITIAL LOAD ---------------- */
  useEffect(() => {
    fetchGroupDetails();
    fetchMessages();
    joinRoom(id);
    return () => leaveRoom(id);
  }, [id]);

  /* ---------------- SOCKET LISTENERS ---------------- */
  useEffect(() => {
    if (!socket) return;

    socket.on("new_message", (message) => {
      setMessages((prev) => [...prev, message]);
      scrollToBottom();
    });

    socket.on("user_typing", (data) => {
      if (data.isTyping) {
        setTyping((prev) => [...prev, data.userName]);
      } else {
        setTyping((prev) =>
          prev.filter((name) => name !== data.userName)
        );
      }
    });

    // Receive call
    socket.on("call_user", async (data) => {
      await setupPeerConnection(data.type, true, data.offer);
    });

    socket.on("answer_call", async (data) => {
      await peerConnection.current.setRemoteDescription(data.answer);
    });

    socket.on("ice_candidate", async (data) => {
      await peerConnection.current.addIceCandidate(data.candidate);
    });

    socket.on("end_call", () => {
      endCall();
    });

    return () => {
      socket.off("new_message");
      socket.off("user_typing");
      socket.off("call_user");
      socket.off("answer_call");
      socket.off("ice_candidate");
      socket.off("end_call");
    };
  }, [socket]);

  /* ---------------- TIMER ---------------- */
  useEffect(() => {
    if (!group || group.status !== "active") return;

    const updateTimer = () => {
      const remaining = new Date(group.expiresAt).getTime() - Date.now();
      setTimeLeft(remaining > 0 ? remaining : 0);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [group]);

  /* ---------------- API ---------------- */
  const fetchGroupDetails = async () => {
    const res = await axios.get(`${API_URL}/api/groups/${id}`);
    if (res.data.success) setGroup(res.data.group);
  };

  const fetchMessages = async () => {
    const res = await axios.get(`${API_URL}/api/groups/${id}/messages`);
    if (res.data.success) {
      setMessages(res.data.messages);
      scrollToBottom();
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  /* ---------------- CHAT ---------------- */
  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    sendMessage(id, newMessage);
    setNewMessage("");
    sendTyping(id, false);
  };

  const handleTyping = (e) => {
    setNewMessage(e.target.value);
    sendTyping(id, true);

    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      sendTyping(id, false);
    }, 1000);
  };

  /* ---------------- CALL SETUP ---------------- */
  const setupPeerConnection = async (type, isReceiver, offer = null) => {
    setCallType(type);

    peerConnection.current = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
    });

    const stream = await navigator.mediaDevices.getUserMedia({
      video: type === "video",
      audio: true
    });

    localVideoRef.current.srcObject = stream;
    stream.getTracks().forEach((track) => {
      peerConnection.current.addTrack(track, stream);
    });

    peerConnection.current.ontrack = (event) => {
      remoteVideoRef.current.srcObject = event.streams[0];
    };

    peerConnection.current.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit("ice_candidate", {
          candidate: event.candidate,
          room: id
        });
      }
    };

    if (isReceiver) {
      await peerConnection.current.setRemoteDescription(offer);
      const answer = await peerConnection.current.createAnswer();
      await peerConnection.current.setLocalDescription(answer);
      socket.emit("answer_call", { room: id, answer });
    } else {
      const offer = await peerConnection.current.createOffer();
      await peerConnection.current.setLocalDescription(offer);
      socket.emit("call_user", { room: id, offer, type });
    }

    setInCall(true);
  };

  const startCall = async (type) => {
    await setupPeerConnection(type, false);
  };

  const endCall = () => {
    peerConnection.current?.close();
    peerConnection.current = null;
    setInCall(false);
    socket.emit("end_call", { room: id });
  };

  if (!group) return <div>Loading...</div>;

  return (
    <div className="flex flex-col h-screen bg-gray-100">

      {/* HEADER */}
      <div className="bg-white border-b px-6 py-4 flex justify-between items-center shadow-sm">
        <div>
          <h1 className="text-xl font-bold">{group.name}</h1>
          <p className="text-sm text-gray-500">
            {group.activeMemberCount} members
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => startCall("audio")}
            className="px-3 py-2 bg-indigo-500 text-white rounded-full shadow"
          >
            📞
          </button>
          <button
            onClick={() => startCall("video")}
            className="px-3 py-2 bg-indigo-500 text-white rounded-full shadow"
          >
            🎥
          </button>
        </div>
      </div>

      {/* CALL UI */}
      {inCall && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex flex-col items-center justify-center z-50">
          <div className="flex gap-4 mb-4">
            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              className="w-48 h-36 rounded-lg bg-black"
            />
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-72 h-52 rounded-lg bg-black"
            />
          </div>

          <button
            onClick={endCall}
            className="bg-red-600 text-white px-6 py-2 rounded-full shadow"
          >
            End Call ❌
          </button>
        </div>
      )}

      {/* MESSAGES */}
      <div className="flex-1 overflow-y-auto p-6 space-y-3 bg-gradient-to-b from-gray-50 to-gray-200">

        {messages.map((msg) => {
          const isMe = msg.senderId?._id === currentUserId;

          return (
            <div
              key={msg._id}
              className={`flex ${isMe ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[70%] flex ${
                  isMe ? "flex-row-reverse" : "flex-row"
                } items-end gap-2`}
              >
                {/* Avatar */}
                <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-white font-bold">
                  {msg.senderId?.name?.charAt(0)}
                </div>

                {/* Bubble */}
                <div
                  className={`px-4 py-2 rounded-2xl shadow-sm text-sm
                    ${
                      isMe
                        ? "bg-indigo-500 text-white rounded-br-none"
                        : "bg-white text-gray-800 rounded-bl-none"
                    }
                  `}
                >
                  {!isMe && (
                    <p className="text-xs font-semibold text-indigo-500 mb-1">
                      {msg.senderId?.name}
                    </p>
                  )}

                  <p>{msg.content}</p>

                  <p className="text-[10px] mt-1 text-right opacity-70">
                    {formatDistanceToNow(new Date(msg.createdAt), {
                      addSuffix: true
                    })}
                  </p>
                </div>
              </div>
            </div>
          );
        })}

        {typing.length > 0 && (
          <div className="text-sm italic text-gray-600">
            {typing.join(", ")} typing...
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* INPUT */}
      <form
        onSubmit={handleSendMessage}
        className="p-4 bg-white border-t flex items-center gap-2"
      >
        <input
          value={newMessage}
          onChange={handleTyping}
          placeholder="Type your message..."
          className="flex-1 px-4 py-2 rounded-full border focus:outline-none focus:ring-2 focus:ring-indigo-400"
        />

        <button className="bg-indigo-500 hover:bg-indigo-600 text-white p-3 rounded-full shadow">
          <Send size={18} />
        </button>
      </form>
    </div>
  );
};

// Trending Page
const TrendingPage = () => {
  const [trendingTags, setTrendingTags] = useState([]);
  const [trendingGroups, setTrendingGroups] = useState([]);
  const [recommended, setRecommended] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetchTrending();
  }, []);

  const fetchTrending = async () => {
    try {
      const [tagsRes, groupsRes, recRes] = await Promise.all([
        axios.get(`${API_URL}/api/intents/trending`),
        axios.get(`${API_URL}/api/groups/discover/trending`),
        axios.get(`${API_URL}/api/groups/discover/recommended`)
      ]);

      if (tagsRes.data.success) setTrendingTags(tagsRes.data.trending);
      if (groupsRes.data.success) setTrendingGroups(groupsRes.data.groups);
      if (recRes.data.success) setRecommended(recRes.data.groups);
    } catch (error) {
      console.error('Error fetching trending:', error);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Discover Communities</h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-xl font-bold mb-4 flex items-center space-x-2">
            <Hash className="w-5 h-5" />
            <span>Trending Topics</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            {trendingTags.map(({ tag, count }) => (
              <div key={tag} className="badge badge-primary text-base px-4 py-2">
                #{tag} <span className="ml-2 text-primary-700">({count})</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h2 className="text-xl font-bold mb-4">Recommended for You</h2>
          <div className="space-y-3">
            {recommended.map(group => (
              <div key={group._id} onClick={() => navigate(`/group/${group._id}`)} className="p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100">
                <h3 className="font-semibold">{group.name}</h3>
                <p className="text-sm text-gray-600">{group.activeMemberCount} members</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card mt-6">
        <h2 className="text-xl font-bold mb-4">Popular Communities</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {trendingGroups.map(group => (
            <div key={group._id} onClick={() => navigate(`/group/${group._id}`)} className="p-4 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100">
              <h3 className="font-semibold">{group.name}</h3>
              <div className="mt-2 flex justify-between text-sm text-gray-600">
                <span>{group.activeMemberCount} members</span>
                <span>{group.messageCount} messages</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Admin Dashboard
const AdminPage = () => {
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    fetchStats();
    fetchAnalytics();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/admin/stats`);
      if (response.data.success) setStats(response.data.stats);
    } catch (error) {
      toast.error('Error fetching stats');
    }
  };

  const fetchAnalytics = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/admin/analytics`);
      if (response.data.success) setAnalytics(response.data.analytics);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    }
  };

  if (!stats || !analytics) return <div className="flex justify-center items-center h-screen"><div className="spinner"></div></div>;

  const peakTimesData = {
    labels: analytics.peakTimes.map(d => `${d._id.hour}:00`),
    datasets: [{
      label: 'Messages',
      data: analytics.peakTimes.map(d => d.count),
      backgroundColor: 'rgba(14, 165, 233, 0.5)',
      borderColor: 'rgba(14, 165, 233, 1)',
      borderWidth: 1
    }]
  };

  return (
    <div className="max-w-7xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Admin Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="card">
          <h3 className="text-sm font-medium text-gray-500">Total Users</h3>
          <p className="text-3xl font-bold text-primary-600">{stats.users.total}</p>
          <p className="text-sm text-gray-500">{stats.users.online} online</p>
        </div>
        <div className="card">
          <h3 className="text-sm font-medium text-gray-500">Active Groups</h3>
          <p className="text-3xl font-bold text-green-600">{stats.groups.active}</p>
        </div>
        <div className="card">
          <h3 className="text-sm font-medium text-gray-500">Active Intents</h3>
          <p className="text-3xl font-bold text-blue-600">{stats.intents.active}</p>
        </div>
        <div className="card">
          <h3 className="text-sm font-medium text-gray-500">Messages Today</h3>
          <p className="text-3xl font-bold text-purple-600">{stats.messages.today}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-xl font-bold mb-4">Peak Usage Hours</h2>
          <Bar data={peakTimesData} options={{ responsive: true, maintainAspectRatio: true }} />
        </div>
        
        <div className="card">
          <h2 className="text-xl font-bold mb-4">Category Distribution</h2>
          <div className="space-y-2">
            {analytics.categoryDistribution.map(({ _id, count }) => (
              <div key={_id} className="flex justify-between items-center">
                <span className="font-medium">{_id}</span>
                <span className="badge badge-primary">{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

function App() {
  return (
    <BrowserRouter
      future={{ 
        v7_startTransition: true,
        v7_relativeSplatPath: true 
      }}
    >
      <AuthProvider>
        <SocketProvider>
          <Toaster position="top-right" />
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/home" element={<ProtectedRoute><Navigation /><HomePage /></ProtectedRoute>} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/app" element={<LandingPage />} />
            <Route path="/group/:id" element={<ProtectedRoute><Navigation /><GroupChatPage /></ProtectedRoute>} />
            <Route path="/trending" element={<ProtectedRoute><Navigation /><TrendingPage /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute><Navigation /><AdminPage /></ProtectedRoute>} />
          </Routes>
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;