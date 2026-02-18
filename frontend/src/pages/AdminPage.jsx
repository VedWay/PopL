import { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar } from 'react-chartjs-2';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend);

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

export default AdminPage;
