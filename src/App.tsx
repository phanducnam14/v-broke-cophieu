import React, { useState, useEffect, useRef } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  Activity, 
  Lock, 
  Shield, 
  Search, 
  Send, 
  Cpu, 
  BookOpen, 
  MessageSquare, 
  CheckCircle, 
  AlertTriangle, 
  LogOut, 
  X, 
  RefreshCw, 
  Edit, 
  Check, 
  FileText,
  User,
  ExternalLink,
  ChevronRight,
  Database,
  Terminal,
  Layers,
  Sparkles,
  BarChart2,
  FileDigit,
  Key
} from 'lucide-react';
import { 
  StockSymbol, 
  StockInfo, 
  Candle, 
  TechnicalIndicators, 
  NewsArticle, 
  AdvisoryReport, 
  AlertSignal, 
  SystemLog, 
  UserSession 
} from './types';

export default function App() {
  // Session authentication state (Amazon Cognito simulated token)
  const [session, setSession] = useState<UserSession | null>({
    userId: 'aws-user-89h1f29',
    username: 'Nguyễn Đức Nam (Administrator)',
    role: 'Trader_Broker',
    jwtToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.aws_cognito_simulated_token_2026',
    awsSessionExpires: new Date(Date.now() + 3600000 * 8).toISOString()
  });

  const [authForm, setAuthForm] = useState({ username: 'admin', password: '123456' });
  const [authError, setAuthError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginStep, setLoginStep] = useState(0);

  // Stock databases
  const [stocks, setStocks] = useState<StockInfo[]>([]);
  const [selectedSymbol, setSelectedSymbol] = useState<StockSymbol>('HPG');
  
  // Selected stock details
  const [activeHistory, setActiveHistory] = useState<Candle[]>([]);
  const [activeIndicators, setActiveIndicators] = useState<TechnicalIndicators | null>(null);
  const [activeNews, setActiveNews] = useState<NewsArticle[]>([]);
  const [isLoadingActive, setIsLoadingActive] = useState(false);
  
  // AI report states
  const [activeReport, setActiveReport] = useState<AdvisoryReport | null>(null);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [aiStep, setAiStep] = useState(0);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editedMarkdown, setEditedMarkdown] = useState('');
  const [selectedChannels, setSelectedChannels] = useState<string[]>(['Telegram', 'Email_Newsletter']);
  const [isApproving, setIsApproving] = useState(false);

  // Logs & security configurations
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [alerts, setAlerts] = useState<AlertSignal[]>([]);
  const [systemAlertMessage, setSystemAlertMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Technical Chart controls
  const [showBB, setShowBB] = useState(true);
  const [showVolume, setShowVolume] = useState(true);
  const [showMACD, setShowMACD] = useState(true);
  const [showRSI, setShowRSI] = useState(true);
  const [hoveredCandle, setHoveredCandle] = useState<number | null>(null);
  
  // Active UI tab
  const [activeTab, setActiveTab] = useState<'chart' | 'radar' | 'aws'>('chart');

  // Trigger loading stocks on mount or session change
  useEffect(() => {
    if (session) {
      fetchStockDb();
      fetchSystemLogs();
      const interval = setInterval(() => {
        fetchSystemLogsQuiet();
      }, 10000); // refresh logs and alerts every 10s
      return () => clearInterval(interval);
    }
  }, [session]);

  // Load symbo-specific details when symbol changes
  useEffect(() => {
    if (session && selectedSymbol) {
      fetchStockDetails(selectedSymbol);
    }
  }, [selectedSymbol, session]);

  const fetchStockDb = async () => {
    try {
      const response = await fetch('/api/stock/list');
      if (response.ok) {
        const data = await response.json();
        setStocks(data);
      }
    } catch (e) {
      console.error('Error fetching stock list:', e);
    }
  };

  const fetchSystemLogs = async () => {
    try {
      const response = await fetch('/api/system/logs');
      if (response.ok) {
        const data = await response.json();
        setLogs(data.logs);
        setAlerts(data.alerts);
      }
    } catch (e) {
      console.error('Error logs:', e);
    }
  };

  const fetchSystemLogsQuiet = async () => {
    try {
      const response = await fetch('/api/system/logs');
      if (response.ok) {
        const data = await response.json();
        setLogs(data.logs);
        
        // Check for new unread alerts
        const currentAlerts = data.alerts as AlertSignal[];
        const hasNew = currentAlerts.some(a => !a.isRead && !alerts.some(old => old.id === a.id));
        if (hasNew) {
          const fresh = currentAlerts.find(a => !a.isRead && !alerts.some(old => old.id === a.id));
          if (fresh) {
            setSystemAlertMessage(`Cảnh báo hệ thống: Phát hiện tín hiệu giá mạnh cho mã ${fresh.stockSymbol} với khuyến nghị [${fresh.type.replace('_', ' ')}]`);
          }
        }
        setAlerts(currentAlerts);
      }
    } catch (e) {
      // quiet fail
    }
  };

  const clearAlertBadge = async () => {
    try {
      const response = await fetch('/api/alerts/clear', { method: 'POST' });
      if (response.ok) {
        fetchSystemLogs();
        setSystemAlertMessage(null);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchStockDetails = async (symbol: StockSymbol) => {
    setIsLoadingActive(true);
    try {
      const response = await fetch(`/api/stock/history/${symbol}`);
      if (response.ok) {
        const data = await response.json();
        setActiveHistory(data.history);
        setActiveIndicators(data.indicators);
        setActiveNews(data.news);
        // Reset report when changing stocks unless we already generated one
        setActiveReport(null);
        setIsEditMode(false);
      }
    } catch (e) {
      console.error('Error details:', e);
    } finally {
      setIsLoadingActive(false);
    }
  };

  // Auth Handler with animated security pipeline
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setIsLoggingIn(true);
    setLoginStep(1);

    // Animation steps for credentials verification
    const runStep = (num: number, delay: number) => {
      return new Promise<void>((resolve) => {
        setTimeout(() => {
          setLoginStep(num);
          resolve();
        }, delay);
      });
    };

    try {
      await runStep(2, 600); // 2: "Gọi API Gateway & Cognito User Pool..."
      await runStep(3, 800); // 3: "Chứng thực Token JWT từ máy chủ bảo mật..."
      await runStep(4, 500); // 4: "Tải khóa nhạy cảm AWS SSM Parameter Store vĩnh viễn..."

      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authForm)
      });

      if (response.ok) {
        const data = await response.json();
        setSession(data);
        localStorage.setItem('aws_broker_session', JSON.stringify(data));
      } else {
        const data = await response.json();
        setAuthError(data.message || 'Sai thông tin tài khoản đăng nhập!');
        setIsLoggingIn(false);
      }
    } catch (err) {
      setAuthError('Không thể kết nối máy chủ AWS auth.');
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => {
    setSession(null);
    localStorage.removeItem('aws_broker_session');
  };

  // Generate Report via server-side Gemini API (acting as Claude/Bedrock flow)
  const triggerAIAnalysis = async () => {
    setIsGeneratingAI(true);
    setAiStep(1); // 1: "Khởi tạo EventBridge trigger & Lambda-Crawler tin tức..."

    const waitStep = (num: number, t: number) => {
      return new Promise<void>((resolve) => {
         setTimeout(() => { setAiStep(num); resolve(); }, t);
      });
    };

    try {
      await waitStep(2, 700); // 2: "Vận hành AWS Lambda tính toán chỉ số RSI, MACD & Bollinger Bands..."
      await waitStep(3, 800); // 3: "Nạp ngữ cảnh tin tức tài chính White-list chống ảo tưởng (RAG Grounding)..."
      await waitStep(4, 900); // 4: "Triệu gọi Amazon Bedrock Agent (Gemini-3.5-Flash) phân tích chuyên sâu..."

      const response = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symbol: selectedSymbol })
      });

      if (response.ok) {
        const data = await response.json();
        setActiveReport(data.report);
        setEditedMarkdown(data.report.generatedAnalysis);
        
        if (data.logs) {
          setLogs(data.logs);
        }
        
        if (data.warning) {
          console.log(data.warning);
        }
      } else {
        alert('Lỗi tạo phân phân tích của mô hình AI Bedrock.');
      }
    } catch (e) {
      console.error(e);
      alert('Không thể hoàn tất AI Agent Workflow.');
    } finally {
      setIsGeneratingAI(false);
      setAiStep(0);
    }
  };

  // Submit approved analysis to clients
  const approveAndBroadcast = async () => {
    if (!activeReport) return;
    setIsApproving(true);
    
    // Simulating KMS Encryption and message broadcasting
    await new Promise(r => setTimeout(r, 1200));

    try {
      const response = await fetch('/api/report/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportId: activeReport.id,
          editedAnalysis: editedMarkdown,
          channels: selectedChannels
        })
      });

      if (response.ok) {
        const data = await response.json();
        setActiveReport(data.report);
        setLogs(data.logs);
        setIsEditMode(false);
        setSystemAlertMessage(`Đã gửi báo cáo phân tích mã ${selectedSymbol} thành công tới khách hàng!`);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsApproving(false);
    }
  };

  const getStatusBadge = (rec: string) => {
    switch (rec) {
      case 'STRONG_BUY':
        return <span className="bg-emerald-950 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded text-xs font-bold whitespace-nowrap">MUA MẠNH</span>;
      case 'BUY':
        return <span className="bg-emerald-900/40 text-emerald-300 border border-emerald-500/20 px-2 py-0.5 rounded text-xs font-medium whitespace-nowrap font-semibold">KHUYẾN NGHỊ MUA</span>;
      case 'HOLD':
        return <span className="bg-amber-950 text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded text-xs font-medium whitespace-nowrap">NẮM GIỮ</span>;
      case 'SELL':
        return <span className="bg-rose-900/40 text-rose-300 border border-rose-500/20 px-2 py-0.5 rounded text-xs font-medium whitespace-nowrap font-semibold">CÂN NHẮC BÁN</span>;
      case 'STRONG_SELL':
        return <span className="bg-rose-950 text-rose-400 border border-rose-500/30 px-2 py-0.5 rounded text-xs font-bold whitespace-nowrap">BÁN MẠNH</span>;
      default:
        return <span className="bg-zinc-800 text-zinc-300 px-2 py-0.5 rounded text-xs whitespace-nowrap">THEO DÕI</span>;
    }
  };

  // Filter stocks
  const filteredStocks = stocks.filter(s => 
    s.symbol.includes(searchQuery.toUpperCase()) || 
    s.vnName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedStockObj = stocks.find(s => s.symbol === selectedSymbol);

  // Candlestick rendering calculations
  // Max/min of history
  const closes = activeHistory.map(h => h.close);
  const highs = activeHistory.map(h => h.high);
  const lows = activeHistory.map(h => h.low);
  const volumes = activeHistory.map(h => h.volume);

  const maxPrice = Math.max(...highs, activeIndicators?.bb.upper || 0) * 1.01;
  const minPrice = Math.min(...lows, activeIndicators?.bb.lower || Infinity) * 0.99;
  const priceRange = maxPrice - minPrice;

  const maxVolume = Math.max(...volumes) || 1;

  // Custom formatted renderer for safety citations in markdown
  const renderFormattedMarkdown = (text: string) => {
    return text.split('\n').map((line, idx) => {
      if (line.startsWith('### ')) {
        return <h3 key={idx} className="text-lg font-bold text-slate-100 mt-4 mb-2 border-b border-slate-700/50 pb-1">{line.replace('### ', '')}</h3>;
      }
      if (line.startsWith('#### ')) {
        return <h4 key={idx} className="text-md font-bold text-amber-400/90 mt-3 mb-1.5">{line.replace('#### ', '')}</h4>;
      }
      if (line.startsWith('* ')) {
        // highlight quotes or source citations
        const content = line.replace('* ', '');
        const isCitation = content.includes('CafeF') || content.includes('Vietstock') || content.includes('Báo Đầu Tư') || content.includes('tin tức');
        return (
          <li key={idx} className={`ml-4 list-disc text-sm text-slate-300 py-0.5 ${isCitation ? 'border-l-2 border-emerald-500/40 pl-2 bg-emerald-950/10' : ''}`}>
            {content}
          </li>
        );
      }
      if (line.startsWith('📢 ')) {
        return (
          <div key={idx} className="bg-slate-900 border border-amber-600/30 p-3 rounded-lg my-3 text-slate-200 text-sm font-mono border-l-4 border-l-amber-500 shadow-inner">
            {line}
          </div>
        );
      }
      if (line.trim() === '---') {
        return <hr key={idx} className="border-slate-800 my-4" />;
      }
      return line.trim() ? <p key={idx} className="text-sm text-slate-300 leading-relaxed mb-2">{line}</p> : <div key={idx} className="h-2" />;
    });
  };

  // 1. Giao diện Login Cognito User Pool
  if (!session) {
    return (
      <div id="root-login" className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-4 relative overflow-hidden text-slate-200 selection:bg-amber-500 selection:text-slate-950">
        
        {/* Background grids decoration matching the premium clean mood */}
        <div className="absolute inset-0 z-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-25"></div>
        
        {/* Ambient colored glowing highlights */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none"></div>

        <div className="w-full max-w-md bg-slate-900/80 border border-slate-800/80 rounded-2xl p-8 backdrop-blur-md relative z-10 shadow-2xl">
          
          <div className="text-center mb-6">
            <div className="inline-flex justify-center items-center bg-gradient-to-br from-cyan-950 to-slate-950 border border-cyan-500/30 w-12 h-12 rounded-xl mb-4 relative shadow-lg">
              <Shield className="w-6 h-6 text-cyan-400 absolute animate-pulse" />
            </div>
            
            <h1 className="text-2xl font-bold tracking-tight text-white mb-1 bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
              V-Advisor Platform
            </h1>
            <p className="text-slate-400 text-xs">
              Hệ thống tư vấn chứng khoán AI Agent & AWS Serverless
            </p>
          </div>

          {isLoggingIn ? (
            <div className="py-8 text-center space-y-4">
              <div className="relative w-16 h-16 mx-auto">
                <div className="absolute inset-0 rounded-full border-t-2 border-r-2 border-cyan-400 animate-spin"></div>
                <div className="absolute inset-2 rounded-full border-b-2 border-slate-800 animate-pulse"></div>
              </div>
              
              <div className="space-y-2 mt-4">
                <p className="text-sm font-semibold text-white">Đang đăng nhập bảo mật...</p>
                <div className="text-xs text-cyan-400/80 font-mono flex flex-col items-center space-y-1">
                  <div className={`transition-all duration-300 ${loginStep >= 1 ? 'opacity-100 text-cyan-400' : 'opacity-40'}`}>
                    {loginStep >= 1 ? '✓' : '●'} Gọi máy chủ Cognito User Pool
                  </div>
                  <div className={`transition-all duration-300 ${loginStep >= 2 ? 'opacity-100 text-cyan-400' : 'opacity-40'}`}>
                    {loginStep >= 2 ? '✓' : '●'} Kiểm toán JWT token mã hóa đầu cuối
                  </div>
                  <div className={`transition-all duration-300 ${loginStep >= 3 ? 'opacity-100 text-cyan-400' : 'opacity-40'}`}>
                    {loginStep >= 3 ? '✓' : '●'} Tải khóa hệ thống SSM Parameter
                  </div>
                  <div className={`transition-all duration-300 ${loginStep >= 4 ? 'opacity-100 text-cyan-400' : 'opacity-40'}`}>
                    {loginStep >= 4 ? '✓' : '●'} Ký mã chứng thư AWS KMS mã hóa
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              {authError && (
                <div className="bg-rose-950/50 border border-rose-500/30 text-rose-300 p-3 rounded-lg text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{authError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5 font-mono">
                  Tài khoản đăng nhập (Cognito)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-500">
                    <User className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    value={authForm.username}
                    onChange={(e) => setAuthForm({ ...authForm, username: e.target.value })}
                    required
                    placeholder="admin"
                    className="w-full pl-10 pr-3 py-2 bg-slate-950 text-slate-100 rounded-lg border border-slate-800 text-sm focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 placeholder-slate-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5 font-mono">
                  Mật khẩu bảo mật
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-500">
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    type="password"
                    value={authForm.password}
                    onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                    required
                    placeholder="••••••••"
                    className="w-full pl-10 pr-3 py-2 bg-slate-950 text-slate-100 rounded-lg border border-slate-800 text-sm focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 placeholder-slate-700"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full bg-cyan-600 hover:bg-cyan-500 active:bg-cyan-700 text-white py-2 rounded-lg text-sm font-bold transition duration-200 flex justify-center items-center gap-2 shadow-lg shadow-cyan-950/60"
                >
                  <Key className="w-4 h-4" />
                  Xác thực Cognito & Đăng nhập
                </button>
              </div>

              <div className="mt-4 p-3 bg-slate-950/80 border border-slate-800 rounded-lg text-[11px] leading-relaxed text-slate-400">
                <div className="font-bold text-amber-500 flex items-center gap-1 mb-1 font-mono">
                  <Key className="w-3" /> THÔNG TIN TRUY CẬP ĐỒ ÁN (PRESETS):
                </div>
                <div>• Tài khoản Admin: <code className="text-cyan-400 font-mono">admin</code> (Cognito Root)</div>
                <div>• Tài khoản Broker: <code className="text-cyan-400 font-mono">trader@awsadvisor.com</code> (Cognito ID)</div>
                <div>• Mật khẩu: <code className="text-cyan-400 font-mono">123456</code></div>
              </div>
            </form>
          )}
        </div>
        
        {/* Footer info showing AWS compliance */}
        <p className="text-[11px] text-slate-600 mt-8 text-center font-mono max-w-sm">
          AWS Security Verified • Amazon Cognito Auth Token v1.2 • Zero Trust Principle
        </p>
      </div>
    );
  }

  // 2. Giao diện chính của Dashboard Broker Cockpit
  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col selection:bg-amber-500 selection:text-slate-950 font-sans">
      
      {/* Floating global warning banner for unread signals or actions */}
      {systemAlertMessage && (
        <div className="bg-amber-500 text-slate-950 transition-all duration-300">
          <div className="max-w-7xl mx-auto px-4 py-2 flex justify-between items-center text-xs font-bold">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 animation-bounce" />
              <span>{systemAlertMessage}</span>
            </span>
            <button 
              onClick={() => setSystemAlertMessage(null)} 
              className="hover:bg-amber-600 p-1 rounded transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Header Panel */}
      <header className="border-b border-slate-900 bg-slate-900/60 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col md:flex-row justify-between items-center gap-3">
          
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-cyan-600 to-slate-900 border border-cyan-500/20 p-2 rounded-xl">
              <TrendingUp className="w-6 h-6 text-cyan-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold text-white tracking-tight">V-BROKER AI COCKPIT</h1>
                <span className="bg-cyan-950 text-cyan-400 border border-cyan-500/30 text-[9px] px-1.5 py-0.2 rounded font-mono font-bold uppercase tracking-wider">AWS Serverless</span>
              </div>
              <p className="text-slate-400 text-xs">Mô hình Phân tích Kỹ thuật & Phát Cảnh báo Giá tối ưu AI</p>
            </div>
          </div>

          {/* Security & Infrastructure Status bar */}
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-slate-400">
            <span className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-full text-emerald-400">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
              Cognito Active
            </span>
            <span className="bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-full text-cyan-400 flex items-center gap-1">
              <Shield className="w-3" /> SSM Secured
            </span>
            <span className="bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-full text-amber-400 hidden lg:inline-block">
              ap-southeast-1 (Singapore)
            </span>
            <span className="bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-full text-slate-400">
              Rate Limit: 10/s
            </span>
            
            {/* Alerts count badge */}
            {alerts.filter(a => !a.isRead).length > 0 && (
              <button 
                onClick={clearAlertBadge}
                className="bg-rose-950 text-rose-400 border border-rose-500/30 px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 hover:bg-rose-900 transition"
              >
                <AlertTriangle className="w-3 animate-bounce" />
                {alerts.filter(a => !a.isRead).length} MỚI
              </button>
            )}

            <div className="h-5 w-px bg-slate-800 mx-1 hidden md:block"></div>

            <div className="flex items-center gap-2 bg-slate-950 px-3 py-1 rounded-lg border border-slate-800">
              <User className="w-3.5 h-3.5 text-cyan-400" />
              <span className="text-slate-300 font-medium font-sans truncate max-w-[120px]">{session.username}</span>
              <button onClick={handleLogout} className="text-slate-500 hover:text-rose-400 p-0.5 rounded transition" title="Log out session">
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

        </div>
      </header>

      {/* Main Workspace Frame */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
        
        {/* Left Column: Stocks Picker, Filter, Alerts list (Width: 3/12 cols) */}
        <section id="col-market" className="lg:col-span-3 flex flex-col gap-4">
          
          {/* Ticker Search & Filter Card */}
          <div className="bg-slate-900/60 border border-slate-900 rounded-xl p-3 shadow-md">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono mb-2 flex items-center gap-1.5">
              <Activity className="w-3.5 text-cyan-400" /> Bảng Giám sát VN30
            </h2>
            <div className="relative">
              <span className="absolute left-2.5 top-2.5 text-slate-500">
                <Search className="w-3.5 h-3.5" />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm mã (HPG, SSI, FPT...)"
                className="w-full bg-slate-950 pl-8 pr-3 py-1.5 bg-slate-950/80 rounded-lg text-xs text-white border border-slate-800 focus:outline-none focus:border-cyan-500 placeholder-slate-600"
              />
            </div>
          </div>

          {/* Stocks Scrollable List */}
          <div className="bg-slate-900/60 border border-slate-900 rounded-xl flex-1 max-h-[300px] lg:max-h-[500px] overflow-y-auto shadow-md custom-scrollbar">
            <div className="divide-y divide-slate-950">
              {filteredStocks.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-500 font-mono">Không tìm thấy mã khớp</div>
              ) : (
                filteredStocks.map((stock) => {
                  const isActive = stock.symbol === selectedSymbol;
                  const isUp = stock.change >= 0;
                  return (
                    <div
                      key={stock.symbol}
                      onClick={() => setSelectedSymbol(stock.symbol)}
                      className={`p-3 cursor-pointer transition flex items-center justify-between hover:bg-slate-800/40 relative ${isActive ? 'bg-slate-800 border-l-4 border-l-cyan-400' : ''}`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-bold text-white font-mono">{stock.symbol}</span>
                          <span className="text-[10px] text-slate-500 truncate max-w-[80px]" title={stock.name}>{stock.vnName}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          Vol: {(stock.volume / 1000000).toFixed(1)}M CP
                        </div>
                      </div>

                      <div className="text-right flex flex-col items-end gap-1">
                        <span className="text-xs font-bold font-mono text-slate-100">
                          {stock.price.toLocaleString()}
                        </span>
                        <span className={`text-[10px] font-bold font-mono px-1.5 py-0.5 rounded ${isUp ? 'text-emerald-400 bg-emerald-950/40' : 'text-rose-400 bg-rose-950/40'}`}>
                          {isUp ? '+' : ''}{stock.changePercent}%
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Real-time Alerts Panel */}
          <div className="bg-slate-900/60 border border-slate-900 rounded-xl p-3 shadow-md flex flex-col gap-2">
            <div className="flex justify-between items-center border-b border-slate-800 pb-1.5">
              <h2 className="text-xs font-bold text-rose-400 uppercase tracking-widest font-mono flex items-center gap-1.5">
                <AlertTriangle className="w-3.5" /> Luồng Cảnh báo AI
              </h2>
              {alerts.length > 0 && (
                <span className="text-[9px] font-mono bg-rose-950 text-rose-400 border border-rose-500/30 px-1 rounded">TRỰC TUYẾN</span>
              )}
            </div>
            <div className="space-y-2 max-h-[160px] overflow-y-auto custom-scrollbar">
              {alerts.length === 0 ? (
                <div className="text-center text-[11px] text-slate-600 font-mono pointer-events-none py-4">Chưa ghi nhận tín hiệu đột biến</div>
              ) : (
                alerts.map((alt) => {
                  const isSell = alt.type === 'STRONG_SELL';
                  return (
                    <div 
                      key={alt.id}
                      onClick={() => setSelectedSymbol(alt.stockSymbol)} 
                      className={`p-2 rounded-lg cursor-pointer border hover:border-slate-700 transition ${isSell ? 'bg-rose-950/25 border-rose-500/10 hover:bg-rose-950/40' : 'bg-emerald-950/20 border-emerald-500/10 hover:bg-emerald-950/30'}`}
                    >
                      <div className="flex justify-between items-center text-[10px]">
                        <span className="font-bold text-white font-mono bg-slate-900 px-1 py-0.2 rounded border border-slate-850">{alt.stockSymbol}</span>
                        <span className="text-slate-500 font-mono">{alt.timestamp.split('T')[1].slice(0, 5)}</span>
                      </div>
                      <div className="text-[11px] font-bold mt-1 text-slate-200">
                        Giá: {alt.price.toLocaleString()} VND • {isSell ? '🔴 BÁN MẠNH' : '🟢 MUA MẠNH'}
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-1">{alt.triggerCondition}</p>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </section>

        {/* Center Column: Advanced Chart & Deep stats (Width: 5/12 cols) */}
        <section id="col-chart" className="lg:col-span-5 flex flex-col gap-4">
          
          {/* Active stock presentation header */}
          {selectedStockObj && (
            <div className="bg-slate-900/60 border border-slate-900 rounded-xl p-3 shadow-md flex justify-between items-center">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xl font-black text-white font-mono tracking-tight">{selectedStockObj.symbol}</span>
                  <span className="text-sm text-slate-350 font-semibold">{selectedStockObj.name}</span>
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  Ngành: <span className="text-slate-300">{selectedStockObj.sector}</span>
                </div>
              </div>

              <div className="text-right">
                <div className="text-lg font-black text-slate-100 font-mono">
                  {selectedStockObj.price.toLocaleString()}
                </div>
                <div className={`text-xs font-bold font-mono ${selectedStockObj.change >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {selectedStockObj.change >= 0 ? '▲ +' : '▼ '}{selectedStockObj.change.toLocaleString()} ({selectedStockObj.changePercent}%)
                </div>
              </div>
            </div>
          )}

          {/* Interactive Chart Core Block */}
          <div className="bg-slate-900/60 border border-slate-900 rounded-xl p-3 flex-1 flex flex-col gap-3 relative shadow-md">
            
            {/* Chart Control Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2 text-xs">
                <button 
                  onClick={() => setActiveTab('chart')} 
                  className={`px-3 py-1 bg-slate-950 font-bold rounded-lg border leading-none transition duration-150 text-[11px] ${activeTab === 'chart' ? 'border-cyan-500 text-cyan-400 bg-cyan-950/20' : 'border-slate-800 text-slate-400 hover:text-slate-300'}`}
                >
                  Đồ Thị Nến Kỹ Thuật
                </button>
                <button 
                  onClick={() => setActiveTab('aws')} 
                  className={`px-3 py-1 bg-slate-950 font-bold rounded-lg border leading-none transition duration-150 text-[11px] ${activeTab === 'aws' ? 'border-amber-500 text-amber-400 bg-amber-950/20' : 'border-slate-800 text-slate-400 hover:text-slate-300'}`}
                >
                  Kiến trúc Serverless AWS
                </button>
              </div>

              {activeTab === 'chart' && (
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                  <button 
                    onClick={() => setShowBB(!showBB)} 
                    className={`px-2 py-0.5 rounded border transition ${showBB ? 'bg-cyan-950 text-cyan-400 border-cyan-500/40' : 'bg-slate-950 text-slate-600 border-slate-800'}`}
                  >
                    B-Bands
                  </button>
                  <button 
                    onClick={() => setShowVolume(!showVolume)} 
                    className={`px-2 py-0.5 rounded border transition ${showVolume ? 'bg-indigo-950 text-indigo-400 border-indigo-500/40' : 'bg-slate-950 text-slate-600 border-slate-800'}`}
                  >
                    Volume
                  </button>
                  <button 
                    onClick={() => setShowMACD(!showMACD)} 
                    className={`px-2 py-0.5 rounded border transition ${showMACD ? 'bg-amber-950 text-amber-400 border-amber-500/40' : 'bg-slate-950 text-slate-600 border-slate-800'}`}
                  >
                    MACD
                  </button>
                  <button 
                    onClick={() => setShowRSI(!showRSI)} 
                    className={`px-2 py-0.5 rounded border transition ${showRSI ? 'bg-pink-950 text-pink-400 border-pink-500/40' : 'bg-slate-950 text-slate-600 border-slate-800'}`}
                  >
                    RSI
                  </button>
                </div>
              )}
            </div>

            {isLoadingActive ? (
              <div className="flex-1 flex flex-col justify-center items-center py-12 gap-2 text-slate-500">
                <RefreshCw className="w-8 h-8 animate-spin text-cyan-500" />
                <span className="text-xs font-mono">Đang tải biểu đồ và dữ liệu phân tích kỹ thuật...</span>
              </div>
            ) : activeTab === 'chart' ? (
              <div className="flex-1 flex flex-col gap-2 select-none relative">
                
                {/* SVG Live Interactive Candlestick Chart */}
                <div className="flex-1 min-h-[220px] bg-slate-950/80 border border-slate-950 rounded-lg p-2 relative overflow-hidden">
                  
                  {activeHistory.length > 0 && (
                    <svg className="w-full h-full" viewBox="0 0 500 240" preserveAspectRatio="none">
                      
                      {/* Grid Horizontal Guidelines */}
                      <line x1="0" y1="40" x2="500" y2="40" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="2,2" />
                      <line x1="0" y1="100" x2="500" y2="100" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="2,2" />
                      <line x1="0" y1="160" x2="500" y2="160" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="2,2" />
                      <line x1="0" y1="210" x2="500" y2="210" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="2,2" />

                      {/* Bollinger bands Shaded area representation */}
                      {showBB && activeIndicators && (() => {
                        const points: string[] = [];
                        const lowerPoints: string[] = [];
                        const widthStep = 500 / 30;

                        activeHistory.forEach((item, index) => {
                          const x = index * widthStep + widthStep / 2;
                          // Project Upper Band relative to center 
                          const ubOffset = (activeIndicators.bb.upper - item.close) * 0.05;
                          const lbOffset = (item.close - activeIndicators.bb.lower) * 0.05;

                          const yUpper = 120 - ((item.close + ubOffset - minPrice) / priceRange) * 160;
                          const yLower = 120 - ((item.close - lbOffset - minPrice) / priceRange) * 160;

                          points.push(`${x},${Math.max(10, Math.min(230, yUpper))}`);
                          lowerPoints.unshift(`${x},${Math.max(10, Math.min(230, yLower))}`);
                        });

                        const polygonPoints = [...points, ...lowerPoints].join(' ');
                        return (
                          <>
                            <polygon points={polygonPoints} fill="rgba(6, 182, 212, 0.05)" />
                            {/* Line Upper border & lower border */}
                            <polyline points={points.join(' ')} fill="none" stroke="rgba(6, 182, 212, 0.25)" strokeWidth="0.8" />
                            <polyline points={lowerPoints.reverse().join(' ')} fill="none" stroke="rgba(6, 182, 212, 0.25)" strokeWidth="0.8" />
                          </>
                        );
                      })()}

                      {/* Moving average simulated curve */}
                      {(() => {
                        const points = activeHistory.map((item, index) => {
                          const widthStep = 500 / 30;
                          const x = index * widthStep + widthStep / 2;
                          const y = 220 - ((item.close - minPrice) / priceRange) * 180;
                          return `${x},${y}`;
                        }).join(' ');
                        return <polyline points={points} fill="none" stroke="#6366f1" strokeWidth="1.2" strokeDasharray="1,1" opacity="0.6" />;
                      })()}

                      {/* Draw Candlesticks */}
                      {activeHistory.map((candle, idx) => {
                        const widthStep = 500 / 30;
                        const x = idx * widthStep + widthStep / 2;
                        const isGreen = candle.close >= candle.open;
                        const strokeColor = isGreen ? '#34d399' : '#f87171';
                        const fillColor = isGreen ? '#059669' : '#dc2626';

                        // coordinate calculations
                        const yClose = 220 - ((candle.close - minPrice) / priceRange) * 180;
                        const yOpen = 220 - ((candle.open - minPrice) / priceRange) * 180;
                        const yHigh = 220 - ((candle.high - minPrice) / priceRange) * 180;
                        const yLow = 220 - ((candle.low - minPrice) / priceRange) * 180;

                        const candleTop = Math.min(yOpen, yClose);
                        const candleBottom = Math.max(yOpen, yClose);
                        const candleHeight = Math.max(2, candleBottom - candleTop);

                        return (
                          <g 
                            key={idx} 
                            onMouseEnter={() => setHoveredCandle(idx)}
                            onMouseLeave={() => setHoveredCandle(null)}
                            className="cursor-pointer"
                          >
                            {/* Low to high Shadow wick line */}
                            <line x1={x} y1={yHigh} x2={x} y2={yLow} stroke={strokeColor} strokeWidth="1" />
                            
                            {/* Main Candle block */}
                            <rect 
                              x={x - 4} 
                              y={candleTop} 
                              width="8" 
                              height={candleHeight} 
                              fill={fillColor} 
                              stroke={strokeColor} 
                              strokeWidth="0.7" 
                            />
                            
                            {/* Hover highlight overlay column */}
                            {hoveredCandle === idx && (
                              <rect 
                                x={x - 7} 
                                y="0" 
                                width="14" 
                                height="240" 
                                fill="rgba(255, 255, 255, 0.04)" 
                                pointerEvents="none" 
                              />
                            )}
                          </g>
                        );
                      })}
                    </svg>
                  )}

                  {/* Volume histogram overlays on bottom */}
                  {showVolume && activeHistory.length > 0 && (
                    <div className="absolute bottom-1 left-2 right-2 h-12 flex items-end gap-[1px] opacity-25 pointer-events-none">
                      {activeHistory.map((candle, idx) => {
                        const ratio = candle.volume / maxVolume;
                        const isGreen = candle.close >= candle.open;
                        return (
                          <div 
                            key={idx} 
                            style={{ height: `${ratio * 100}%` }} 
                            className={`flex-1 transition-all ${isGreen ? 'bg-emerald-500 hover:bg-emerald-400' : 'bg-rose-500 hover:bg-rose-400'}`}
                          />
                        );
                      })}
                    </div>
                  )}

                  {/* Active hovered statistics overlay box */}
                  <div className="absolute top-2 left-2 bg-slate-900/90 border border-slate-800 rounded px-2 py-1 text-[10px] font-mono leading-tight space-y-0.5">
                    {hoveredCandle !== null && activeHistory[hoveredCandle] ? (
                      <>
                        <div className="text-slate-400 border-b border-slate-800 pb-0.5 font-bold text-[9px] uppercase">Phiên: {activeHistory[hoveredCandle].time}</div>
                        <div>Mở: <span className="text-white font-bold">{activeHistory[hoveredCandle].open.toLocaleString()}</span></div>
                        <div>Đóng: <span className={activeHistory[hoveredCandle].close >= activeHistory[hoveredCandle].open ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>{activeHistory[hoveredCandle].close.toLocaleString()}</span></div>
                        <div>Cực đại: <span className="text-white">{activeHistory[hoveredCandle].high.toLocaleString()}</span></div>
                        <div>Cực tiểu: <span className="text-white">{activeHistory[hoveredCandle].low.toLocaleString()}</span></div>
                        <div>KL: <span className="text-amber-400">{(activeHistory[hoveredCandle].volume).toLocaleString()} CP</span></div>
                      </>
                    ) : (
                      <span className="text-slate-500 text-[9px]">DI CHUỘT LÊN NẾN ĐỂ XEM</span>
                    )}
                  </div>

                  {/* Chart dynamic floating price labels */}
                  <div className="absolute right-2 top-2 bg-slate-900/40 text-[9px] font-mono px-1 rounded border border-slate-800/20 text-slate-400 select-none pointer-events-none">
                    Dải BB: ({activeIndicators?.bb.upper.toLocaleString()} - {activeIndicators?.bb.lower.toLocaleString()})
                  </div>
                </div>

                {/* Optional MACD Sub-chart */}
                {showMACD && activeIndicators && (
                  <div className="h-14 bg-slate-950/80 border border-slate-950 rounded-lg p-1.5 flex flex-col justify-between font-mono relative">
                    <span className="absolute top-1 left-2 text-[8px] text-slate-500 font-bold tracking-widest uppercase">Chỉ báo MACD (12, 26, 9)</span>
                    <div className="flex justify-between text-[8px] text-slate-400">
                      <span>Line: {activeIndicators.macd.macdLine}</span>
                      <span>Signal: {activeIndicators.macd.signalLine}</span>
                      <span className={activeIndicators.macd.histogram >= 0 ? 'text-emerald-400' : 'text-rose-400'}>Hist: {activeIndicators.macd.histogram}</span>
                    </div>
                    {/* Simulated visual wave for MACD histogram */}
                    <div className="h-6 flex items-center justify-center gap-1 opacity-80 mt-1">
                      {Array.from({ length: 30 }).map((_, i) => {
                        const val = Math.sin(i / 3) * (i % 2 === 0 ? 1 : 0.7);
                        return (
                          <div 
                            key={i} 
                            style={{ 
                              height: `${Math.max(2, Math.abs(val) * 100)}%`,
                              transform: val < 0 ? 'scaleY(-1)' : 'none'
                            }}
                            className={`w-1 rounded-full ${val >= 0 ? 'bg-emerald-500' : 'bg-rose-500'}`}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Optional RSI Sub-chart */}
                {showRSI && activeIndicators && (
                  <div className="h-14 bg-slate-950/80 border border-slate-950 rounded-lg p-1.5 flex flex-col justify-between font-mono relative">
                    <span className="absolute top-1 left-2 text-[8px] text-slate-500 font-bold tracking-widest uppercase">Chỉ báo Sức mạnh RSI (14)</span>
                    <div className="flex justify-between items-center text-[9px] mt-2">
                      <span className="text-zinc-500 text-[8px]">Overbought &gt;70</span>
                      <span className={`text-xs font-black px-1.5 py-0.2 rounded ${activeIndicators.rsi > 70 ? 'bg-rose-950 text-rose-400' : activeIndicators.rsi < 30 ? 'bg-emerald-950 text-emerald-400' : 'bg-slate-900 text-slate-300'}`}>RSI: {activeIndicators.rsi}</span>
                      <span className="text-zinc-500 text-[8px]">Oversold &lt;30</span>
                    </div>
                    
                    {/* Horizontal threshold track bar */}
                    <div className="h-3 bg-slate-900 border border-slate-800 rounded-full relative overflow-hidden mt-1">
                      <div className="absolute top-0 bottom-0 left-[30%] right-[30%] bg-slate-850 border-r border-l border-dashed border-slate-700" />
                      {/* Active RSI marker bubble */}
                      <div 
                        style={{ left: `${activeIndicators.rsi}%` }} 
                        className={`absolute w-2 h-2 rounded-full -translate-x-1/2 top-0.5 shadow ${activeIndicators.rsi > 70 ? 'bg-rose-500 animate-ping' : activeIndicators.rsi < 30 ? 'bg-emerald-400 animate-bounce' : 'bg-cyan-400'}`}
                      />
                    </div>
                  </div>
                )}

              </div>
            ) : (
              // AWS Serverless System Architecture Diagram Mode
              <div className="flex-1 bg-slate-950/80 border border-slate-950 rounded-lg p-4 flex flex-col justify-between overflow-y-auto max-h-[350px]">
                <div>
                  <h3 className="text-sm font-bold text-white mb-2 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-amber-400" /> Sơ đồ luồng Serverless Bảo mật trên AWS
                  </h3>
                  <p className="text-xs text-slate-400 mb-4 leading-relaxed">
                    Kiến trúc được tối ưu hóa chi phí nhờ cơ chế pay-as-you-go, không thuê server cứng 24/7. Tránh dính các cuộc tấn công DDoS nhờ Rate-Limiting.
                  </p>
                </div>

                {/* Graphical AWS Pipeline boxes */}
                <div className="space-y-3 font-mono text-[11px]">
                  
                  {/* Step 1 */}
                  <div className="bg-slate-900 border border-slate-800 p-2.5 rounded-lg flex items-start gap-3 hover:border-amber-500/30 transition shadow-inner">
                    <span className="bg-amber-950 text-amber-400 border border-amber-500/20 px-1.5 py-0.5 rounded text-[9px] font-bold">1</span>
                    <div className="space-y-0.5">
                      <div className="text-slate-100 font-bold">EventBridge Cron (Quét định kỳ)</div>
                      <div className="text-slate-400 text-[10px]">Tự động bắn tín hiệu Trigger mỗi 15-30 phút để kích hoạt Agent Lambda đầu tiên. Chi phí: 0đ</div>
                    </div>
                  </div>

                  {/* Step 2 */}
                  <div className="bg-slate-900 border border-slate-800 p-2.5 rounded-lg flex items-start gap-3 hover:border-cyan-500/30 transition shadow-inner">
                    <span className="bg-cyan-950 text-cyan-400 border border-cyan-500/20 px-1.5 py-0.5 rounded text-[9px] font-bold">2</span>
                    <div className="space-y-0.5">
                      <div className="text-slate-100 font-bold">AWS Lambda Crawler + computation</div>
                      <div className="text-slate-400 text-[10px]">Cào dữ liệu thô từ trang tài chính White-list (CafeF/Vietstock). Sau đó chạy Python pandas-ta tính toán RSI, MACD & BB. Chi phí: Free-tier vĩnh viễn</div>
                    </div>
                  </div>

                  {/* Step 3 */}
                  <div className="bg-slate-900 border border-slate-800 p-2.5 rounded-lg flex items-start gap-3 hover:border-slate-500/30 transition shadow-inner">
                    <span className="bg-slate-800 text-slate-300 border border-slate-700 px-1.5 py-0.5 rounded text-[9px] font-bold">3</span>
                    <div className="space-y-0.5">
                      <div className="text-slate-100 font-bold">Amazon Bedrock (RAG Grounding)</div>
                      <div className="text-slate-400 text-[10px]">Đóng vai trò "Trí não AI". Lấy ngữ cảnh sạch do Lambda đưa sang và viết bài phân tích, tuyệt đối chống ảo tưởng tin thất thiệt. Chi phí: Bằng không khi ko dùng</div>
                    </div>
                  </div>

                  {/* Step 4 */}
                  <div className="bg-slate-900 border border-slate-800 p-2.5 rounded-lg flex items-start gap-3 hover:border-indigo-500/30 transition shadow-inner">
                    <span className="bg-indigo-950 text-indigo-400 border border-indigo-500/20 px-1.5 py-0.5 rounded text-[9px] font-bold">4</span>
                    <div className="space-y-0.5">
                      <div className="text-slate-100 font-bold">Amazon DynamoDB & KMS (Lưu trữ mã hóa)</div>
                      <div className="text-slate-400 text-[10px]">Lưu vết các báo cáo đã viết, trạng thái duyệt. Tất cả dữ liệu lưu trữ đều được mã hóa bằng Keys KMS tự động. Chi phí: 25GB miễn phí đầu</div>
                    </div>
                  </div>
                  
                </div>

                <div className="mt-4 pt-3 border-t border-slate-900 text-center">
                  <span className="text-[10px] text-slate-500 italic">Mơ hình AWS Serverless Zero-Trust Architecture bảo đảm hoạt động của doanh nghiệp</span>
                </div>
              </div>
            )}

            {/* Indicator Quick overview list */}
            {activeIndicators && (
              <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-850/50 flex items-center justify-between font-mono text-[10px] text-slate-400">
                <div className="flex items-center gap-1">
                  <Activity className="w-3.5 text-cyan-400" />
                  <span>RSI: <strong className="text-slate-200">{activeIndicators.rsi}</strong></span>
                </div>
                <div>
                  <span>Dải BB: <strong className="text-slate-200">{activeIndicators.bb.middle.toLocaleString()}</strong></span>
                </div>
                <div>
                  <span>Xu hướng MACD: <strong className={activeIndicators.macd.trend === 'bullish_cross' ? 'text-emerald-400' : 'text-rose-400'}>{activeIndicators.macd.trend === 'bullish_cross' ? 'Tăng giá' : 'Giảm giá'}</strong></span>
                </div>
              </div>
            )}

          </div>

        </section>

        {/* Right Column: AI Insights, Whitelisted News & Broker Actions (Width: 4/12 cols) */}
        <section id="col-ai" className="lg:col-span-4 flex flex-col gap-4">
          
          {/* Whitelisted reference news sources card */}
          <div className="bg-slate-900/60 border border-slate-900 rounded-xl p-3 shadow-md flex flex-col gap-2">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono border-b border-slate-800 pb-1.5 flex items-center gap-1.5">
              <BookOpen className="w-3.5 text-cyan-400" /> Nguồn tin tức White-list (RAG)
            </h2>
            <div className="space-y-2 max-h-[140px] overflow-y-auto custom-scrollbar">
              {activeNews.length === 0 ? (
                <p className="text-[11px] text-slate-600 text-center py-2 italic font-mono">Chưa nạp tin cho mã</p>
              ) : (
                activeNews.map((art) => (
                  <div key={art.id} className="p-2 bg-slate-950/80 rounded border border-slate-850/60 flex flex-col gap-1 hover:border-slate-800 transition">
                    <div className="flex justify-between items-center text-[9px] font-mono leading-none">
                      <span className="bg-slate-900 border border-slate-850 px-1 py-0.2 rounded text-cyan-400 font-bold">{art.source}</span>
                      <span className="text-emerald-400">Uy tín: {art.reliability}%</span>
                    </div>
                    <span className="text-[11px] font-bold text-slate-200 leading-snug line-clamp-2">{art.title}</span>
                    <span className="text-[9px] text-slate-500 truncate mt-0.5">{art.summary}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* AI Advisor Card: Trigger AI Analysis, Verification and Broadcaster */}
          <div className="bg-slate-900/60 border border-slate-900 rounded-xl p-3 flex-1 flex flex-col gap-3 relative shadow-md">
            
            <div className="flex justify-between items-center border-b border-slate-800 pb-1.5">
              <h2 className="text-xs font-bold text-amber-400 uppercase tracking-widest font-mono flex items-center gap-1.5">
                <Sparkles className="w-3.5 text-amber-400" /> Trợ lý phân tích AI
              </h2>
              {activeReport && (
                <span className={`text-[10px] font-mono font-bold leading-none px-1.5 py-0.5 rounded border ${activeReport.status === 'approved' ? 'bg-emerald-950 text-emerald-400 border-emerald-500/20' : 'bg-amber-950 text-amber-400 border-amber-500/20 animate-pulse'}`}>
                  {activeReport.status === 'approved' ? '✓ ĐÃ PHÁT TIN' : '⚙ ĐỢI DUYỆT'}
                </span>
              )}
            </div>

            {/* Multi-step pipeline loader during AI generation */}
            {isGeneratingAI ? (
              <div className="flex-1 flex flex-col justify-center items-center py-12 px-6 text-center gap-4">
                <div className="relative w-12 h-12">
                  <div className="absolute inset-0 rounded-full border-t-2 border-r-2 border-amber-400 animate-spin"></div>
                  <Cpu className="w-5 h-5 text-amber-400 absolute inset-3 animate-pulse" />
                </div>
                
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-white uppercase tracking-wider font-mono">AWS GenAI Client Pipeline Active</p>
                  <div className="text-[10px] text-amber-400/80 font-mono text-left space-y-1 bg-slate-950 border border-slate-900 p-3 rounded-lg w-full">
                    <div className={aiStep >= 1 ? 'text-amber-400 opacity-100' : 'opacity-40'}>
                      {aiStep >= 1 ? '✓' : '●'} Gọi Lambda-Crawler cào tin tức CafeF/Vietstock...
                    </div>
                    <div className={aiStep >= 2 ? 'text-amber-400 opacity-100' : 'opacity-40'}>
                      {aiStep >= 2 ? '✓' : '●'} Triệu hồi Lambda tính toán chỉ số RSI, MACD & BB...
                    </div>
                    <div className={aiStep >= 3 ? 'text-amber-400 opacity-100' : 'opacity-40'}>
                      {aiStep >= 3 ? '✓' : '●'} Gắn ngữ cảnh vĩ mô chống ảo tưởng (RAG)...
                    </div>
                    <div className={aiStep >= 4 ? 'text-amber-400 opacity-100' : 'opacity-40'}>
                      {aiStep >= 4 ? '✓' : '●'} Triệu gọi Amazon Bedrock (Gemini-3.5-flash)...
                    </div>
                  </div>
                </div>
              </div>
            ) : !activeReport ? (
              <div className="flex-1 flex flex-col justify-center items-center py-8 text-center px-4 gap-4">
                <div className="bg-slate-950/80 border border-slate-850 p-4 rounded-full">
                  <MessageSquare className="w-8 h-8 text-slate-500" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-350">Chưa Khởi Tạo Báo Cáo AI Cho Mã {selectedSymbol}</p>
                  <p className="text-[10px] text-slate-500 max-w-[240px] leading-relaxed mx-auto">
                    Kích hoạt hệ thống Serverless AWS, lấy số liệu chỉ chỉ báo kỹ thuật từ Lambda kết hợp tin tức vĩ mô chống bịa tin.
                  </p>
                </div>
                <button
                  onClick={triggerAIAnalysis}
                  className="bg-amber-600 hover:bg-amber-500 text-slate-950 font-extrabold text-xs tracking-wider uppercase py-2 px-4 rounded-lg shadow-lg shadow-amber-950/30 transition flex items-center gap-1.5"
                >
                  <Cpu className="w-3.5 h-3.5" /> Yêu cầu AI Lập Báo cáo
                </button>
              </div>
            ) : (
              // AI report loaded view
              <div className="flex-1 flex flex-col gap-3 max-h-[360px] overflow-y-auto custom-scrollbar">
                
                {/* Mode Controller */}
                <div className="flex justify-between items-center text-[10px] font-mono select-none">
                  <span className="text-slate-400">Trạng thái: <strong>{activeReport.status === 'approved' ? '✓ Đã gửi' : 'Chờ Broker duyệt'}</strong></span>
                  <button 
                    onClick={() => {
                      if (!isEditMode) {
                        setEditedMarkdown(activeReport.generatedAnalysis);
                      }
                      setIsEditMode(!isEditMode);
                    }}
                    disabled={activeReport.status === 'approved'}
                    className="text-cyan-400 hover:text-cyan-300 font-bold flex items-center gap-1 border border-cyan-500/20 px-2 py-0.5 rounded hover:bg-cyan-950/20 disabled:opacity-30 disabled:pointer-events-none transition"
                  >
                    <Edit className="w-3" /> {isEditMode ? 'Xem dạng Preview' : 'Sửa bài viết (Human-in-the-loop)'}
                  </button>
                </div>

                {isEditMode ? (
                  // Code input editor represent "Human-in-the-Loop"
                  <textarea
                    value={editedMarkdown}
                    onChange={(e) => setEditedMarkdown(e.target.value)}
                    className="flex-1 min-h-[160px] bg-slate-950/90 text-slate-200 border border-slate-800 p-2.5 rounded-lg text-xs leading-relaxed font-mono focus:outline-none focus:border-amber-500 custom-scrollbar"
                    placeholder="Sửa nội dung khuyến nghị..."
                  />
                ) : (
                  // Formatted preview or markdown result
                  <div className="flex-1 bg-slate-950/50 border border-slate-950 p-3 rounded-lg overflow-y-auto max-h-[220px] custom-scrollbar border-l-2 border-l-amber-500">
                    {renderFormattedMarkdown(editedMarkdown)}
                  </div>
                )}

                {/* Sub-pane to broadcast to clients */}
                <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-850 space-y-2 font-mono">
                  <div className="text-[10px] font-bold text-slate-400 border-b border-slate-850 pb-1 flex items-center gap-1">
                    <Send className="w-3 text-cyan-400" /> CHỌN KÊNH PHÁT BÁO CÁO:
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                    <label className="flex items-center gap-1.5 cursor-pointer text-slate-300">
                      <input 
                        type="checkbox" 
                        checked={selectedChannels.includes('Telegram')} 
                        onChange={(e) => {
                          if (e.target.checked) setSelectedChannels([...selectedChannels, 'Telegram']);
                          else setSelectedChannels(selectedChannels.filter(c => c !== 'Telegram'));
                        }}
                        disabled={activeReport.status === 'approved'}
                        className="accent-cyan-500" 
                      />
                      Customer Telegram Bot
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer text-slate-300">
                      <input 
                        type="checkbox" 
                        checked={selectedChannels.includes('Zalo')} 
                        onChange={(e) => {
                          if (e.target.checked) setSelectedChannels([...selectedChannels, 'Zalo']);
                          else setSelectedChannels(selectedChannels.filter(c => c !== 'Zalo'));
                        }}
                        disabled={activeReport.status === 'approved'}
                        className="accent-cyan-500" 
                      />
                      Zalo VIP Channel
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer text-slate-300">
                      <input 
                        type="checkbox" 
                        checked={selectedChannels.includes('Email_Newsletter')} 
                        onChange={(e) => {
                          if (e.target.checked) setSelectedChannels([...selectedChannels, 'Email_Newsletter']);
                          else setSelectedChannels(selectedChannels.filter(c => c !== 'Email_Newsletter'));
                        }}
                        disabled={activeReport.status === 'approved'}
                        className="accent-cyan-500" 
                      />
                      Email Newsletter
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer text-slate-300">
                      <input 
                        type="checkbox" 
                        checked={selectedChannels.includes('AWS_SES')} 
                        onChange={(e) => {
                          if (e.target.checked) setSelectedChannels([...selectedChannels, 'AWS_SES']);
                          else setSelectedChannels(selectedChannels.filter(c => c !== 'AWS_SES'));
                        }}
                        disabled={activeReport.status === 'approved'}
                        className="accent-cyan-500" 
                      />
                      AWS SES broadcast
                    </label>
                  </div>

                  <div className="pt-1.5">
                    {activeReport.status === 'approved' ? (
                      <div className="w-full bg-emerald-950/50 border border-emerald-500/40 text-emerald-400 py-1.5 rounded text-center text-xs font-bold leading-normal flex justify-center items-center gap-1 shadow">
                        <CheckCircle className="w-3.5 h-3.5" /> BÁO CÁO ĐÃ PHÁT DUYỆT AN TOÀN
                      </div>
                    ) : (
                      <button
                        onClick={approveAndBroadcast}
                        disabled={isApproving}
                        className="w-full bg-cyan-600 hover:bg-cyan-500 active:bg-cyan-700 text-white py-1.5 rounded-lg text-xs font-extrabold tracking-wider uppercase transition shadow flex justify-center items-center gap-1.5 disabled:opacity-50"
                      >
                        {isApproving ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            Đang mã hóa KMS & Bắn tín hiệu...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="w-3.5 h-3.5" />
                            Duyệt & Gửi cho Khách hàng
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Simulated refresh key button */}
            {!isGeneratingAI && activeReport && (
              <div className="flex justify-between items-center text-[10px] font-mono leading-none text-slate-500">
                <span>Mức độ RAG Grounding: <strong className="text-emerald-400">100%</strong></span>
                <button 
                  onClick={triggerAIAnalysis}
                  className="hover:text-slate-350 flex items-center gap-1 underline transition underline-offset-2"
                >
                  <RefreshCw className="w-2.5 h-2.5" /> Tạo lại báo cáo
                </button>
              </div>
            )}

          </div>

        </section>

      </main>

      {/* System trace logs & active triggers window at page bottom */}
      <footer className="border-t border-slate-900 bg-slate-900/40 p-4 mt-auto">
        <div className="max-w-7xl mx-auto space-y-3">
          
          <div className="flex justify-between items-center border-b border-slate-800/80 pb-1.5">
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 font-mono flex items-center gap-2">
              <Terminal className="w-4 h-4 text-cyan-400 animate-pulse" /> Nhật ký Vận hành AWS Security & Crawler Engine
            </h2>
            <div className="flex gap-2 text-[9px] font-mono text-slate-500">
              <span>Định lượng: Live</span>
              <span>•</span>
              <span>Encryptions: AES-256 bit S3 KMS</span>
            </div>
          </div>

          <div className="bg-slate-950 p-3 rounded-lg border border-slate-900 font-mono text-[10px] space-y-1.5 max-h-[120px] overflow-y-auto custom-scrollbar shadow-inner select-text">
            {logs.length === 0 ? (
              <div className="text-slate-600 italic py-2">Không có nhật ký ghi nhận</div>
            ) : (
              logs.map((log) => {
                const isSuccess = log.level === 'success';
                const isInfo = log.level === 'info';
                const isWarn = log.level === 'warn';
                const isError = log.level === 'error';
                
                let marker = '●';
                let textColor = 'text-slate-300';
                
                if (isSuccess) {
                  marker = '✓';
                  textColor = 'text-emerald-400';
                } else if (isWarn) {
                  marker = '⚠';
                  textColor = 'text-amber-400';
                } else if (isError) {
                  marker = '✗';
                  textColor = 'text-rose-400';
                } else if (isInfo) {
                  marker = 'ℹ';
                  textColor = 'text-cyan-400/95';
                }

                return (
                  <div key={log.id} className="flex items-start gap-2 leading-relaxed tracking-normal hover:bg-slate-900/50 p-0.5 rounded transition">
                    <span className="text-slate-600 shrink-0 select-none">[{log.timestamp.split('T')[1].slice(0, 8)}]</span>
                    <span className={`px-1 rounded-sm shrink-0 uppercase text-[8px] font-black tracking-wider ${
                      log.category === 'SECURITY' ? 'bg-cyan-950/60 text-cyan-400 border border-cyan-500/10' :
                      log.category === 'CRAWLER' ? 'bg-amber-950/60 text-amber-400 border border-amber-500/10' :
                      log.category === 'COMPUTATION' ? 'bg-zinc-900 text-zinc-300 border border-zinc-800' :
                      log.category === 'AI_AGENT' ? 'bg-slate-950 text-slate-350 border border-slate-900' :
                      'bg-indigo-950 text-indigo-400 border border-indigo-500/10'
                    }`}>
                      {log.category}
                    </span>
                    <span className={`${textColor} font-bold text-[9px] shrink-0 select-none`}>{marker}</span>
                    <span className="text-slate-300 font-sans leading-snug">{log.message}</span>
                  </div>
                );
              })
            )}
          </div>

          <div className="text-center text-[10px] text-slate-600 font-mono select-none">
            V-Advisor Platform • Designed Securely on Node.js & React 19 • Built on Google AI Studio
          </div>

        </div>
      </footer>

    </div>
  );
}
