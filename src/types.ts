export type StockSymbol = 'HPG' | 'SSI' | 'VNM' | 'VIC' | 'FPT' | 'MWG' | 'TCB';

export interface StockInfo {
  symbol: StockSymbol;
  name: string;
  vnName: string;
  sector: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  high: number;
  low: number;
  open: number;
}

export interface Candle {
  time: string; // YYYY-MM-DD
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface TechnicalIndicators {
  rsi: number;
  rsiStatus: 'oversold' | 'overbought' | 'neutral';
  macd: {
    macdLine: number;
    signalLine: number;
    histogram: number;
    trend: 'bullish_cross' | 'bearish_cross' | 'neutral';
  };
  bb: {
    upper: number;
    middle: number;
    lower: number;
    status: 'above_upper' | 'below_lower' | 'inside';
  };
}

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  source: 'CafeF' | 'Vietstock' | 'Báo Đầu Tư' | 'Bloomberg VN';
  url: string;
  publishTime: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  reliability: number; // percentage (e.g. 100 for whitelist CafeF, 85 for blog, etc.)
}

export interface AdvisoryReport {
  id: string;
  stockSymbol: StockSymbol;
  timestamp: string;
  currentPrice: number;
  indicators: TechnicalIndicators;
  sourceNews: NewsArticle[];
  generatedAnalysis: string; // Markdown text from Gemini
  editedAnalysis?: string; // If edited by Broker
  status: 'pending_review' | 'approved' | 'rejected';
  recommendation: 'STRONG_BUY' | 'BUY' | 'HOLD' | 'SELL' | 'STRONG_SELL';
  approvedAt?: string;
  sentChannels?: string[];
  clientCount?: number;
}

export interface AlertSignal {
  id: string;
  stockSymbol: StockSymbol;
  type: 'STRONG_BUY' | 'STRONG_SELL';
  price: number;
  triggerCondition: string;
  timestamp: string;
  isRead: boolean;
}

export interface SystemLog {
  id: string;
  timestamp: string;
  category: 'CRAWLER' | 'COMPUTATION' | 'AI_AGENT' | 'SECURITY' | 'NOTIFICATION';
  message: string;
  level: 'info' | 'success' | 'warn' | 'error';
}

export interface UserSession {
  userId: string;
  username: string;
  role: 'Trader_Broker';
  jwtToken: string;
  awsSessionExpires: string;
}
