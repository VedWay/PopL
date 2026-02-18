import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  Users, MessageSquare, Clock, 
  Zap, Loader, MapPin, Plus, ChevronRight
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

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

export default HomePage;
