import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate, useParams } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider, useSocket } from './context/SocketContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  Users, LogOut, Home, TrendingUp, MessageSquare, Clock, 
  Send, BarChart3, Zap, Hash, Loader
} from 'lucide-react';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import { formatDistanceToNow } from 'date-fns';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend);

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

/* ---------------- Protected Route ---------------- */
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <div className="h-screen flex items-center justify-center"><Loader className="animate-spin"/></div>;
  return isAuthenticated ? children : <Navigate to="/login" />;
};

/* ---------------- Navigation ---------------- */
const Navigation = () => {
  const { user, logout } = useAuth();
  const { connected } = useSocket();
  const navigate = useNavigate();

  return (
    <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur border-b">
      <div className="max-w-7xl mx-auto px-6 h-16 flex justify-between items-center">
        <Link to="/" className="flex items-center gap-2 text-2xl font-bold text-indigo-600">
          <Zap />
          Popl
        </Link>

        <div className="flex gap-6">
          <Link to="/" className="hover:text-indigo-600 flex gap-1 items-center"><Home size={18}/> Home</Link>
          <Link to="/trending" className="hover:text-indigo-600 flex gap-1 items-center"><TrendingUp size={18}/> Discover</Link>
          {user?.role === "admin" && (
            <Link to="/admin" className="hover:text-indigo-600 flex gap-1 items-center"><BarChart3 size={18}/> Admin</Link>
          )}
        </div>

        <div className="flex items-center gap-4">
          <span className="text-sm font-medium">{user?.name}</span>
          <span className={`w-2 h-2 rounded-full ${connected ? "bg-green-500" : "bg-red-500"}`} />
          <button onClick={() => { logout(); navigate("/login"); }} className="text-red-500 hover:text-red-600">
            <LogOut />
          </button>
        </div>
      </div>
    </nav>
  );
};

/* ---------------- Login Page ---------------- */
const LoginPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const success = isLogin ? await login(email, password) : await register(name, email, password);
    if (success) navigate('/');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-100 to-pink-100">
      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md">
        <h1 className="text-3xl font-bold text-center text-indigo-600">Popl</h1>
        <p className="text-center text-gray-500 mb-6">Find your people instantly</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <input className="input" placeholder="Name" value={name} onChange={e => setName(e.target.value)} />
          )}
          <input className="input" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
          <input className="input" placeholder="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} />
          <button className="w-full py-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700">
            {isLogin ? "Login" : "Register"}
          </button>
        </form>

        <button onClick={() => setIsLogin(!isLogin)} className="mt-4 text-indigo-600 w-full">
          {isLogin ? "New to Popl? Join" : "Already have account?"}
        </button>
      </div>
    </div>
  );
};

/* ---------------- Home Page ---------------- */
const HomePage = () => {
  const [intent, setIntent] = useState('');
  const [expiryMinutes, setExpiryMinutes] = useState(30);
  const [activeIntents, setActiveIntents] = useState([]);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(false);
  const { socket } = useSocket();
  const navigate = useNavigate();

  useEffect(() => {
    fetchActiveIntents();
    fetchGroups();
  }, []);

  useEffect(() => {
    if (!socket) return;

    socket.on('match_found', () => {
      fetchActiveIntents();
      fetchGroups();
    });

    socket.on('user_joined', fetchGroups);

    return () => {
      socket.off('match_found');
      socket.off('user_joined');
    };
  }, [socket]);

  const fetchActiveIntents = async () => {
    const res = await axios.get(`${API_URL}/api/intents/active`);
    if (res.data.success) setActiveIntents(res.data.intents);
  };

  const fetchGroups = async () => {
    const res = await axios.get(`${API_URL}/api/groups`);
    if (res.data.success) setGroups(res.data.groups.filter(g => g.userIsActive));
  };

  const handleCreateIntent = async (e) => {
    e.preventDefault();
    setLoading(true);
    const res = await axios.post(`${API_URL}/api/intents`, { rawIntent: intent, expiryMinutes });
    if (res.data.success) {
      toast.success("Matching started");
      setIntent('');
      fetchActiveIntents();
    }
    setLoading(false);
  };

  return (
    <div className="max-w-7xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">

      {/* Intent */}
      <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow">
        <h2 className="text-2xl font-bold mb-4">Find Your People 👥</h2>

        <form onSubmit={handleCreateIntent} className="space-y-4">
          <textarea
            value={intent}
            onChange={(e) => setIntent(e.target.value)}
            placeholder="Looking for hackathon teammates..."
            className="input min-h-[120px]"
          />

          <div className="flex gap-2">
            {[15,30,60,120].map(m => (
              <button key={m} type="button"
                onClick={() => setExpiryMinutes(m)}
                className={`px-3 py-1 rounded-lg border ${expiryMinutes===m?"bg-indigo-100 border-indigo-500":"border-gray-300"}`}>
                {m} min
              </button>
            ))}
          </div>

          <button className="bg-indigo-600 text-white px-6 py-2 rounded-xl flex gap-2">
            {loading ? <Loader className="animate-spin"/> : <Zap />} Find Matches
          </button>
        </form>

        {/* Active Intents */}
        {activeIntents.length>0 && (
          <div className="mt-6 space-y-2">
            {activeIntents.map(i=>(
              <div key={i._id} className="p-3 bg-gray-50 rounded-lg">
                <p>{i.rawIntent}</p>
                <div className="flex gap-1 mt-2">
                  {i.extractedTags.map(tag=>(
                    <span key={tag} className="px-2 py-1 bg-indigo-100 rounded text-xs">#{tag}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Groups */}
      <div className="bg-white p-6 rounded-xl shadow">
        <h3 className="font-bold mb-4">Your Communities</h3>
        <div className="space-y-3">
          {groups.map(g=>(
            <div key={g._id} onClick={()=>navigate(`/group/${g._id}`)}
              className="p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100">
              <h4 className="font-semibold">{g.name}</h4>
              <p className="text-sm text-gray-500">{g.activeMemberCount} members</p>
              <p className="text-xs mt-1 flex items-center gap-1">
                <Clock size={12}/> {Math.ceil(g.timeRemaining/60000)} min left
              </p>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};

/* ---------------- Group Chat ---------------- */
const GroupChatPage = () => {
  const { id } = useParams();
  const [group,setGroup]=useState(null);
  const [messages,setMessages]=useState([]);
  const [newMessage,setNewMessage]=useState('');
  const { socket, joinRoom, leaveRoom, sendMessage } = useSocket();
  const messagesEndRef=useRef(null);

  useEffect(()=>{
    joinRoom(id);
    fetchGroup();
    fetchMessages();
    return ()=>leaveRoom(id);
  },[id]);

  useEffect(()=>{
    if(!socket) return;
    socket.on('new_message',msg=>setMessages(prev=>[...prev,msg]));
    return ()=>socket.off('new_message');
  },[socket]);

  const fetchGroup=async()=>{
    const res=await axios.get(`${API_URL}/api/groups/${id}`);
    if(res.data.success) setGroup(res.data.group);
  };

  const fetchMessages=async()=>{
    const res=await axios.get(`${API_URL}/api/groups/${id}/messages`);
    if(res.data.success) setMessages(res.data.messages);
  };

  const handleSend=e=>{
    e.preventDefault();
    sendMessage(id,newMessage);
    setNewMessage('');
  };

  if(!group) return <div>Loading...</div>;

  return(
    <div className="flex flex-col h-[calc(100vh-64px)]">
      <div className="bg-white border-b p-4">
        <h2 className="text-xl font-bold">{group.name}</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map(m=>(
          <div key={m._id}>
            <strong>{m.senderId?.name}</strong>
            <p>{m.content}</p>
            <span className="text-xs text-gray-400">
              {formatDistanceToNow(new Date(m.createdAt))} ago
            </span>
          </div>
        ))}
        <div ref={messagesEndRef}/>
      </div>

      <form onSubmit={handleSend} className="p-4 border-t flex gap-2">
        <input className="input flex-1" value={newMessage} onChange={e=>setNewMessage(e.target.value)} placeholder="Message..." />
        <button className="bg-indigo-600 text-white px-4 rounded-xl"><Send/></button>
      </form>
    </div>
  );
};

/* ---------------- Trending ---------------- */
const TrendingPage=()=>{
  const [groups,setGroups]=useState([]);
  const navigate=useNavigate();

  useEffect(()=>{
    axios.get(`${API_URL}/api/groups/discover/trending`).then(res=>{
      if(res.data.success) setGroups(res.data.groups);
    });
  },[]);

  return(
    <div className="max-w-7xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Discover Communities</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {groups.map(g=>(
          <div key={g._id} onClick={()=>navigate(`/group/${g._id}`)}
            className="p-4 bg-white rounded-xl shadow hover:scale-105 transition cursor-pointer">
            <h3 className="font-semibold">{g.name}</h3>
            <p className="text-sm text-gray-500">{g.activeMemberCount} members</p>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ---------------- App ---------------- */
function App(){
  return(
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <Toaster/>
          <Routes>
            <Route path="/login" element={<LoginPage/>}/>
            <Route path="/" element={<ProtectedRoute><Navigation/><HomePage/></ProtectedRoute>}/>
            <Route path="/group/:id" element={<ProtectedRoute><Navigation/><GroupChatPage/></ProtectedRoute>}/>
            <Route path="/trending" element={<ProtectedRoute><Navigation/><TrendingPage/></ProtectedRoute>}/>
          </Routes>
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
