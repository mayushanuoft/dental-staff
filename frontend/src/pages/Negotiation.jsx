import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { getMyNegotiation, makeDecision, finalizeNegotiationEarly } from '../api/negotiations.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';

function formatTime(seconds) {
  if (seconds <= 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function formatTimestamp(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function Negotiation() {
  const { token, user, role } = useAuth();
  const navigate = useNavigate();

  const [negotiation, setNegotiation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [timeLeft, setTimeLeft] = useState(null);
  const [decisionLoading, setDecisionLoading] = useState(false);
  const [decisionSuccess, setDecisionSuccess] = useState('');
  const [finalizeLoading, setFinalizeLoading] = useState(false);

  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  const timerRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const startTimer = useCallback((expiresAt) => {
    if (timerRef.current) clearInterval(timerRef.current);
    const update = () => {
      const remaining = Math.max(0, Math.floor((new Date(expiresAt) - Date.now()) / 1000));
      setTimeLeft(remaining);
      if (remaining === 0) clearInterval(timerRef.current);
    };
    update();
    timerRef.current = setInterval(update, 1000);
  }, []);

  useEffect(() => {
    const fetchNegotiation = async () => {
      try {
        const res = await getMyNegotiation();
        const neg = res.data.negotiation;
        if (!neg) {
          setError('No active negotiation found.');
          return;
        }
        setNegotiation(neg);
        if (neg?.messages) setMessages(neg.messages);
        if (neg?.expiresAt) startTimer(neg.expiresAt);
      } catch (err) {
        setError('Failed to load negotiation.');
      } finally {
        setLoading(false);
      }
    };
    fetchNegotiation();

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [startTimer]);

  useEffect(() => {
    if (!token || !negotiation?.id) return;

    const socket = io('http://localhost:3000', {
      auth: { token },
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('join', { room: `negotiation:${negotiation.id}` });
    });

    socket.on('negotiation:message', (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    socket.on('negotiation:decision-updated', (payload) => {
      setNegotiation((prev) => {
        if (!prev || prev.id !== payload?.negotiation_id) return prev;
        return {
          ...prev,
          status: payload.status ?? prev.status,
          userDecision: payload.candidateDecision ?? prev.userDecision,
          businessDecision: payload.businessDecision ?? prev.businessDecision,
          updatedAt: payload.updatedAt ?? prev.updatedAt,
        };
      });
    });

    socket.on('negotiation:started', (neg) => {
      setNegotiation(neg);
      if (neg.expiresAt) startTimer(neg.expiresAt);
    });

    socket.on('negotiation:error', (err) => {
      setError(typeof err === 'string' ? err : err.message || 'Negotiation error.');
    });

    return () => {
      socket.disconnect();
    };
  }, [token, negotiation?.id, startTimer]);

  const sendMessage = () => {
    if (!input.trim() || !socketRef.current) return;
    socketRef.current.emit('negotiation:message', {
      text: input.trim(),
      negotiation_id: negotiation?.id,
    });
    setInput('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleDecision = async (decision) => {
    const decisionLabel = decision === 'accept' ? 'accept' : 'decline';
    const confirmed = window.confirm(`Are you sure you want to ${decisionLabel} this negotiation? You can change this choice until the timer expires.`);
    if (!confirmed) return;

    setDecisionLoading(true);
    setError('');
    try {
      const res = await makeDecision(decision, negotiation?.id);
      const updated = res.data;
      setDecisionSuccess(`You have ${decision === 'accept' ? 'accepted' : 'declined'} the negotiation.`);
      // If both parties matched, negotiation is resolved — update state directly
      // (re-fetching would 404 since it only returns ACTIVE negotiations)
      if (updated.status && updated.status !== 'ACTIVE') {
        setNegotiation((prev) => ({ ...prev, status: updated.status }));
      } else {
        const refresh = await getMyNegotiation();
        setNegotiation(refresh.data.negotiation);
      }
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Failed to submit decision.');
    } finally {
      setDecisionLoading(false);
    }
  };

  const handleFinalizeEarly = async () => {
    const neg = negotiation || {};
    const cd = neg.userDecision;
    const bd = neg.businessDecision;
    let projectedOutcome = 'EXPIRED (no mutual decision yet)';
    if (cd === 'decline' || bd === 'decline') projectedOutcome = 'FAILED (a decline has been submitted)';
    else if (cd === 'accept' && bd === 'accept') projectedOutcome = 'SUCCESS (both parties accepted)';

    const confirmed = window.confirm(
      `End negotiation early?

Current decisions:
  Your decision: ${bd ? (bd === 'accept' ? 'Accepted' : 'Declined') : 'Pending'}
  Candidate's decision: ${cd ? (cd === 'accept' ? 'Accepted' : 'Declined') : 'Pending'}

Projected result: ${projectedOutcome}

This cannot be undone.`
    );
    if (!confirmed) return;

    setFinalizeLoading(true);
    setError('');
    try {
      const res = await finalizeNegotiationEarly(neg.id);
      setNegotiation((prev) => ({ ...prev, status: res.data.status }));
      setDecisionSuccess(`Negotiation ended early with result: ${res.data.status}.`);
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Failed to end negotiation early.');
    } finally {
      setFinalizeLoading(false);
    }
  };

  const isMyMessage = (msg) => {
    if (!msg || !user) return false;
    const senderId = msg.senderId || msg.userId || msg.sender?.id;
    return senderId === user.id;
  };

  if (loading) return <LoadingSpinner />;

  if (error && !negotiation) {
    return (
      <div className="page-content">
        <div className="alert alert-error">{error}</div>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
          You don't have an active negotiation right now.
        </p>
        <button className="btn btn-primary" onClick={() => navigate('/')}>
          Go Home
        </button>
      </div>
    );
  }

  const neg = negotiation || {};
  const myPartyName = role === 'BUSINESS'
    ? (neg.job?.business?.name || user?.businessName || 'Business')
    : (`${user?.first_name || ''} ${user?.last_name || ''}`.trim() || 'Candidate');
  const otherPartyName = role === 'BUSINESS'
    ? (neg.user ? `${neg.user.first_name} ${neg.user.last_name}` : 'Candidate')
    : (neg.job?.business?.name || 'Business');
  const toDecisionLabel = (value) => {
    if (value === 'accept') return 'Accepted';
    if (value === 'decline') return 'Declined';
    return 'Pending';
  };
  const myDecision = role === 'BUSINESS' ? neg.businessDecision : neg.userDecision;
  const otherDecision = role === 'BUSINESS' ? neg.userDecision : neg.businessDecision;
  const isExpired = timeLeft === 0;
  const isFinished = neg.status && neg.status !== 'ACTIVE';

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>Active Negotiation</h1>
        {timeLeft !== null && (
          <div style={{ textAlign: 'right' }}>
            <p className="text-sm text-muted">Time remaining</p>
            <span className={`timer ${timeLeft < 60 ? 'urgent' : ''}`}>
              {formatTime(timeLeft)}
            </span>
          </div>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {decisionSuccess && <div className="alert alert-success">{decisionSuccess}</div>}

      {(isExpired || isFinished) && (
        <div className="alert alert-warning">
          {isExpired ? 'This negotiation has expired.' : `This negotiation has ended with status: ${neg.status}.`}
        </div>
      )}

      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="grid-2">
          <div>
            <p className="text-muted text-sm">Job</p>
            <p style={{ fontWeight: 500 }}>{neg.job?.positionType?.name || `Job #${neg.jobId}`}</p>
            {neg.job?.business?.name && (
              <p className="text-muted text-sm">{neg.job.business.name}</p>
            )}
          </div>
          <div>
            <p className="text-muted text-sm">Status</p>
            <span className={`badge badge-${neg.status === 'ACTIVE' ? 'open' : neg.status === 'SUCCESS' ? 'approved' : 'rejected'}`}>
              {neg.status || 'ACTIVE'}
            </span>
          </div>
          <div>
            <p className="text-muted text-sm">Your Decision ({myPartyName})</p>
            <span className={`badge badge-${myDecision === 'accept' ? 'approved' : myDecision === 'decline' ? 'rejected' : 'pending'}`}>
              {toDecisionLabel(myDecision)}
            </span>
          </div>
          <div>
            <p className="text-muted text-sm">Other Party Decision ({otherPartyName})</p>
            <span className={`badge badge-${otherDecision === 'accept' ? 'approved' : otherDecision === 'decline' ? 'rejected' : 'pending'}`}>
              {toDecisionLabel(otherDecision)}
            </span>
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '1rem', borderBottom: '1px solid var(--border)', background: 'var(--bg)' }}>
          <h3>Chat</h3>
        </div>

        <div className="chat-container" style={{ borderRadius: 0, border: 'none' }}>
          <div className="chat-messages">
            {messages.length === 0 ? (
              <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                No messages yet. Start the conversation!
              </p>
            ) : (
              messages.map((msg, i) => (
                <div
                  key={msg.id || i}
                  className={`chat-message ${isMyMessage(msg) ? 'sent' : 'received'}`}
                >
                  <div>{msg.content || msg.text || msg.message}</div>
                  {(msg.createdAt || msg.timestamp) && (
                    <div className="message-time">
                      {formatTimestamp(msg.createdAt || msg.timestamp)}
                    </div>
                  )}
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="chat-input-area">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a message... (Enter to send)"
              disabled={isExpired || isFinished}
            />
            <button
              className="btn btn-primary btn-sm"
              onClick={sendMessage}
              disabled={!input.trim() || isExpired || isFinished}
            >
              Send
            </button>
          </div>
        </div>
      </div>

      {!isExpired && !isFinished && (
        <div className="card" style={{ marginTop: '1rem' }}>
          <h3 style={{ marginBottom: '0.75rem' }}>Your Decision</h3>
          <p className="text-muted text-sm" style={{ marginBottom: '1rem' }}>
            You can continue chatting and change this choice any time before the timer runs out.
          </p>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button
              className="btn btn-success"
              onClick={() => handleDecision('accept')}
              disabled={decisionLoading}
            >
              {decisionLoading ? 'Processing...' : 'Accept'}
            </button>
            <button
              className="btn btn-danger"
              onClick={() => handleDecision('decline')}
              disabled={decisionLoading}
            >
              {decisionLoading ? 'Processing...' : 'Reject'}
            </button>
          </div>
        </div>
      )}

      {myDecision && !isFinished && (
        <div className="card" style={{ marginTop: '1rem' }}>
          <p className="text-muted">
            Current selection for <strong>{myPartyName}</strong>: <strong>{toDecisionLabel(myDecision)}</strong>.
            You can still change it until the timer expires.
          </p>
        </div>
      )}

      {role === 'BUSINESS' && !isExpired && !isFinished && (
        <div className="card" style={{ marginTop: '1rem', borderColor: 'var(--warning, #f59e0b)' }}>
          <h3 style={{ marginBottom: '0.5rem' }}>End Negotiation Early</h3>
          <p className="text-muted text-sm" style={{ marginBottom: '1rem' }}>
            Resolve this negotiation immediately based on the current decisions.
          </p>
          <button
            className="btn btn-secondary"
            onClick={handleFinalizeEarly}
            disabled={finalizeLoading}
          >
            {finalizeLoading ? 'Finalizing...' : 'End Negotiation Early'}
          </button>
        </div>
      )}
    </div>
  );
}
