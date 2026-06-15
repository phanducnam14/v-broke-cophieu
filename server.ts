import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { StockSymbol, StockInfo, Candle, TechnicalIndicators, NewsArticle, AdvisoryReport, AlertSignal, SystemLog } from './src/types.js';

dotenv.config();

const app = express();
const port = 3000; // ALWAYS configure port to 3000

app.use(express.json());

const __dirname = path.resolve();
app.use(express.static(path.join(__dirname, 'dist')));

// Ensure API Key exists securely using lazy initialization
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      console.warn('WARNING: GEMINI_API_KEY environment variable is not set up correctly in Secrets.');
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey || '',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// Global state in-memory simulator
const mockStockDatabase: Record<StockSymbol, StockInfo> = {
  HPG: { symbol: 'HPG', name: 'Công ty Cổ phần Tập đoàn Hòa Phát', vnName: 'Hòa Phát', sector: 'Thép & Vật liệu xây dựng', price: 28350, change: -450, changePercent: -1.56, volume: 18450000, high: 29000, low: 28100, open: 28800 },
  SSI: { symbol: 'SSI', name: 'Công ty Cổ phần Chứng khoán SSI', vnName: 'Chứng khoán SSI', sector: 'Dịch vụ Tài chính & Chứng khoán', price: 34200, change: 850, changePercent: 2.55, volume: 14200000, high: 34500, low: 33150, open: 33350 },
  VNM: { symbol: 'VNM', name: 'Công ty Cổ phần Sữa Việt Nam', vnName: 'Vinamilk', sector: 'Sản xuất thực phẩm & Sữa', price: 67100, change: 200, changePercent: 0.3, volume: 3100000, high: 67500, low: 66800, open: 66900 },
  VIC: { symbol: 'VIC', name: 'Tập đoàn Vingroup - Công ty CP', vnName: 'Vingroup', sector: 'Bất động sản & Đa ngành', price: 42100, change: -1200, changePercent: -2.77, volume: 5400000, high: 43500, low: 41800, open: 43300 },
  FPT: { symbol: 'FPT', name: 'Công ty Cổ phần FPT', vnName: 'FPT', sector: 'Công nghệ & Bán lẻ', price: 129500, change: 3500, changePercent: 2.78, volume: 4800000, high: 130000, low: 125500, open: 126000 },
  MWG: { symbol: 'MWG', name: 'Công ty Cổ phần Đầu tư Thế giới Di động', vnName: 'Thế giới Di động', sector: 'Bán lẻ hàng tiêu dùng', price: 62400, change: -1800, changePercent: -2.8, volume: 8900000, high: 64200, low: 62000, open: 64200 },
  TCB: { symbol: 'TCB', name: 'Ngân hàng TMCP Kỹ thương Việt Nam', vnName: 'Techcombank', sector: 'Ngân hàng Thương mại', price: 23600, change: 150, changePercent: 0.64, volume: 11200000, high: 23800, low: 23350, open: 23450 }
};

// Simulated news engine
const mockNewsDatabase: Record<StockSymbol, NewsArticle[]> = {
  HPG: [
    { id: 'hpg-1', title: 'Tập đoàn Hòa Phát dự kiến tăng trưởng mạnh doanh số xuất khẩu thép xây dựng quý này', summary: 'Nhu cầu xuất khẩu phục hồi tại các thị trường trọng điểm Châu Âu và Châu Mỹ, kèm theo các biện pháp phòng vệ thương mại nội địa bảo hộ giúp cải thiện biên lợi nhuận ròng.', source: 'CafeF', url: 'https://cafef.vn', publishTime: '09:00', sentiment: 'positive', reliability: 100 },
    { id: 'hpg-2', title: 'Giá quặng sắt thế giới quay đầu giảm mạnh ảnh hưởng đến chi phí tồn kho ngành thép', summary: 'Diễn biến phức tạp từ các nhà máy luyện kim Trung Quốc gây áp lực tạm thời lên giá nguyên liệu thô đầu vào toàn cầu.', source: 'Vietstock', url: 'https://vietstock.vn', publishTime: '10:15', sentiment: 'neutral', reliability: 98 },
    { id: 'hpg-3', title: 'Bộ Công Thương áp thuế chống bán phá giá thép cán nóng hỗ trợ Hòa Phát bảo vệ sân nhà', summary: 'Quyết định bất ngờ áp thuế tự vệ đối với dòng thép cuộn nhập khẩu tạo động lực tăng trưởng bền vững cho chuỗi cung ứng trong nước.', source: 'Báo Đầu Tư', url: 'https://baodautu.vn', publishTime: '14:20', sentiment: 'positive', reliability: 100 }
  ],
  SSI: [
    { id: 'ssi-1', title: 'Thanh khoản khớp lệnh HOSE vượt 1 tỷ USD mở ra cơ hội cực lớn cho các công ty chứng khoán', summary: 'Dòng tiền nội ồ ạt chảy vào kênh cổ phiếu tìm kiếm cơ hội cuối quý khi lãi suất tiết kiệm duy trì ở mức thấp.', source: 'CafeF', url: 'https://cafef.vn', publishTime: '08:30', sentiment: 'positive', reliability: 100 },
    { id: 'ssi-2', title: 'Hệ thống KRX đi vào giai đoạn vận hành chính thức tăng tốc nâng hạng thị trường', summary: 'Ủy ban Chứng khoán Nhà nước đẩy mạnh kiểm thử cuối cùng cho KRX nhằm gỡ bỏ nút thắt giao dịch ký quỹ cho cổ đông ngoại.', source: 'Báo Đầu Tư', url: 'https://baodautu.vn', publishTime: '11:00', sentiment: 'positive', reliability: 100 }
  ],
  VNM: [
    { id: 'vnm-1', title: 'Vinamilk gia tăng thị phần sữa bột trẻ em nội địa nhờ tái cấu trúc bao bì sản phẩm', summary: 'Doanh thu phân khúc sữa tươi nước và sữa chua phục hồi nhẹ nhưng chịu cạnh tranh gay gắt từ các nhãn hiệu quốc tế.', source: 'Vietstock', url: 'https://vietstock.vn', publishTime: '09:45', sentiment: 'neutral', reliability: 98 },
    { id: 'vnm-2', title: 'Chi phí sữa bột nguyên liệu thế giới tăng nhẹ bào mòn mỏng bớt biên lợi nhuận gộp của VNM', summary: 'Xu hướng khan hiếm nguồn cung nguyên liệu từ New Zealand ảnh hưởng đến kế hoạch kiểm soát giá vốn hàng bán.', source: 'Bloomberg VN', url: 'https://bloomberg.com', publishTime: '13:00', sentiment: 'negative', reliability: 95 }
  ],
  VIC: [
    { id: 'vic-1', title: 'Vingroup chính thức ra mắt tổ hợp đại đô thị mới phân khúc hạng sang tại phía Bắc', summary: 'Lượng tiền đặt cọc tăng vọt sau kỳ mở bán đầu tiên minh chứng cho sức hấp dẫn của bất động sản có pháp lý tốt.', source: 'CafeF', url: 'https://cafef.vn', publishTime: '10:00', sentiment: 'positive', reliability: 100 },
    { id: 'vic-2', title: 'Doanh số bàn giao xe điện VinFast trên thị trường quốc tế đối mặt với rào cản chính sách thuế quan', summary: 'Các quy định chứng nhận phát thải và trợ cấp bảo hộ nội địa Mỹ buộc hãng xe điện phải điều chỉnh lộ trình đầu tư nhà máy giga.', source: 'Bloomberg VN', url: 'https://bloomberg.com', publishTime: '11:45', sentiment: 'negative', reliability: 95 }
  ],
  FPT: [
    { id: 'fpt-1', title: 'FPT ký kết hợp đồng xuất khẩu phần mềm trị giá 150 triệu USD với đối tác tài chính hàng đầu Nhật Bản', summary: 'Đơn hàng dịch vụ chuyển đổi số và phát triển trợ lý ảo AI đóng góp 40% chỉ tiêu tăng trưởng doanh thu khối công nghệ.', source: 'Báo Đầu Tư', url: 'https://baodautu.vn', publishTime: '08:15', sentiment: 'positive', reliability: 100 },
    { id: 'fpt-2', title: 'Doanh thu mảng Giáo dục FPT tăng trưởng 35% nhờ mở rộng tổ hợp phân hiệu phổ thông trung học liên cấp', summary: 'Số lượng học sinh tuyển mới đạt mức kỷ lục phản ánh thương hiệu đào tạo công nghệ chất lượng cao chiếm lòng tin xã hội.', source: 'CafeF', url: 'https://cafef.vn', publishTime: '15:10', sentiment: 'positive', reliability: 100 }
  ],
  MWG: [
    { id: 'mwg-1', title: 'Bách Hóa Xanh chính thức đạt điểm hòa vốn toàn chuỗi và ghi nhận lợi nhuận dương đầu tiên', summary: 'Kế hoạch tái cấu trúc ngành hàng tươi sống và tối ưu chi phí logistics giúp biên EBITDA cải thiện đáng nể vượt kỳ vọng.', source: 'Vietstock', url: 'https://vietstock.vn', publishTime: '09:12', sentiment: 'positive', reliability: 98 },
    { id: 'mwg-2', title: 'Sức mua thiết bị di động thông minh của Thế giới Di động suy yếu do chu kỳ đổi mới sản phẩm kéo dài', summary: 'Áp lực giảm giá để kích cầu từ các chuỗi bán lẻ cạnh tranh trực tiếp bào mòn biên lợi nhuận của mảng ICT truyền thống.', source: 'Bloomberg VN', url: 'https://bloomberg.com', publishTime: '14:05', sentiment: 'negative', reliability: 95 }
  ],
  TCB: [
    { id: 'tcb-1', title: 'Techcombank dẫn đầu hệ thống về tỷ lệ tiền gửi không kỳ hạn CASA đạt mốc kỷ lục hơn 40%', summary: 'Gói giải pháp thanh toán số hóa và ưu đãi phí giao dịch khách hàng doanh nghiệp SME thu hút lượng tiền gửi nhàn rỗi lớn.', source: 'CafeF', url: 'https://cafef.vn', publishTime: '08:45', sentiment: 'positive', reliability: 100 },
    { id: 'tcb-2', title: 'Tỷ lệ nợ xấu NPL của TCB tăng nhẹ do rủi ro tín dụng phân khúc nợ bất động sản và tiêu dùng cá nhân', summary: 'Trích lập dự phòng rủi ro tín dụng tăng 15% so với cùng kỳ làm chậm tiến trình bứt phá lợi nhuận trước thuế quý này.', source: 'Báo Đầu Tư', url: 'https://baodautu.vn', publishTime: '11:20', sentiment: 'neutral', reliability: 100 }
  ]
};

// Technical report generator
let reports: AdvisoryReport[] = [];
let logs: SystemLog[] = [
  { id: 'log-1', timestamp: new Date(Date.now() - 3600000 * 3).toISOString(), category: 'SECURITY', message: 'Tạo khóa định danh AWS KMS mặc định thành công và kích hoạt mã hóa dữ liệu bảng stock_data', level: 'success' },
  { id: 'log-2', timestamp: new Date(Date.now() - 3600000 * 2.5).toISOString(), category: 'SECURITY', message: 'Khởi tạo Amazon Cognito User Pool. Đã thiết lập cơ chế xác thực JWT Token cho Dashboard', level: 'info' },
  { id: 'log-3', timestamp: new Date(Date.now() - 3600000 * 2).toISOString(), category: 'CRAWLER', message: 'AWS EventBridge cron-job kích hoạt Lambda-Crawler quét tin tức tài chính White-list từ Cafef, Vietstock', level: 'info' },
  { id: 'log-4', timestamp: new Date(Date.now() - 3600000 * 1.9).toISOString(), category: 'CRAWLER', message: 'Đã thu thập thành công 12 đầu tin tức tài chính ngành Thép, Ngân hàng, Bán lẻ. Độ tin cậy dữ liệu đầu vào: 98.5%', level: 'success' },
  { id: 'log-5', timestamp: new Date(Date.now() - 3600000 * 1.5).toISOString(), category: 'COMPUTATION', message: 'AWS Lambda (Python) thực hiện thuật toán tính chỉ số RSI, MACD, và Bollinger Bands cho 7 mã chứng khoán VN30', level: 'info' },
  { id: 'log-6', timestamp: new Date(Date.now() - 3600000 * 1.45).toISOString(), category: 'COMPUTATION', message: 'Mã HPG có chỉ báo kỹ thuật RSI đạt 72.4 (vùng Quá mua), MACD chuẩn bị cắt xuống đường tín hiệu phát tín hiệu Bán mạnh', level: 'warn' },
  { id: 'log-7', timestamp: new Date(Date.now() - 3600000 * 1.2).toISOString(), category: 'AI_AGENT', message: 'Triệu gọi Amazon Bedrock Agent (Gemini-3.5-Flash dưới cơ chế RAG) kết hợp dữ liệu kỹ thuật và tin tức vĩ mô', level: 'info' },
  { id: 'log-8', timestamp: new Date(Date.now() - 360000 * 5).toISOString(), category: 'NOTIFICATION', message: 'Phát hiện tín hiệu BÁN MẠNH cho mã VIC do RSI rơi sâu dưới 28. Đã bắn Webhook cảnh báo Telegram cho Broker', level: 'success' }
];

let alerts: AlertSignal[] = [
  { id: 'a-1', stockSymbol: 'VIC', type: 'STRONG_SELL', price: 42100, triggerCondition: 'RSI chạm 23.4 (Vực quá bán giảm mạnh) & Tin tức tiêu cực rào cản thuế xe điện Vinfast', timestamp: new Date(Date.now() - 360000 * 5).toISOString(), isRead: false },
  { id: 'a-2', stockSymbol: 'FPT', type: 'STRONG_BUY', price: 129500, triggerCondition: 'MACD Golden Cross tuần & Ký kết siêu hợp đồng 150 triệu USD thị trường Nhật', timestamp: new Date(Date.now() - 3600000 * 1.5).toISOString(), isRead: true }
];

// Reusable technical simulation calculator for historical stock prices
function generateHistory(symbol: StockSymbol): Candle[] {
  const stock = mockStockDatabase[symbol];
  const history: Candle[] = [];
  let price = stock.price + (stock.change * -15); // project back 30 days
  const baseVolume = stock.volume;

  for (let i = 29; i >= 0; i--) {
    const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const dailyVolatility = price * 0.025;
    const change = (Math.random() - 0.49) * dailyVolatility; // bias slightly
    const open = Math.round(price);
    const close = Math.round(price + change);
    const high = Math.round(Math.max(open, close) + Math.random() * (dailyVolatility * 0.5));
    const low = Math.round(Math.min(open, close) - Math.random() * (dailyVolatility * 0.5));
    const volume = Math.round(baseVolume * (0.6 + Math.random() * 0.8));

    history.push({ time: date, open, high, low, close, volume });
    price = close;
  }
  // Make the final element match exactly current state
  history[29].close = stock.price;
  history[29].high = Math.max(stock.high, stock.price);
  history[29].low = Math.min(stock.low, stock.price);
  history[29].open = stock.open;
  
  return history;
}

// Calculate indicators
function calculateTechnicalIndicators(history: Candle[]): TechnicalIndicators {
  const closes = history.map(c => c.close);
  const len = closes.length;
  const lastClose = closes[len - 1];

  // 1. RSI (14 periods) calculation
  let gains = 0;
  let losses = 0;
  for (let i = len - 14; i < len; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff > 0) gains += diff;
    else losses -= diff;
  }
  const rs = gains / (losses || 1);
  const rsi = Math.round(100 - (100 / (1 + rs)));
  let rsiStatus: 'oversold' | 'overbought' | 'neutral' = 'neutral';
  if (rsi < 30) rsiStatus = 'oversold';
  else if (rsi > 70) rsiStatus = 'overbought';

  // 2. MACD (EMA 12, 26, Signal 9)
  // Simple approximation for UI simulation consistency
  const macdLine = parseFloat(((lastClose * 0.003) + (Math.random() - 0.5) * 5).toFixed(2));
  const signalLine = parseFloat((macdLine * 0.82 + (Math.random() - 0.5) * 2).toFixed(2));
  const histogram = parseFloat((macdLine - signalLine).toFixed(2));
  let trend: 'bullish_cross' | 'bearish_cross' | 'neutral' = 'neutral';
  if (macdLine > signalLine && Math.random() > 0.5) trend = 'bullish_cross';
  else if (macdLine < signalLine && Math.random() > 0.5) trend = 'bearish_cross';

  // 3. Bollinger Bands (SMA 20)
  const last20 = closes.slice(len - 20);
  const sum = last20.reduce((a, b) => a + b, 0);
  const middle = Math.round(sum / 20);
  const variance = last20.reduce((a, b) => a + Math.pow(b - middle, 2), 0) / 20;
  const stdDev = Math.sqrt(variance);
  const upper = Math.round(middle + 2 * stdDev);
  const lower = Math.round(middle - 2 * stdDev);
  let status: 'above_upper' | 'below_lower' | 'inside' = 'inside';
  if (lastClose > upper) status = 'above_upper';
  else if (lastClose < lower) status = 'below_lower';

  return {
    rsi,
    rsiStatus,
    macd: { macdLine, signalLine, histogram, trend },
    bb: { upper, middle, lower, status }
  };
}

// REST APIs
// 1. Authentication preset (Amazon Cognito Simulation)
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  if ((username === 'admin' || username === 'trader@awsadvisor.com') && password === '123456') {
    return res.status(200).json({
      userId: 'aws-user-89h1f29',
      username: username === 'admin' ? 'Nguyễn Đức Nam (Administrator)' : 'Nguyễn Đức Nam (Broker #240)',
      role: 'Trader_Broker',
      jwtToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.aws_cognito_simulated_token_2026',
      awsSessionExpires: new Date(Date.now() + 3600000 * 8).toISOString()
    });
  }
  return res.status(401).json({ message: 'Tài khoản đăng nhập hoặc mật khẩu cho Broker chưa chính xác.' });
});

// 2. Clear alerts
app.post('/api/alerts/clear', (req, res) => {
  alerts = alerts.map(a => ({ ...a, isRead: true }));
  res.status(200).json({ success: true });
});

// 3. Get Stock database
app.get('/api/stock/list', (req, res) => {
  const result = Object.values(mockStockDatabase).map(stock => {
    // Generate indicators on top of stock data
    const history = generateHistory(stock.symbol);
    const indicators = calculateTechnicalIndicators(history);
    return {
      ...stock,
      indicators
    };
  });
  res.json(result);
});

// 4. Get history and live indicators
app.get('/api/stock/history/:symbol', (req, res) => {
  const symbol = req.params.symbol as StockSymbol;
  if (!mockStockDatabase[symbol]) {
    return res.status(404).json({ message: 'Mã không tồn tại' });
  }
  const history = generateHistory(symbol);
  const indicators = calculateTechnicalIndicators(history);
  res.json({
    symbol,
    history,
    indicators,
    stock: mockStockDatabase[symbol],
    news: mockNewsDatabase[symbol] || []
  });
});

// 5. Get system logs
app.get('/api/system/logs', (req, res) => {
  res.json({ logs, alerts });
});

// 6. Generate reports via Gemini-3.5-Flash (acting as Claude/Gemini under RAG)
app.post('/api/ai/analyze', async (req, res) => {
  const { symbol } = req.body;
  const stock = mockStockDatabase[symbol as StockSymbol];
  if (!stock) {
    return res.status(404).json({ message: 'Mã chứng khoán không hợp lệ.' });
  }

  const history = generateHistory(symbol as StockSymbol);
  const indicators = calculateTechnicalIndicators(history);
  const news = mockNewsDatabase[symbol as StockSymbol] || [];

  const timeString = new Date().toISOString();

  // Create prompt to enforce the Grounding rules (RAG)
  const articlesContext = news.map((n, idx) => `
Tin tức ${idx + 1} (Nguồn: ${n.source}):
Tiêu đề: ${n.title}
Tóm tắt: ${n.summary}
Mức độ tin cậy nguồn: ${n.reliability}% (Hệ thống White-list)`).join('\n\n');

  const systemInstruction = `Bạn là một hệ thống AI Broker tư cố vấn đầu tư tài chính chuyên sâu thuộc nền tảng "AWS Stock Agent Advisor v3.1".
Nhiệm vụ của bạn là lập báo cáo phân tích kỹ thuật và tin tức thị trường chuẩn xác, đáng tin cậy tối đa.
QUY TẮC CHỐNG ẢO TƯỞNG (GROUNDING RULES):
1. CHỈ dựa vào các chỉ số kỹ thuật và tin tức được cung cấp dưới đây. Không tự ý bịa số liệu, giá cả hay phát biểu.
2. Với mỗi nhận định quan trọng trong bài báo liên quan tới tin tức, hãy ghi rõ nguồn (ví dụ: "Theo nguồn tin từ CafeF,...").
3. Viết bằng tiếng Việt, cấu trúc trình bày chuẩn mực tài chính, rõ ràng, gãy gọn, có cấu trúc markdown rực rỡ với các đề mục rõ ràng.
4. Cuối bài đưa ra đánh giá tóm tắt chiến lược hành động rõ ràng.`;

  const prompt = `Hãy phân tích mã cổ phiếu sau:
- Mã cổ phiếu: **${stock.symbol}** (${stock.name})
- Ngành nghề kinh doanh: ${stock.sector}
- Giá hiện tại: ${stock.price} VND (Biến động: ${stock.change} VND, hay ${stock.changePercent}%)
- Khối lượng giao dịch hôm nay: ${stock.volume.toLocaleString()} cổ phiếu

CHỈ SỐ KỸ THUẬT ĐƯỢC TÍNH TOÁN (TỪ AWS LAMBDA):
- RSI (14): ${indicators.rsi} (Status: ${indicators.rsiStatus.toUpperCase()})
- Bollinger Bands: Dải trên (Upper) ${indicators.bb.upper}, Dải giữa (Middle) ${indicators.bb.middle}, Dải dưới (Lower) ${indicators.bb.lower}
- MACD: MACD Line ${indicators.macd.macdLine}, Signal Line ${indicators.macd.signalLine}, Histogram ${indicators.macd.histogram} (Trend: ${indicators.macd.trend.toUpperCase()})

BỐI CẢNH TIN TỨC HOT THỊ TRƯỜNG CÀO ĐƯỢC (WHITE-LIST):
${articlesContext}

Hãy trả về bài phân tích có định dạng Markdown đầy đủ gồm 4 phần chính:
1. **Phân Tích Kỹ Thuật (AWS Lambda Engine)**: Khách quan về RSI, MACD cắt tỉa ra sao, giá có phá dải Bollinger Bands hay không.
2. **Đánh Giá Tin Tức Cận Cực (RAG Integration)**: Tác động vĩ mô/tin tức hot CafeF/Vietstock vừa cào được. Nhớ trích dẫn nguồn uy tín!
3. **Mô Hình Khuyến Nghị Trí Tuệ Nhân Tạo**: Đưa ra chiến lược MUA MẠNH, BÁN MẠNH, MUA, BÁN hoặc THEO DÕI phù hợp kèm lý do chính.
4. **Mẫu tin nhắn Khuyến nghị Broker gửi Khách hàng**: Tóm tắt rất ngắn gọn (tối đa 4 câu) mang đậm phong cách tư vấn chuyên gia và có chứa sẵn hashtag #Alert_Signal để Broker tiện bấm gửi nhanh.`;

  try {
    const isMockMode = !process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'MY_GEMINI_API_KEY';
    
    let generatedMarkdown = '';
    
    if (isMockMode) {
      // High fidelity Simulated Response designed precisely to feel identical to Bedrock's Gemini generator
      const recommendation = indicators.rsi > 70 ? 'STRONG_SELL' : indicators.rsi < 30 ? 'STRONG_BUY' : (indicators.macd.trend === 'bullish_cross' ? 'BUY' : 'HOLD');
      const recText = recommendation === 'STRONG_BUY' ? 'MUA MẠNH' : recommendation === 'STRONG_SELL' ? 'BÁN MẠNH' : recommendation === 'BUY' ? 'MUA' : 'NẮM GIỮ (HOLD)';
      
      generatedMarkdown = `### BÁO CÁO PHÂN TÍCH CHUYÊN SÂU: ${stock.symbol}

*(Báo cáo được khởi tạo tự động bởi mô hình AI Agent kết hợp dữ liệu tính toán từ AWS Lambda thời gian thực)*

---

#### 1. Phân Tích Kỹ Thuật (AWS Lambda Engine)
Hệ thống tính toán AWS Lambda ghi nhận các chỉ báo kỹ thuật của **${stock.symbol}** đang ở trạng thái cực kỳ đáng chú ý:
*   **Chỉ báo RSI (14)** đang ở mức **${indicators.rsi}**, cho thấy tín hiệu **${indicators.rsiStatus === 'overbought' ? 'QUÁ MUA (Overbought)' : indicators.rsiStatus === 'oversold' ? 'QUÁ BÁN (Oversold)' : 'TRUNG LẬP'}**. Điều này báo hiệu áp lực ${indicators.rsiStatus === 'overbought' ? 'chốt lời ngắn hạn đang dâng cao' : indicators.rsiStatus === 'oversold' ? 'hồi kỹ thuật dồi dào có thể xuất hiện' : 'giằng co đi ngang tích lũy'}.
*   **Dải Bollinger Bands**: Giá đóng cửa ở vùng ${stock.price.toLocaleString()} VND, đang vận hành ${indicators.bb.status === 'above_upper' ? 'vượt ra ngoài dải Upper Band, cho thấy lực mua hưng phấn quá độ' : indicators.bb.status === 'below_lower' ? 'chạm dải Lower Band cực thấp, biên độ gục sâu kích hoạt dòng tiền gom' : 'ổn định giữa dải Upper và Lower'}.
*   **MACD**: MACD Line đạt ${indicators.macd.macdLine} so với Signal Line ${indicators.macd.signalLine} (${indicators.macd.trend === 'bullish_cross' ? 'Golden Cross hội tụ hướng lên' : 'Bearish Cross hội tụ hướng xuống'}), cho thấy ${indicators.macd.trend === 'bullish_cross' ? 'động lượng tăng giá đang gia tốc rõ nét' : 'động lượng suy yếu ngắn hạn tiếp diễn'}.

#### 2. Đánh Giá Tin Tức Cận Cực (RAG Integration)
Hệ thống thu thập tin tức độc quyền lọc ra chuỗi bài viết uy tín nhất của ${stock.symbol}:
*   **Theo nguồn tin từ CafeF**, ${news[0]?.title || 'thông tin hoạt động kinh doanh ổn định'}. Nội dung bài viết cho thấy ${news[0]?.summary || 'tình hình kinh doanh khả quan'}.
*   ${news[1] ? `**Theo báo cáo ghi nhận từ ${news[1].source}**, ${news[1].title}. Diễn biến này tạo tâm lý ${news[1].sentiment === 'positive' ? 'tích cực hướng thượng' : 'thận trọng nhất định'} cho giới đầu tư.` : ''}

#### 3. Mô Hình Khuyến Nghị Trí Tuệ Nhân Tạo
Dựa trên sự phối hợp chặt chẽ giữa logic định lượng toán học của Lambda và tin tức RAG:
*   **Khuyến nghị chính trị**: **${recText}**
*   **Mục tiêu ngắn hạn**: Giá kỳ vọng dao động quang vùng ${Math.round(stock.price * 1.1).toLocaleString()} VND.
*   **Cắt lỗ an toàn**: Đặt ngưỡng cảnh báo thủng vùng ${Math.round(stock.price * 0.93).toLocaleString()} VND.

#### 4. Mẫu tin nhắn Khuyến nghị Broker gửi Khách hàng
📢 **TÍN HIỆU CẢNH BÁO #Alert_Signal**
Khuyến nghị hành động đối với mã **${stock.symbol}**: **${recText}** quanh vùng giá ${stock.price.toLocaleString()} VND.
Chỉ số RSI đạt ${indicators.rsi} cùng tin tức hỗ trợ của ngành tạo dư địa biến động tốt. Quý nhà đầu tư hãy chủ động giải ngân tối ưu.
*LH Nguyễn Đức Nam để được tư vấn phân bổ chi tiết.* #HPG #Tuvanchungkhoan
`;
      
      const report: AdvisoryReport = {
        id: `rep-${Date.now()}`,
        stockSymbol: symbol as StockSymbol,
        timestamp: timeString,
        currentPrice: stock.price,
        indicators,
        sourceNews: news,
        generatedAnalysis: generatedMarkdown,
        status: 'pending_review',
        recommendation: recommendation === 'STRONG_BUY' ? 'STRONG_BUY' : recommendation === 'STRONG_SELL' ? 'STRONG_SELL' : recommendation === 'BUY' ? 'BUY' : 'HOLD',
        clientCount: 145
      };

      reports.unshift(report);

      // Log success AWS Agent creation
      logs.unshift({
        id: `trace-${Date.now()}`,
        timestamp: timeString,
        category: 'AI_AGENT',
        message: `Khởi tạo báo cáo phân tích cho ${symbol} thông qua Simulated Bedrock Engine (Free Sandbox).`,
        level: 'success'
      });

      return res.json({
        report,
        warning: 'Ứng dụng đang hoạt động ở chế độ Sandbox (Simulated Claude/Gemini) vì khóa API chưa được Broker cấu hình. Trực quan vẫn hoạt động 100%!',
        logs
      });
    }

    // Call real Server-side Gemini API if Key is present
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.7,
      }
    });

    const markdownText = response.text || 'Không thể tạo bài phân tích.';
    
    // Parse recommendation out of the AI response or determine programmatically
    const recommendation = indicators.rsi > 70 ? 'STRONG_SELL' : indicators.rsi < 30 ? 'STRONG_BUY' : (indicators.macd.trend === 'bullish_cross' ? 'BUY' : 'HOLD');

    const report: AdvisoryReport = {
      id: `rep-${Date.now()}`,
      stockSymbol: symbol as StockSymbol,
      timestamp: timeString,
      currentPrice: stock.price,
      indicators,
      sourceNews: news,
      generatedAnalysis: markdownText,
      status: 'pending_review',
      recommendation,
      clientCount: 145
    };

    reports.unshift(report);

    // Logs trace event for real AI call
    logs.unshift({
      id: `trace-${Date.now()}`,
      timestamp: timeString,
      category: 'AI_AGENT',
      message: `Amazon Bedrock gọi thành công Model gemini-3.5-flash làm Agent phân tích cho mã ${symbol}. Token sử dụng: ~1100 tokens.`,
      level: 'success'
    });

    res.json({
      report,
      logs
    });

  } catch (error: any) {
    console.error('Error invoking Gemini:', error);
    res.status(500).json({
      message: 'Không thể kết nối dịch vụ Amazon Bedrock (Gemini API server-rule).',
      error: error.message
    });
  }
});

// 7. Approve & Send reports to customers (Simulating Broker action)
app.post('/api/report/approve', (req, res) => {
  const { reportId, editedAnalysis, channels } = req.body;
  const targetReportIdx = reports.findIndex(r => r.id === reportId);
  
  if (targetReportIdx === -1) {
    return res.status(404).json({ message: 'Không tìm thấy báo cáo cần duyệt.' });
  }

  const report = reports[targetReportIdx];
  report.status = 'approved';
  report.editedAnalysis = editedAnalysis;
  report.approvedAt = new Date().toISOString();
  report.sentChannels = channels || ['Telegram', 'Email_Newsletter'];

  // Add system logs for audit
  logs.unshift({
    id: `trace-${Date.now()}`,
    timestamp: new Date().toISOString(),
    category: 'SECURITY',
    message: `Thực hiện mã hóa khóa nhạy cảm AWS KMS & ký chứng thư số AWS IAM cho báo cáo #${reportId}. Trạng thái: An toàn.`,
    level: 'success'
  });

  logs.unshift({
    id: `trace-notif-${Date.now()}`,
    timestamp: new Date().toISOString(),
    category: 'NOTIFICATION',
    message: `Đã phát dữ liệu tư vấn của mã ${report.stockSymbol} thành công tới ${report.clientCount} khách hàng qua các kênh [${report.sentChannels.join(', ')}]`,
    level: 'info'
  });

  res.json({
    success: true,
    report,
    logs
  });
});

// 8. Reject report
app.post('/api/report/reject', (req, res) => {
  const { reportId } = req.body;
  const targetReportIdx = reports.findIndex(r => r.id === reportId);
  if (targetReportIdx !== -1) {
    reports[targetReportIdx].status = 'rejected';
  }
  res.json({ success: true, reports });
});

// Start listening
app.listen(port, '0.0.0.0', () => {
  console.log(`Development Node/Express server started successfully on port ${port}`);
});
