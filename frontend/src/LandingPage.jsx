import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Zap, Shield, Globe, Users, Clock, ArrowRight, 
  Sparkles, MessageCircle, Bot, Radio
} from 'lucide-react';

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-indigo-100 selection:text-indigo-700">
      
      {/* --- SLEEK NAVBAR --- */}
      <nav className="fixed top-0 w-full z-50 bg-white/70 backdrop-blur-xl border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-2 rounded-xl shadow-lg shadow-indigo-200">
              <Zap className="w-6 h-6 text-white fill-current" />
            </div>
            <span className="text-2xl font-black tracking-tighter text-slate-900">POPL</span>
          </div>

          <div className="hidden md:flex items-center gap-8 text-sm font-bold uppercase tracking-widest text-slate-500">
            <a href="#how-it-works" className="hover:text-indigo-600 transition-colors">How it works</a>
            <a href="#features" className="hover:text-indigo-600 transition-colors">Features</a>
          </div>

          <div className="flex items-center gap-4">
            <Link to="/login" className="px-5 py-2.5 text-sm font-bold text-slate-600 hover:text-indigo-600 transition-colors">
              SIGN IN
            </Link>
            <Link to="/login" className="px-6 py-2.5 bg-slate-900 text-white text-sm font-bold rounded-full hover:bg-indigo-600 transition-all shadow-xl shadow-slate-200 active:scale-95">
              GET STARTED
            </Link>
          </div>
        </div>
      </nav>

      {/* --- HERO SECTION --- */}
      <header className="pt-40 pb-20 px-6">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-16 items-center">
          <div className="space-y-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-600 text-xs font-black uppercase tracking-widest">
              <Radio className="w-3 h-3 animate-pulse" /> Live Now: 20 Intents Broadcasting
            </div>
            <h1 className="text-6xl md:text-7xl font-black text-slate-900 tracking-tight leading-[0.9]">
              Connect by <span className="text-indigo-600">Intent</span>, not by profiles.
            </h1>
            <p className="text-xl text-slate-500 max-w-lg leading-relaxed">
              PopL uses AI to match your current needs with the right people in real-time. Join a group, chat, and solve tasks. When the mission is over, the community disappears.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link to="/login" className="px-8 py-4 bg-indigo-600 text-white font-black rounded-2xl shadow-2xl shadow-indigo-200 hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 group">
                START BROADCASTING <ArrowRight className="group-hover:translate-x-1 transition-transform" />
              </Link>
              <div className="flex -space-x-3 items-center ml-2">
                {[1, 2, 3, 4].map((i) => (
                  <img key={i} className="w-10 h-10 rounded-full border-4 border-white shadow-sm" src={`https://i.pravatar.cc/100?img=${i+10}`} alt="user" />
                ))}
                <span className="pl-6 text-sm font-bold text-slate-400 uppercase tracking-tighter">+10 joined today</span>
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-4 bg-indigo-100/50 rounded-[40px] blur-3xl -z-10 animate-pulse"></div>
            <img 
              src="https://images.unsplash.com/photo-1556761175-b413da4baf72?q=80&w=1548&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D" 
              alt="Community matching" 
              className="rounded-[32px] shadow-2xl border border-slate-100 transform rotate-2 hover:rotate-0 transition-transform duration-700"
            />
          </div>
        </div>
      </header>

      {/* --- STATS / LOGOS --- */}
      <section className="py-12 border-y border-slate-100 bg-slate-50/50">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
                { label: 'Avg Match Time', val: '45s' },
                { label: 'Privacy Score', val: '100%' },
                { label: 'Daily Intents', val: '12k+' },
                { label: 'Active Zones', val: 'Global' }
            ].map((s, i) => (
                <div key={i} className="text-center">
                    <p className="text-3xl font-black text-slate-900">{s.val}</p>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{s.label}</p>
                </div>
            ))}
        </div>
      </section>

      {/* --- HOW IT WORKS --- */}
      <section id="how-it-works" className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-20 space-y-4">
            <h2 className="text-4xl font-black text-slate-900 tracking-tight">Three Steps to Connection</h2>
            <p className="text-slate-500 max-w-2xl mx-auto">We've removed the friction of social networking. No profiles, no followers, just results.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-12">
            {[
              { 
                icon: <Sparkles className="w-8 h-8 text-amber-500" />, 
                title: "Broadcast", 
                desc: "Tell PopL what you need. 'I need a group for a weekend hike' or 'Looking for a UI designer for a 1-hour feedback session'." 
              },
              { 
                icon: <Bot className="w-8 h-8 text-indigo-600" />, 
                title: "AI Analysis", 
                desc: "Our engine extracts tags, sentiment, and urgency to find exactly who else is broadcasting similar intents." 
              },
              { 
                icon: <Clock className="w-8 h-8 text-rose-500" />, 
                title: "Ephemeral Chat", 
                desc: "Get moved into a temporary community. Chat, call, and share. Once the timer hits zero, the room is wiped clean." 
              }
            ].map((step, i) => (
              <div key={i} className="p-10 rounded-[32px] bg-slate-50 hover:bg-white border border-transparent hover:border-slate-100 hover:shadow-xl transition-all group">
                <div className="mb-6 p-4 bg-white rounded-2xl w-fit shadow-sm group-hover:scale-110 transition-transform">{step.icon}</div>
                <h3 className="text-xl font-bold mb-4">{step.title}</h3>
                <p className="text-slate-500 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* --- IMAGE FEATURE SECTION --- */}
      <section className="py-24 px-6 bg-slate-900 text-white overflow-hidden">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-20 items-center">
          <div className="relative">
             <img 
               src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&q=80&w=1000" 
               alt="Collaboration" 
               className="rounded-[40px] opacity-80"
             />
             <div className="absolute top-10 -right-10 bg-indigo-600 p-6 rounded-3xl shadow-2xl max-w-[200px] hidden md:block animate-bounce">
                <p className="text-xs font-black uppercase tracking-widest mb-2 text-white/70">New Match</p>
                <p className="font-bold italic">"Let's build this project together!"</p>
             </div>
          </div>
          <div className="space-y-8">
            <h2 className="text-5xl font-black leading-tight">Zero Digital Footprint. <br/>Pure Productivity.</h2>
            <div className="space-y-6">
              {[
                { icon: <Shield />, t: "End-to-End Privacy", d: "Messages never touch a permanent database." },
                { icon: <MessageCircle />, t: "Instant WebRTC Calls", d: "High-quality voice and video built right into the room." },
                { icon: <Globe />, t: "Location Intelligent", d: "Connect with people in your city or across the globe." }
              ].map((item, i) => (
                <div key={i} className="flex gap-6">
                  <div className="text-indigo-400">{item.icon}</div>
                  <div>
                    <h4 className="font-bold text-lg">{item.t}</h4>
                    <p className="text-slate-400">{item.d}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* --- FOOTER --- */}
      <footer className="py-20 px-6 border-t border-slate-100">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2">
            <div className="bg-slate-900 p-1.5 rounded-lg">
              <Zap className="w-4 h-4 text-white fill-current" />
            </div>
            <span className="text-xl font-black tracking-tighter text-slate-900 uppercase">Popl</span>
          </div>
          <p className="text-slate-400 text-sm font-medium">© 2026 PopL Intelligence Systems. All connections are ephemeral.</p>
          <div className="flex gap-6 text-sm font-bold text-slate-600 uppercase tracking-widest">
            <a href="#" className="hover:text-indigo-600">Twitter</a>
            <a href="#" className="hover:text-indigo-600">Privacy</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;