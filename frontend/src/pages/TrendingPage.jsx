import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Hash } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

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

export default TrendingPage;
