import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const SocketContext = createContext();

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const { user, isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated || !user) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
        setConnected(false);
      }
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) return;

    const newSocket = io(SOCKET_URL, {
      auth: { token }
    });

    newSocket.on('connect', () => {
      console.log('Socket connected');
      setConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('Socket disconnected');
      setConnected(false);
    });

    newSocket.on('error', (error) => {
      console.error('Socket error:', error);
      toast.error(error.message || 'Socket error occurred');
    });

    // Global event listeners
    newSocket.on('match_found', (data) => {
      toast.success(`Match found! ${data.message}`, {
        duration: 5000,
        icon: '🎯'
      });
    });

    newSocket.on('group_expiring', (data) => {
      toast(`⏰ ${data.message}`, {
        duration: 10000,
        style: {
          background: '#fef3c7',
          color: '#92400e'
        }
      });
    });

    newSocket.on('group_expired', (data) => {
      toast.error(`Group "${data.groupName}" has expired`);
    });

    newSocket.on('user_joined', (data) => {
      toast.success(`${data.user.name} joined the group!`);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [isAuthenticated, user]);

  const joinRoom = (groupId) => {
    if (socket && connected) {
      socket.emit('join_room', { groupId });
    }
  };

  const leaveRoom = (groupId) => {
    if (socket && connected) {
      socket.emit('leave_room', { groupId });
    }
  };

  const sendMessage = (groupId, content, type = 'text') => {
    if (socket && connected) {
      socket.emit('send_message', { groupId, content, type });
    }
  };

  const sendTyping = (groupId, isTyping) => {
    if (socket && connected) {
      socket.emit('typing', { groupId, isTyping });
    }
  };

  const reactToMessage = (messageId, emoji) => {
    if (socket && connected) {
      socket.emit('react_message', { messageId, emoji });
    }
  };

  const markMessageRead = (groupId, messageId) => {
    if (socket && connected) {
      socket.emit('mark_read', { groupId, messageId });
    }
  };

  const value = {
    socket,
    connected,
    joinRoom,
    leaveRoom,
    sendMessage,
    sendTyping,
    reactToMessage,
    markMessageRead
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};
