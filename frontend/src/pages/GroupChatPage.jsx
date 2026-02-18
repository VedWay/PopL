import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import axios from 'axios';
import { Send } from 'lucide-react';
import { formatDistanceToNow } from "date-fns";

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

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

export default GroupChatPage;
