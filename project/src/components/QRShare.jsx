import React, { useState } from 'react';
import {
  QrCode,
  Share2,
  Download,
  Copy,
  Smartphone,
  Mail,
  MessageCircle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';

const QRShare = () => {
  const [copied, setCopied] = useState(false);
  const [shareMethod, setShareMethod] = useState('qr');

  const handleCopy = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareOptions = [
    { id: 'qr', label: 'QR Code', icon: QrCode },
    { id: 'link', label: 'Link', icon: Share2 },
    { id: 'sms', label: 'SMS', icon: MessageCircle },
    { id: 'email', label: 'Email', icon: Mail },
  ];

  return (
    <div className="page-enter px-5 py-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Share Profile</h1>
          <p className="text-sm text-[var(--text-secondary)]">Share your SignBridge profile</p>
        </div>
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-sky-600 text-white shadow-soft">
          <Share2 className="h-6 w-6" />
        </div>
      </div>

      {/* Share Method Tabs */}
      <div className="mb-6 flex gap-2 overflow-x-auto horizontal-scroll">
        {shareOptions.map((option) => (
          <button
            key={option.id}
            onClick={() => setShareMethod(option.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-medium whitespace-nowrap transition-all duration-200 ${
              shareMethod === option.id
                ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-soft'
                : 'glass-card text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <option.icon className="h-4 w-4" />
            {option.label}
          </button>
        ))}
      </div>

      {/* QR Card */}
      <div className="qr-card mb-6">
        <div className="qr-placeholder">
          <QrCode className="h-20 w-20 text-[var(--text-tertiary)]" />
        </div>
        <div className="text-center">
          <p className="font-semibold text-[var(--text-primary)]">Scan to Connect</p>
          <p className="text-sm text-[var(--text-secondary)]">Share your SignBridge profile instantly</p>
        </div>
        <div className="flex gap-3 w-full">
          <button className="flex-1 py-3 rounded-2xl font-medium text-sm bg-[var(--bg-secondary)] text-[var(--text-primary)] flex items-center justify-center gap-2 transition hover:bg-[var(--bg-tertiary)]">
            <Download className="h-4 w-4" />
            Save
          </button>
          <button
            onClick={handleCopy}
            className="flex-1 py-3 rounded-2xl font-medium text-sm bg-gradient-to-r from-sky-500 to-blue-600 text-white flex items-center justify-center gap-2 shadow-soft"
          >
            {copied ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Link
              </>
            )}
          </button>
        </div>
      </div>

      {/* Profile Preview */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-4 mb-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white text-xl font-bold shadow-lg">
            A
          </div>
          <div>
            <p className="font-semibold text-[var(--text-primary)]">Alex Johnson</p>
            <p className="text-sm text-[var(--text-secondary)]">SignBridge User</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="badge badge-success">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Verified
          </span>
          <span className="badge bg-sky-100 text-sky-800">
            <Smartphone className="h-3 w-3 mr-1" />
            Mobile App
          </span>
          <span className="badge bg-violet-100 text-violet-800">
            <RefreshCw className="h-3 w-3 mr-1" />
            Active
          </span>
        </div>
      </div>
    </div>
  );
};

export default QRShare;
