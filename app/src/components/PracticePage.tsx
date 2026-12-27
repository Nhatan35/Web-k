import { useEffect, useMemo, useState } from 'react';
import {
  Brain,
  Calculator,
  CheckCircle2,
  Crosshair,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import type { DiagramNode, Lesson, ProgressState, QuizQuestion } from '../types';
import { IsometricNode } from '../diagram/IsometricNode';
import { loadLesson } from '../content/lessons/loader';
import { getShuffledOptionOrder } from '../quiz/QuizEngine';
import { RichText } from './RichText';

type PracticeTab = 'spot' | 'review' | 'math';

interface SpotScenario {
  id: string;
  title: string;
  symptom: string;
  telemetry: Record<string, string>;
  nodes: DiagramNode[];
  edges: [string, string][];
  faultyNodeId: string;
  explanation: string;
  lessonSlug: string;
}

const SPOT_SCENARIOS: SpotScenario[] = [
  {
    id: 'spot-1',
    title: 'Khách báo không vào được portal.congty.vn nhưng gõ thẳng IP vẫn mở bình thường',
    symptom:
      'Chrome hiện lỗi `DNS_PROBE_FINISHED_NXDOMAIN`. Kỹ sư thử gõ `https://103.21.45.10` thì server phản hồi ngay lập tức. Hãy bấm vào khối 3D đang gặp sự cố!',
    telemetry: {
      'Lỗi Chrome': 'NXDOMAIN',
      'Vào bằng IP': '200 OK (25ms)',
      'Wi-Fi / ISP': 'Bình thường',
    },
    nodes: [
      { id: 'c', kind: 'browser', label: 'Trình duyệt', sublabel: 'portal.congty.vn', x: 135, y: 210 },
      { id: 'r', kind: 'router', label: 'Router nhà', sublabel: '192.168.1.1', x: 380, y: 210 },
      { id: 'dns', kind: 'dns', label: 'Hệ thống DNS', sublabel: 'Bản ghi tên miền', x: 625, y: 95 },
      { id: 's', kind: 'server', label: 'Web Server', sublabel: '103.21.45.10', x: 760, y: 270 },
    ],
    edges: [
      ['c', 'r'],
      ['r', 'dns'],
      ['r', 's'],
    ],
    faultyNodeId: 'dns',
    explanation:
      'Chính xác! Vì vào trực tiếp bằng IP vẫn chạy, Web Server và đường truyền hoàn toàn khỏe mạnh — sự cố nằm ở bản ghi DNS bị xóa nhầm hoặc tên miền hết hạn.',
    lessonSlug: 'm1-05-dns',
  },
  {
    id: 'spot-2',
    title: 'Website tải mất hơn 3 giây dù đo mạng rất nhanh',
    symptom:
      'Kết quả `curl.exe -w`: DNS = 8ms, TCP = 24ms, TLS = 52ms, nhưng **TTFB = 3.250ms**. Bấm vào khối 3D đang là nút thắt cổ chai!',
    telemetry: {
      DNS: '8 ms',
      'TCP + TLS': '52 ms',
      TTFB: '3.250 ms 🔴',
    },
    nodes: [
      { id: 'c', kind: 'browser', label: 'Trình duyệt', sublabel: 'Hà Nội', x: 130, y: 205 },
      { id: 'dns', kind: 'dns', label: 'DNS 1.1.1.1', sublabel: '8 ms', x: 350, y: 95 },
      { id: 'isp', kind: 'isp', label: 'ISP / Cáp quang', sublabel: 'RTT ~24 ms', x: 460, y: 280 },
      { id: 'srv', kind: 'server', label: 'Backend & DB', sublabel: 'TTFB 3.250 ms', x: 765, y: 195 },
    ],
    edges: [
      ['c', 'dns'],
      ['c', 'isp'],
      ['isp', 'srv'],
    ],
    faultyNodeId: 'srv',
    explanation:
      'Chuẩn xác! DNS, TCP và TLS đều dưới 60ms (mạng rất tốt), nhưng từ lúc server nhận request tới byte đầu tiên mất 3,2 giây → nút thắt nằm ở Backend/Database.',
    lessonSlug: 'm1-06-request-journey',
  },
  {
    id: 'spot-3',
    title: 'Đã mở Port Forwarding trên Router nhà nhưng 4G ngoài đường vẫn không vào được camera',
    symptom:
      'Xem trong trang quản trị Router nhà thấy WAN IP là `100.64.18.92`, nhưng chạy `curl.exe ifconfig.me` lại ra `113.190.55.12`. Ai đang chặn kết nối vào?',
    telemetry: {
      'Router WAN IP': '100.64.18.92',
      'IP Public thật': '113.190.55.12',
      'Port Forward': 'Đã bật',
    },
    nodes: [
      { id: 'cam', kind: 'server', label: 'Camera LAN', sublabel: '192.168.1.50', x: 135, y: 205 },
      { id: 'r', kind: 'router', label: 'Router nhà', sublabel: 'WAN 100.64.x.x', x: 390, y: 205 },
      { id: 'cgnat', kind: 'isp', label: 'ISP CGNAT', sublabel: '113.190.55.12', x: 645, y: 205 },
      { id: 'ph', kind: 'phone', label: 'Điện thoại 4G', sublabel: 'Ngoài đường', x: 840, y: 205 },
    ],
    edges: [
      ['cam', 'r'],
      ['r', 'cgnat'],
      ['cgnat', 'ph'],
    ],
    faultyNodeId: 'cgnat',
    explanation:
      'Quá chuẩn! Dải `100.64.0.0/10` là dấu hiệu kinh điển của **CGNAT** phía nhà mạng: nhà mạng NAT thêm 1 lớp nữa nên gói từ ngoài Internet bị chặn ngay ở ISP CGNAT trước khi tới Router nhà bạn.',
    lessonSlug: 'm1-02-ip-subnet-nat',
  },
  {
    id: 'spot-4',
    title: 'Wi-Fi căng 4 vạch nhưng không vào được bất kỳ trang web nào',
    symptom:
      'Chạy `ping 192.168.1.1` thành công (2ms), nhưng `ping 8.8.8.8` báo `Request timed out`. Bấm vào khối 3D bị đứt gãy!',
    telemetry: {
      'ping Router': '2 ms ✓',
      'ping 8.8.8.8': 'Timeout 🔴',
      'Wi-Fi': '4 / 4 vạch',
    },
    nodes: [
      { id: 'lap', kind: 'browser', label: 'Laptop', sublabel: '192.168.1.10', x: 140, y: 205 },
      { id: 'r', kind: 'router', label: 'Router Wi-Fi', sublabel: '192.168.1.1', x: 395, y: 205 },
      { id: 'isp', kind: 'isp', label: 'Đường ra ISP', sublabel: 'Cáp quang FTTH', x: 645, y: 205 },
      { id: 'g', kind: 'dns', label: 'Google 8.8.8.8', sublabel: 'Internet', x: 845, y: 205 },
    ],
    edges: [
      ['lap', 'r'],
      ['r', 'isp'],
      ['isp', 'g'],
    ],
    faultyNodeId: 'isp',
    explanation:
      'Đúng rồi! Ping được `192.168.1.1` chứng tỏ Wi-Fi nội bộ ổn; không ra được `8.8.8.8` nghĩa là đứt tuyến từ Router nhà ra nhà mạng ISP.',
    lessonSlug: 'm1-01-internet-packets',
  },
  {
    id: 'spot-5',
    title: 'API gọi bằng curl.exe chạy 200 OK nhưng gọi từ React (:5173) báo lỗi CORS đỏ lòm',
    symptom:
      'Frontend bật `credentials: "include"` để gửi Cookie đăng nhập sang `api.shop.vn`, còn Backend đang cấu hình `Access-Control-Allow-Origin: *`. Thành phần nào đang thực thi chính sách chặn và cần sửa ở đâu?',
    telemetry: {
      'curl.exe': '200 OK ✓',
      'Frontend Origin': 'localhost:5173',
      'Backend Header': 'ACAO: * 🔴',
    },
    nodes: [
      { id: 'fe', kind: 'browser', label: 'Trình duyệt (React)', sublabel: 'credentials: include', x: 145, y: 205 },
      { id: 'cdn', kind: 'cdn', label: 'CDN Edge', sublabel: 'TLS 1.3 OK', x: 430, y: 205 },
      { id: 'api', kind: 'server', label: 'API Server', sublabel: 'ACAO: * (Sai chuẩn!)', x: 755, y: 205 },
    ],
    edges: [
      ['fe', 'cdn'],
      ['cdn', 'api'],
    ],
    faultyNodeId: 'api',
    explanation:
      'Chính xác! Chuẩn CORS cấm tuyệt đối dùng `*` khi kèm `credentials: include`. Cần sửa cấu hình ở **API Server**: trả đích danh `Access-Control-Allow-Origin: http://localhost:5173`, `Vary: Origin` và `Access-Control-Allow-Credentials: true`.',
    lessonSlug: 'm3-03-cors',
  },
  {
    id: 'spot-6',
    title: 'Web bị dính 1 lỗ hổng XSS ở ô bình luận → Toàn bộ khách đang mở web bị chiếm tài khoản!',
    symptom:
      'Mã độc JS đọc được ngay `localStorage.getItem("access_token")` và gửi trộm về server hacker. Khối nào đang lưu khóa phiên sai cách khiến XSS có thể đọc trộm?',
    telemetry: {
      'Lưu Token ở': 'localStorage 🔴',
      'Cookie HttpOnly': 'Không dùng',
      'CSP Header': 'Chưa bật',
    },
    nodes: [
      { id: 'atk', kind: 'attacker', label: 'Script XSS độc', sublabel: 'Chạy trong trang', x: 140, y: 205 },
      { id: 'ls', kind: 'browser', label: 'Browser localStorage', sublabel: 'JS đọc tự do!', x: 480, y: 205 },
      { id: 'api', kind: 'server', label: 'Auth Server', sublabel: 'Verify JWT OK', x: 820, y: 205 },
    ],
    edges: [
      ['atk', 'ls'],
      ['ls', 'api'],
    ],
    faultyNodeId: 'ls',
    explanation:
      'Chuẩn xác! Mọi dữ liệu trong `localStorage` đều bị JavaScript (kể cả mã độc XSS) đọc tự do. Token/Session nhạy cảm phải lưu trong Cookie `HttpOnly; Secure; SameSite=Lax` kết hợp Escape Output + CSP!',
    lessonSlug: 'm10-01-xss',
  },
  {
    id: 'spot-7',
    title: '1 trong 3 App Server bị treo cứng, nhưng cứ 3 khách lại có 1 khách nhận lỗi 502 Bad Gateway!',
    symptom:
      'Server #2 đã sập hẳn từ 10 phút trước, nhưng Load Balancer vẫn chia đều Round-Robin gửi 1/3 lưu lượng vào máy chết đó. Bộ phận nào đang thiếu cấu hình Health Check?',
    telemetry: {
      'App #1 & #3': '200 OK ✓',
      'App #2': 'DEAD 🔴',
      'Tỷ lệ 502': '33% khách',
    },
    nodes: [
      { id: 'u', kind: 'phone', label: 'Người dùng', sublabel: '33% bị 502', x: 120, y: 205 },
      { id: 'lb', kind: 'lb', label: 'Load Balancer', sublabel: 'Chưa bật Health Check', x: 430, y: 205 },
      { id: 's1', kind: 'server', label: 'App #1 & #3', sublabel: 'Healthy ✓', x: 775, y: 115 },
      { id: 's2', kind: 'server', label: 'App #2 (Sập)', sublabel: 'Không phản hồi', x: 775, y: 300 },
    ],
    edges: [
      ['u', 'lb'],
      ['lb', 's1'],
      ['lb', 's2'],
    ],
    faultyNodeId: 'lb',
    explanation:
      'Quá chuẩn! Máy chủ sập trong production là chuyện bình thường — lỗi nằm ở **Load Balancer** chưa cấu hình Active Health Check (`/healthz`) để tự động rút máy chết khỏi vòng xoay Round-Robin!',
    lessonSlug: 'm7-02-lb',
  },
  {
    id: 'spot-8',
    title: 'Khách bấm thanh toán 500k trong thang máy mạng lag → Bị trừ tiền tới 3 lần liên tiếp (1,5 triệu)!',
    symptom:
      'App Mobile tự Retry 3 lần khi không nhận được phản hồi do mất sóng 4G, còn Payment API cứ nhận `POST /transfer` là trừ tiền ngay mà không kiểm tra khóa chống trùng lặp.',
    telemetry: {
      'App Retry': '3 lần (4G lag)',
      'Idempotency-Key': 'Không kiểm tra 🔴',
      'Bị trừ thực tế': '1.500.000đ',
    },
    nodes: [
      { id: 'app', kind: 'phone', label: 'App Mobile', sublabel: 'Retry ×3', x: 145, y: 205 },
      { id: 'pay', kind: 'server', label: 'Payment API', sublabel: 'Thiếu Idempotency-Key', x: 485, y: 205 },
      { id: 'db', kind: 'db', label: 'Ledger DB', sublabel: 'Trừ tiền ×3!', x: 825, y: 205 },
    ],
    edges: [
      ['app', 'pay'],
      ['pay', 'db'],
    ],
    faultyNodeId: 'pay',
    explanation:
      'Chính xác! Trong mạng không tin cậy, Retry là tất yếu — **Payment API** bắt buộc phải đọc `Idempotency-Key` và lưu khóa trong giao dịch ACID để mọi lần Retry cùng đơn chỉ trừ tiền đúng 1 lần!',
    lessonSlug: 'm9-02-retry-idempotency',
  },
  {
    id: 'spot-9',
    title: 'AI Chat dùng SSE chạy mượt ở localhost nhưng lên Production lại đứng im 25 giây rồi phun ra 1 cục chữ!',
    symptom:
      'Backend Node.js đã gửi từng token `data: ...\\n\\n` mỗi 50 ms và gọi flush đúng chuẩn, nhưng người dùng qua tên miền chính thức lại không thấy chữ gõ từng từ mà chờ tới khi xong hết mới hiện 1 cục. Ai đang gom đệm (buffer) luồng SSE?',
    telemetry: {
      'localhost:3000': 'Gõ từng chữ mượt ✓',
      'Qua Nginx Prod': 'Treo 25s → phun 1 cục 🔴',
      'X-Accel-Buffering': 'Chưa cấu hình',
    },
    nodes: [
      { id: 'fe', kind: 'browser', label: 'Trình duyệt', sublabel: 'EventSource / SSE', x: 145, y: 205 },
      { id: 'ngx', kind: 'lb', label: 'Nginx Reverse Proxy', sublabel: 'proxy_buffering ON!', x: 485, y: 205 },
      { id: 'ai', kind: 'server', label: 'AI SSE Backend', sublabel: 'Flush mỗi 50ms ✓', x: 825, y: 205 },
    ],
    edges: [
      ['fe', 'ngx'],
      ['ngx', 'ai'],
    ],
    faultyNodeId: 'ngx',
    explanation:
      'Quá chuẩn! Mặc định **Nginx Reverse Proxy** bật `proxy_buffering on` để gom đủ 4–8 KB mới xả ra mạng — điều này giết chết hiệu ứng streaming của SSE! Phải cấu hình `proxy_buffering off;` hoặc trả header `X-Accel-Buffering: no`.',
    lessonSlug: 'm5-02-sse',
  },
  {
    id: 'spot-10',
    title: 'Hacker đánh cắp được Refresh Token cũ, người dùng thật vẫn đang dùng mà hệ thống KHÔNG phát hiện!',
    symptom:
      'Hệ thống xoay vòng Refresh Token (T1 → T2), nhưng khi kẻ tấn công gửi lại T1 đã qua sử dụng, máy chủ chỉ trả `401` nhẹ nhàng cho kẻ tấn công mà giữ nguyên phiên T2 sống bình thường. Khối nào đang thiếu cơ chế Reuse Detection?',
    telemetry: {
      'Token T1 (đã dùng)': 'Bị gửi lại lần 2 🔴',
      'Phản ứng Server': 'Chỉ trả 401, không khóa family',
      'Tài khoản nạn nhân': 'Vẫn bị hacker rình rập',
    },
    nodes: [
      { id: 'atk', kind: 'attacker', label: 'Kẻ tấn công', sublabel: 'Gửi lại T1 đã dùng', x: 140, y: 205 },
      { id: 'auth', kind: 'server', label: 'Auth Service', sublabel: 'Thiếu Reuse Detection!', x: 485, y: 205 },
      { id: 'db', kind: 'db', label: 'Token Family DB', sublabel: 'Vẫn giữ T2 active', x: 825, y: 205 },
    ],
    edges: [
      ['atk', 'auth'],
      ['auth', 'db'],
    ],
    faultyNodeId: 'auth',
    explanation:
      'Chính xác! Khi **Auth Service** thấy một Refresh Token đã dùng (`used_at IS NOT NULL`) bị gửi lại lần nữa (ngoài cửa sổ ân hạn 5s), đó là báo động đỏ lộ token — phải lập tức thu hồi **toàn bộ Token Family** để đá văng kẻ tấn công!',
    lessonSlug: 'm6-02-jwt',
  },
  {
    id: 'spot-11',
    title: 'Đơn hàng đã trừ tiền trong PostgreSQL nhưng kho KHÔNG BAO GIỜ nhận được tin nhắn giao hàng!',
    symptom:
      'Code viết 2 bước rời nhau: (1) `COMMIT` bảng `orders` thành công trong DB, (2) dòng tiếp theo gọi `rabbitmq.publish("order.paid")` thì server bất ngờ mất điện/OOM. Nút nào đang mắc lỗi Dual-Write không nguyên tử?',
    telemetry: {
      'PostgreSQL orders': 'PAID ✓',
      'RabbitMQ Queue': '0 message 🔴',
      'Mẫu thiết kế': 'Chưa dùng Outbox',
    },
    nodes: [
      { id: 'app', kind: 'server', label: 'Order Service', sublabel: 'Dual-Write rời rạc!', x: 175, y: 205 },
      { id: 'db', kind: 'db', label: 'PostgreSQL', sublabel: 'COMMIT xong ✓', x: 500, y: 115 },
      { id: 'mq', kind: 'queue', label: 'RabbitMQ', sublabel: 'Không nhận được tin!', x: 810, y: 285 },
    ],
    edges: [
      ['app', 'db'],
      ['app', 'mq'],
    ],
    faultyNodeId: 'app',
    explanation:
      'Quá chuẩn! Ghi rời vào DB rồi mới bắn sang Queue là lỗi kinh điển **Dual-Write Problem**. **Order Service** phải dùng **Transactional Outbox Pattern**: ghi đơn hàng + dòng sự kiện vào bảng `outbox` trong CÙNG 1 transaction SQL, rồi Relay/Debezium đẩy chắc chắn sang Queue!',
    lessonSlug: 'm8-03-pubsub',
  },
  {
    id: 'spot-12',
    title: 'Video bài giảng MP4 phát bình thường trên Chrome Windows nhưng màn hình đen kịt trên Safari iPhone!',
    symptom:
      'Safari iOS gửi gói thăm dò `Range: bytes=0-1` trước khi phát video, nhưng server lại phớt lờ header `Range` và trả `HTTP/1.1 200 OK` cùng cả file 180 MB. Khối nào đang thiếu hỗ trợ `206 Partial Content`?',
    telemetry: {
      'Safari gửi': 'Range: bytes=0-1',
      'Server trả': '200 OK (180 MB) 🔴',
      'Safari iOS': 'Từ chối phát (Màn hình đen)',
    },
    nodes: [
      { id: 'ios', kind: 'phone', label: 'Safari iPhone', sublabel: 'Range: bytes=0-1', x: 145, y: 205 },
      { id: 'cdn', kind: 'cdn', label: 'CDN Edge', sublabel: 'Chuyển tiếp Origin', x: 485, y: 205 },
      { id: 'srv', kind: 'server', label: 'Media Origin', sublabel: 'Chỉ trả 200 OK!', x: 825, y: 205 },
    ],
    edges: [
      ['ios', 'cdn'],
      ['cdn', 'srv'],
    ],
    faultyNodeId: 'srv',
    explanation:
      'Chuẩn xác! Safari trên iOS/macOS bắt buộc máy chủ phát media phải hỗ trợ **HTTP Range Requests (`Accept-Ranges: bytes` + `206 Partial Content`)**. Cần nâng cấp **Media Origin** (hoặc đẩy video lên S3/R2 + CDN / HLS `.m3u8`).',
    lessonSlug: 'm2-09-range-requests',
  },
];

export interface MathDrill {
  prompt: string;
  hint: string;
  answer: number;
  unit: string;
  explanation: string;
}

export function generateMathDrill(seed: number): MathDrill {
  const kind = seed % 5;
  if (kind === 0) {
    const prefixes = [24, 25, 26, 27, 28, 30];
    const p = prefixes[Math.floor(seed / 5) % prefixes.length];
    const usable = 2 ** (32 - p) - 2;
    return {
      prompt: `Một mạng con có ký hiệu CIDR \`10.0.1.0/${p}\`. Mạng này cấp được tối đa bao nhiêu địa chỉ IP cho thiết bị (host)?`,
      hint: `Công thức: 2^(32 - ${p}) - 2`,
      answer: usable,
      unit: 'thiết bị',
      explanation: `Còn 32 - ${p} = ${32 - p} bit cho thiết bị → 2^${32 - p} = ${2 ** (32 - p)} địa chỉ, trừ 2 địa chỉ đặc biệt (.0 mạng và broadcast) = ${usable} thiết bị.`,
    };
  }
  if (kind === 1) {
    const rtts = [20, 30, 40, 50, 80, 120];
    const rtt = rtts[Math.floor(seed / 5) % rtts.length];
    const total = rtt * 3;
    return {
      prompt: `Giả sử DNS đã có sẵn trong Cache (~0 ms) và \`RTT\` tới server là **${rtt} ms**. Cần tối thiểu bao nhiêu ms để hoàn tất bắt tay \`TCP\` (1 RTT) + \`TLS\` 1.3 (1 RTT) + 1 vòng \`HTTP\` (1 RTT) khi bỏ qua thời gian xử lý backend?`,
      hint: 'Tổng cộng 3 vòng RTT nối tiếp',
      answer: total,
      unit: 'ms',
      explanation: `1 RTT TCP (${rtt} ms) + 1 RTT TLS 1.3 (${rtt} ms) + 1 RTT HTTP (${rtt} ms) = ${total} ms.`,
    };
  }
  if (kind === 2) {
    const sizesKb = [15, 30, 60, 100];
    const kb = sizesKb[Math.floor(seed / 5) % sizesKb.length];
    const packets = Math.ceil((kb * 1024) / 1460);
    return {
      prompt: `Một phản hồi JSON nặng **${kb} KB** (${kb * 1024} bytes). Với kích thước payload tối đa mỗi gói TCP (MSS) là **1.460 bytes**, cần ít nhất bao nhiêu gói tin \`Packet\` để truyền hết dữ liệu này?`,
      hint: `Làm tròn lên: ceil(${kb * 1024} / 1460)`,
      answer: packets,
      unit: 'gói',
      explanation: `${kb * 1024} / 1460 = ${((kb * 1024) / 1460).toFixed(2)} → làm tròn lên thành ${packets} gói TCP.`,
    };
  }
  if (kind === 3) {
    const cases = [
      { qps: 1000, hit: 95 },
      { qps: 5000, hit: 90 },
      { qps: 20000, hit: 98 },
      { qps: 10000, hit: 92 },
    ];
    const c = cases[Math.floor(seed / 5) % cases.length];
    const originQps = Math.round((c.qps * (100 - c.hit)) / 100);
    return {
      prompt: `Một trang TMĐT hứng **${c.qps.toLocaleString('vi-VN')} req/s** và đạt tỷ lệ \`CDN\` Cache Hit Ratio là **${c.hit}%**. Còn lại bao nhiêu **req/s** thực sự lọt về máy chủ Origin?`,
      hint: `Công thức: QPS × (100% - ${c.hit}%)`,
      answer: originQps,
      unit: 'req/s',
      explanation: `Tỷ lệ Cache MISS là 100% - ${c.hit}% = ${100 - c.hit}%. Số request đi về Origin = ${c.qps} × ${100 - c.hit}% = ${originQps} req/s.`,
    };
  }
  const bwCases = [
    { qps: 500, kb: 40 },
    { qps: 200, kb: 100 },
    { qps: 1000, kb: 50 },
    { qps: 400, kb: 25 },
  ];
  const b = bwCases[Math.floor(seed / 5) % bwCases.length];
  const mbPerSec = (b.qps * b.kb) / 1000;
  return {
    prompt: `Một API phục vụ **${b.qps} req/s**, mỗi phản hồi JSON chưa nén nặng **${b.kb} KB** (tính theo hệ thập phân 1 MB = 1.000 KB). Băng thông chiều ra (Egress) của API này là bao nhiêu **MB/s**?`,
    hint: `Công thức: (${b.qps} × ${b.kb}) / 1.000`,
    answer: mbPerSec,
    unit: 'MB/s',
    explanation: `${b.qps} req/s × ${b.kb} KB = ${(b.qps * b.kb).toLocaleString('vi-VN')} KB/s = ${mbPerSec} MB/s (nếu bật Brotli giảm 75% chỉ còn ${(mbPerSec * 0.25).toFixed(1)} MB/s!).`,
  };
}

interface PracticePageProps {
  progress: ProgressState;
  onClearWrongQuestion: (slug: string, questionId: string) => void;
  onSolveSpot?: (spotId: string) => void;
  onOpenLesson: (slug: string) => void;
}

export function PracticePage({
  progress,
  onClearWrongQuestion,
  onSolveSpot,
  onOpenLesson,
}: PracticePageProps) {
  const [tab, setTab] = useState<PracticeTab>('spot');
  const [spotIdx, setSpotIdx] = useState(0);
  const [clickedNode, setClickedNode] = useState<string | null>(null);
  const scenario = SPOT_SCENARIOS[spotIdx];
  const spotCorrect = clickedNode === scenario.faultyNodeId;

  const wrongEntries = useMemo(() => {
    const list: { slug: string; qid: string }[] = [];
    for (const [slug, lp] of Object.entries(progress.lessons)) {
      for (const qid of lp.wrongQuestionIds) {
        list.push({ slug, qid });
      }
    }
    return list;
  }, [progress.lessons]);

  const [reviewItems, setReviewItems] = useState<
    { slug: string; lessonTitle: string; q: QuizQuestion }[]
  >([]);
  const [reviewChoices, setReviewChoices] = useState<Record<string, number>>({});

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (wrongEntries.length > 0) {
        const uniqueSlugs = Array.from(new Set(wrongEntries.map((e) => e.slug)));
        const loaded = await Promise.all(uniqueSlugs.map((s) => loadLesson(s)));
        const bySlug = new Map<string, Lesson>(loaded.map((l) => [l.slug, l]));
        const items: { slug: string; lessonTitle: string; q: QuizQuestion }[] = [];
        for (const e of wrongEntries) {
          const l = bySlug.get(e.slug);
          const q = l?.quiz.find((item) => item.id === e.qid);
          if (l && q) items.push({ slug: l.slug, lessonTitle: `${l.code} ${l.title}`, q });
        }
        if (!cancelled) setReviewItems(items);
      } else {
        const fallbackSlugs = [
          'm1-05-dns',
          'm3-03-cors',
          'm6-02-jwt',
          'm9-02-retry-idempotency',
        ];
        const loaded = await Promise.all(fallbackSlugs.map((s) => loadLesson(s)));
        const items = loaded.map((l) => {
          const inc = l.quiz.find((q) => q.kind === 'incident') ?? l.quiz[0];
          return { slug: l.slug, lessonTitle: `${l.code} ${l.title}`, q: inc };
        });
        if (!cancelled) setReviewItems(items);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [wrongEntries]);

  const [mathSeed, setMathSeed] = useState(0);
  const [mathInput, setMathInput] = useState('');
  const [mathChecked, setMathChecked] = useState(false);
  const drill = useMemo(() => generateMathDrill(mathSeed), [mathSeed]);
  const mathCorrect = mathChecked && Number(mathInput.trim()) === drill.answer;

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-5">
      <div className="card-framed p-5 space-y-3">
        <div className="font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
          Luyện tập thực chiến (Practice)
        </div>
        <h1 className="text-2xl font-bold text-[var(--ink-primary)]">
          Rèn phản xạ xử lý sự cố, ôn câu từng sai & tính nhẩm mạng
        </h1>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('spot')}
            className={`btn-framed px-3.5 py-2 text-xs inline-flex items-center gap-1.5 ${
              tab === 'spot' ? 'bg-[var(--accent-rose)]' : 'bg-[var(--bg-surface)]'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            Tìm điểm lỗi trên sơ đồ 3D ({SPOT_SCENARIOS.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('review')}
            className={`btn-framed px-3.5 py-2 text-xs inline-flex items-center gap-1.5 ${
              tab === 'review' ? 'bg-[var(--accent-lavender)]' : 'bg-[var(--bg-surface)]'
            }`}
          >
            <Brain className="w-3.5 h-3.5" />
            Ôn câu từng sai ({wrongEntries.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('math')}
            className={`btn-framed px-3.5 py-2 text-xs inline-flex items-center gap-1.5 ${
              tab === 'math' ? 'bg-[var(--accent-mint)]' : 'bg-[var(--bg-surface)]'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            Tính nhẩm mạng (CIDR · RTT · MTU · CDN)
          </button>
        </div>
      </div>

      {/* TAB 1: Spot the Weak Point */}
      {tab === 'spot' && (
        <div className="card-paper p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-ui text-xs font-bold text-[var(--ink-muted)]">
              SỰ CỐ {spotIdx + 1} / {SPOT_SCENARIOS.length}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {SPOT_SCENARIOS.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSpotIdx(i);
                    setClickedNode(null);
                  }}
                  className={`w-7 h-7 rounded-full font-mono-ui text-xs font-bold border cursor-pointer ${
                    i === spotIdx
                      ? 'bg-[var(--accent-mint)] border-[var(--border-strong)]'
                      : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--ink-muted)]'
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-lg font-bold text-[var(--ink-primary)]">{scenario.title}</h2>
            <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
              <RichText text={scenario.symptom} />
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {Object.entries(scenario.telemetry).map(([k, v]) => (
              <div
                key={k}
                className="min-w-[140px] flex-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2 font-mono-ui"
              >
                <div className="text-[10px] uppercase text-[var(--ink-muted)]">{k}</div>
                <div className="text-sm font-bold text-[var(--ink-primary)]">{v}</div>
              </div>
            ))}
          </div>

          <div className="overflow-hidden rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--stage-bg)]">
            <svg viewBox="0 0 960 365" className="w-full h-auto block select-none">
              <defs>
                <pattern id="spot-grid" width="56" height="32" patternUnits="userSpaceOnUse">
                  <path d="M 0 16 L 28 0 L 56 16 L 28 32 Z" fill="none" stroke="var(--grid-line)" strokeWidth="1" />
                </pattern>
              </defs>
              <rect width="960" height="365" fill="url(#spot-grid)" opacity="0.85" />
              {scenario.edges.map(([fromId, toId], i) => {
                const a = scenario.nodes.find((n) => n.id === fromId);
                const b = scenario.nodes.find((n) => n.id === toId);
                if (!a || !b) return null;
                return (
                  <line
                    key={i}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="var(--edge-line)"
                    strokeWidth="2.2"
                  />
                );
              })}
              {scenario.nodes.map((node) => (
                <IsometricNode
                  key={node.id}
                  id={node.id}
                  kind={node.kind}
                  label={node.label}
                  sublabel={node.sublabel}
                  x={node.x}
                  y={node.y}
                  visible
                  highlighted={clickedNode === node.id}
                  selected={clickedNode === node.id}
                  statusPill={
                    clickedNode === node.id
                      ? node.id === scenario.faultyNodeId
                        ? '✓ CHÍNH XÁC!'
                        : '✕ CHƯA ĐÚNG'
                      : undefined
                  }
                  onSelect={(id) => {
                    setClickedNode(id);
                    if (id === scenario.faultyNodeId) {
                      onSolveSpot?.(scenario.id);
                    }
                  }}
                />
              ))}
            </svg>
          </div>

          {clickedNode && (
            <div
              className={`rounded-xl p-4 border text-sm flex flex-wrap items-center justify-between gap-3 ${
                spotCorrect
                  ? 'bg-[var(--accent-mint-soft)] border-emerald-600'
                  : 'bg-[var(--accent-rose-soft)] border-rose-600'
              }`}
            >
              <div className="flex items-start gap-2.5 flex-1">
                {spotCorrect ? (
                  <CheckCircle2 className="w-5 h-5 shrink-0 text-[var(--text-success)] mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 shrink-0 text-[var(--text-danger)] mt-0.5" />
                )}
                <div>
                  {spotCorrect ? (
                    <RichText text={scenario.explanation} />
                  ) : (
                    <span>
                      Chưa phải khối này — hãy đọc kỹ lại các thẻ số liệu phía trên rồi bấm thử khối khác nhé!
                    </span>
                  )}
                </div>
              </div>
              {spotCorrect && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenLesson(scenario.lessonSlug)}
                    className="btn-framed px-3 py-1.5 text-xs bg-[var(--bg-card)]"
                  >
                    Xem lại bài học
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSpotIdx((i) => (i + 1) % SPOT_SCENARIOS.length);
                      setClickedNode(null);
                    }}
                    className="btn-framed px-3 py-1.5 text-xs bg-[var(--accent-mint)]"
                  >
                    Sự cố tiếp theo →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Spaced Repetition Review */}
      {tab === 'review' && (
        <div className="space-y-4">
          <div className="card-paper p-4 text-sm text-[var(--ink-secondary)]">
            {wrongEntries.length > 0 ? (
              <>
                Hệ thống tự động gom <strong>{wrongEntries.length} câu bạn từng trả lời sai</strong>. Khi trả lời đúng lại ở đây, câu đó sẽ được xóa khỏi danh sách cần ôn!
              </>
            ) : (
              <>
                Tuyệt vời — bạn hiện chưa có câu nào làm sai! Dưới đây là <strong>4 tình huống sự cố thực chiến (Module 1, 3, 6 &amp; 9)</strong> để bạn luyện phản xạ nhanh:
              </>
            )}
          </div>

          {reviewItems.map(({ slug, lessonTitle, q }) => {
            const key = `${slug}:${q.id}`;
            const chosen = reviewChoices[key];
            const answered = chosen !== undefined;
            const correct = answered && chosen === q.correctIndex;

            return (
              <div key={key} className="card-paper p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-ui text-xs font-bold px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                    Bài {lessonTitle}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenLesson(slug)}
                    className="text-xs font-mono-ui text-[var(--text-link)] hover:underline cursor-pointer"
                  >
                    Mở bài học →
                  </button>
                </div>
                {q.context && (
                  <div className="rounded-lg p-3 bg-[var(--bg-code)] text-xs sm:text-sm whitespace-pre-wrap">
                    <RichText text={q.context} />
                  </div>
                )}
                <div className="font-semibold text-sm sm:text-[15px]">
                  <RichText text={q.prompt} />
                </div>
                <div className="space-y-1.5">
                  {getShuffledOptionOrder(q.id, q.options.length).map((origIdx, displayIdx) => {
                    const opt = q.options[origIdx];
                    return (
                      <button
                        key={origIdx}
                        type="button"
                        disabled={answered}
                        onClick={() => {
                          setReviewChoices((prev) => ({ ...prev, [key]: origIdx }));
                          if (origIdx === q.correctIndex && wrongEntries.some((e) => e.qid === q.id)) {
                            onClearWrongQuestion(slug, q.id);
                          }
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg border-[1.5px] text-xs sm:text-sm cursor-pointer disabled:cursor-default ${
                          answered && origIdx === q.correctIndex
                            ? 'bg-[var(--accent-mint-soft)] border-emerald-600 font-medium'
                            : answered && chosen === origIdx
                              ? 'bg-[var(--accent-rose-soft)] border-rose-600'
                              : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <strong className="font-mono-ui mr-2">{String.fromCharCode(65 + displayIdx)}.</strong>
                        <RichText text={opt} interactive={false} />
                      </button>
                    );
                  })}
                </div>
                {answered && (
                  <div className="text-xs sm:text-sm p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                    <strong className={correct ? 'text-[var(--text-success)]' : 'text-[var(--text-danger)]'}>
                      {correct ? '✓ Chính xác! ' : '✕ Chưa đúng. '}
                    </strong>
                    <RichText text={q.explanation} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: Do the Math */}
      {tab === 'math' && (
        <div className="card-paper p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-ui text-xs font-bold uppercase text-[var(--ink-muted)]">
              Bài tính nhẩm #{mathSeed + 1}
            </span>
            <button
              type="button"
              onClick={() => {
                setMathSeed((s) => s + 1);
                setMathInput('');
                setMathChecked(false);
              }}
              className="btn-framed px-3 py-1.5 text-xs bg-[var(--bg-surface)] inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Đổi câu mới
            </button>
          </div>

          <div className="text-base font-medium leading-relaxed text-[var(--ink-primary)]">
            <RichText text={drill.prompt} />
          </div>

          <div className="text-xs font-mono-ui text-[var(--ink-muted)]">
            Gợi ý: {drill.hint}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="number"
              value={mathInput}
              onChange={(e) => setMathInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && mathInput.trim()) setMathChecked(true);
              }}
              placeholder="Nhập con số..."
              className="w-44 px-3 py-2 rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-elevated)] font-mono-ui text-sm text-[var(--ink-primary)]"
            />
            <span className="font-mono-ui text-xs text-[var(--ink-secondary)]">{drill.unit}</span>
            <button
              type="button"
              disabled={!mathInput.trim()}
              onClick={() => setMathChecked(true)}
              className="btn-framed px-4 py-2 text-xs bg-[var(--accent-mint)]"
            >
              Kiểm tra
            </button>
          </div>

          {mathChecked && (
            <div
              className={`rounded-xl p-4 border text-sm ${
                mathCorrect
                  ? 'bg-[var(--accent-mint-soft)] border-emerald-600'
                  : 'bg-[var(--accent-rose-soft)] border-rose-600'
              }`}
            >
              <strong className={mathCorrect ? 'text-[var(--text-success)]' : 'text-[var(--text-danger)]'}>
                {mathCorrect ? '✓ Quá chuẩn! ' : `✕ Đáp án đúng là ${drill.answer} ${drill.unit}. `}
              </strong>
              <span>{drill.explanation}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
