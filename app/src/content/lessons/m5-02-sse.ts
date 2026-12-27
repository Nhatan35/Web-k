import type { Lesson } from '../../types';

export const m5_02_sse: Lesson = {
  slug: 'm5-02-sse',
  module: 5,
  order: 2,
  code: '5.2',
  title: 'Server-Sent Events (SSE)',
  subtitle: 'Hiểu luồng đẩy dữ liệu 1 chiều chuẩn HTTP (`text/event-stream`), cơ chế tự động kết nối lại với `Last-Event-ID`, và lý do ChatGPT chọn SSE thay vì WebSocket.',
  minutes: 20,
  level: 'intermediate',
  simulator: 'realtime-compare',
  practicalGoal: {
    goal: 'Làm chủ Server-Sent Events (SSE) để xây dựng luồng đẩy dữ liệu 1 chiều siêu nhẹ như ChatGPT streaming hay bảng giá chứng khoán, biết cách tắt buffering trên Nginx và khôi phục sự kiện bị lỡ bằng `Last-Event-ID`.',
    applications: [
      {
        situation: 'Tích hợp AI Chatbot (OpenAI / Claude / Gemini) hiển thị chữ chạy từng từ một',
        howYouUseIt: 'Biết cách gửi prompt bằng `POST` qua `fetch()` + `ReadableStream` để đọc luồng `text/event-stream`, giảm thời gian chờ ký tự đầu tiên (TTFT) từ 20 giây xuống dưới 0,5 giây.',
      },
      {
        situation: 'Xây dựng thông báo chuông, bảng giá chứng khoán, hoặc log build CI/CD thời gian thực',
        howYouUseIt: 'Tận dụng SSE trên HTTP/2 thay vì dựng cụm WebSocket cồng kềnh — giữ nguyên toàn bộ hạ tầng Load Balancer, CDN và bảo mật HTTP có sẵn.',
      },
      {
        situation: 'Fix lỗi chữ AI bị "dồn cục 15 giây mới hiện" khi đưa lên server thật sau Nginx',
        howYouUseIt: 'Chẩn đoán ngay do Nginx Response Buffering, bổ sung `X-Accel-Buffering: no`, heartbeat `: ping` và dọn sạch listener ở sự kiện `close` chống tràn RAM.',
      },
    ],
    usedBy: ['Frontend Developer', 'Backend Developer', 'AI / LLM Engineer', 'DevOps / SRE'],
  },
  outcomes: [
    'Giải thích cách SSE hoạt động ngay trên 1 kết nối HTTP dài duy nhất với `Content-Type: text/event-stream` (Chunked / HTTP/2 Data Frames)',
    'Đọc và tạo chuẩn định dạng bản tin SSE (`id:`, `event:`, `data:`, `retry:`, comment `: ping` và dòng trống `\\n\\n`)',
    'Thiết kế cơ chế tự động Reconnect + phát bù sự kiện với `Last-Event-ID`, và biết dùng `fetch()` + `ReadableStream` khi cần gửi `POST` + `Bearer` token',
    'Xử lý trọn vẹn 4 bẫy production: Nginx Buffering (`X-Accel-Buffering: no`), giới hạn 6 kết nối HTTP/1.1, Zombie Socket gây Memory Leak và lộ JWT trên URL',
  ],
  nodes: [
    { id: 'browser', kind: 'browser', label: 'Trình duyệt', sublabel: 'EventSource / Stream', x: 150, y: 225 },
    { id: 'proxy', kind: 'lb', label: 'Nginx / CDN', sublabel: 'Tắt buffering!', x: 470, y: 225 },
    { id: 'server', kind: 'server', label: 'LLM / Stream API', sublabel: 'text/event-stream', x: 800, y: 155 },
    { id: 'redis', kind: 'cache', label: 'Event Log / Redis', sublabel: 'Lưu lịch sử theo ID', x: 800, y: 330 },
  ],
  edges: [
    { from: 'browser', to: 'proxy', label: '1 kết nối HTTP giữ mở' },
    { from: 'proxy', to: 'server', label: 'Chunked / H2 Stream' },
    { from: 'server', to: 'redis', label: 'Đọc bù từ Last-Event-ID' },
  ],
  steps: [
    {
      title: 'Giới hạn của Long-polling: Dữ liệu chảy dồn dập là sập vì mở request liên tục!',
      shortTitle: 'Vấn đề stream',
      phase: 'problem',
      body: 'Hãy tưởng tượng ChatGPT đang gõ ra 30 từ mỗi giây hoặc bảng giá chứng khoán FPT/VCB nhảy số liên tục. Nếu dùng Long-polling, cứ mỗi từ lại phải đóng rồi mở 1 HTTP request mới — gửi lại hàng trăm byte Header 30 lần mỗi giây, cực kỳ tốn CPU và làm giao diện giật cục!',
      visibleNodes: ['browser', 'server'],
      highlight: ['browser', 'server'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: 'Mở request mới cho từ #1' },
        { from: 'server', to: 'browser', type: 'response', label: 'Từ #1 (đóng kết nối)' },
        { from: 'browser', to: 'server', type: 'request', label: 'Lại mở request cho từ #2!' },
      ],
      metrics: { 'Tần suất đẩy': '30 sự kiện / giây', 'Long-polling': 'Quá tốn overhead' },
    },
    {
      title: 'Bước 1: Mở 1 đường ống HTTP dài duy nhất bằng `Content-Type: text/event-stream`',
      shortTitle: 'Mở kênh SSE',
      phase: 'setup',
      body: 'Client gọi `new EventSource("/stream")` (kèm `Accept: text/event-stream`) hoặc dùng `fetch()` gửi `POST` cho AI. Server trả về `200 OK` với header **`Content-Type: text/event-stream`** nhưng cố tình **không gửi `Content-Length` và không đóng response**, biến nó thành đường ống chảy mãi.',
      visibleNodes: ['browser', 'proxy', 'server'],
      highlight: ['server'],
      packets: [
        { from: 'browser', to: 'proxy', type: 'request', label: 'GET /stream (Accept: text/event-stream)' },
        { from: 'proxy', to: 'server', type: 'request', label: 'Forward request' },
        { from: 'server', to: 'browser', type: 'response', label: '200 OK (text/event-stream, giữ mở)' },
      ],
      metrics: { 'Giao thức': 'HTTP thuần (1.1 / 2 / 3)', 'Hướng dữ liệu': '1 chiều Server → Client' },
    },
    {
      title: 'Bước 2: Server bơm từng sự kiện UTF-8 ngăn cách bởi 2 dấu xuống dòng',
      shortTitle: 'Đẩy từng chunk',
      phase: 'solution',
      body: 'Mỗi khi GPU AI sinh xong 1 token hay giá cổ phiếu đổi, Server ghi ngay một khối văn bản kết thúc bằng dòng trống (`\\n\\n`) vào đường ống đang mở. **Không mở request mới, 0 byte HTTP Header lặp lại** — chữ chạy mượt ngay trên màn hình người dùng!',
      callouts: [
        {
          kind: 'key',
          title: 'Định dạng tối giản của 1 gói tin SSE',
          text: '`id: 42\\nevent: token\\ndata: {"text":"Xin chào"}\\n\\n` — hoàn toàn là chữ UTF-8, đọc và debug cực dễ bằng mắt thường hoặc `curl.exe -N`.',
        },
      ],
      visibleNodes: ['browser', 'proxy', 'server'],
      highlight: ['server', 'browser'],
      packets: [
        { from: 'server', to: 'proxy', type: 'event', label: 'id: 41 | data: "Xin "' },
        { from: 'server', to: 'browser', type: 'event', label: 'id: 42 | data: "chào bạn"' },
      ],
      metrics: { 'Header lặp lại': '0 byte', 'Độ trễ': 'Vài mili-giây' },
    },
    {
      title: 'Cạm bẫy kinh điển: Chạy local mượt mà, lên Server sau Nginx bị "nuốt chữ"!',
      shortTitle: 'Bẫy Buffering',
      phase: 'problem',
      body: 'Để tối ưu băng thông cho các trang web thường, Nginx và nhiều CDN bật mặc định cơ chế **Response Buffering** — giữ lại các mẩu nhỏ cho tới khi gom đủ 4–8 KB (hoặc chờ Backend đóng hẳn response) rồi mới xả một lượt. Hậu quả: người dùng nhìn màn hình trắng 15 giây rồi cả đoạn văn AI ùa ra một cục!',
      callouts: [
        {
          kind: 'myth',
          title: 'Localhost mượt không có nghĩa Production mượt',
          text: 'Trên localhost bạn nối thẳng vào Backend nên không thấy lỗi; chỉ khi đi qua Nginx/Cloudflare lỗi Buffering mới lộ ra!',
        },
      ],
      visibleNodes: ['browser', 'proxy', 'server'],
      highlight: ['proxy'],
      packets: [
        { from: 'server', to: 'proxy', type: 'event', label: 'Token #1, #2, #3...' },
        { from: 'proxy', to: 'browser', type: 'lost', label: 'Nginx gom đệm, chưa xả xuống!' },
      ],
      metrics: { 'Trải nghiệm': 'Đứng im 15s rồi ùa ra', 'Thủ phạm': 'Proxy Buffering' },
    },
    {
      title: 'Cách hóa giải: Tắt Buffering bằng `X-Accel-Buffering: no` và `no-transform`',
      shortTitle: 'Tắt Buffering',
      phase: 'solution',
      body: 'Server chỉ cần trả thêm header **`X-Accel-Buffering: no`** và **`Cache-Control: no-cache, no-transform`** (kèm `proxy_buffering off;` trên Nginx, tắt nén Gzip cho route SSE). Ngay lập tức Proxy biến thành ống dẫn trong suốt, đẩy thẳng từng token xuống trình duyệt không chậm một nhịp!',
      callouts: [
        {
          kind: 'good',
          title: 'Bộ 3 Header "thần thánh" cho SSE',
          text: '`Content-Type: text/event-stream`, `Cache-Control: no-cache, no-transform` và `X-Accel-Buffering: no`.',
        },
      ],
      visibleNodes: ['browser', 'proxy', 'server'],
      highlight: ['proxy', 'browser'],
      packets: [
        { from: 'server', to: 'proxy', type: 'event', label: 'Token #1 (X-Accel-Buffering: no)' },
        { from: 'proxy', to: 'browser', type: 'event', label: 'Flush ngay xuống trình duyệt!' },
      ],
      metrics: { 'Buffering': 'Tắt hoàn toàn', 'Time To First Token': '< 500 ms' },
    },
    {
      title: 'Bước 3: Gửi dòng comment `: ping` định kỳ giữ kênh sống & dọn Zombie Socket',
      shortTitle: 'Heartbeat giữ',
      phase: 'setup',
      body: 'Nếu 60 giây không có tin mới, Router Wi-Fi hoặc Nginx sẽ âm thầm cắt kết nối SSE rảnh. Chuẩn SSE hỗ trợ các dòng bắt đầu bằng dấu hai chấm (`: ping\\n\\n`) gọi là **Comment** — trình duyệt tự bỏ qua không làm rối code UI, nhưng giúp giữ đường ống mở và phát hiện sớm socket đã chết để dọn RAM.',
      visibleNodes: ['browser', 'proxy', 'server'],
      highlight: ['server', 'proxy'],
      packets: [
        { from: 'server', to: 'proxy', type: 'syn', label: ': ping (mỗi 20 giây)' },
        { from: 'proxy', to: 'browser', type: 'syn', label: 'Giữ NAT/Proxy không cắt' },
      ],
      metrics: { 'Chu kỳ Heartbeat': '15 – 25 giây', 'Băng thông': 'Chỉ ~8 byte / lần' },
    },
    {
      title: 'Bước 4: Rớt Wi-Fi giữa chừng → `EventSource` TỰ ĐỘNG kết nối lại!',
      shortTitle: 'Tự Reconnect',
      phase: 'solution',
      body: 'Khi điện thoại đi vào thang máy làm đứt kết nối ngay sau khi nhận `id: 42`, bạn **không phải tự code vòng lặp reconnect**! Sau khoảng thời gian `retry:` (mặc định 3 giây), trình duyệt tự mở lại kết nối và tự động đính kèm header **`Last-Event-ID: 42`** lên Server.',
      callouts: [
        {
          kind: 'changed',
          title: 'Tích hợp sẵn trong trình duyệt',
          text: 'WebSocket bắt bạn tự viết toàn bộ logic Reconnect và Tracking ID; còn `EventSource` tặng sẵn cả hai hoàn toàn miễn phí!',
        },
      ],
      visibleNodes: ['browser', 'proxy', 'server', 'redis'],
      highlight: ['browser', 'server'],
      packets: [
        { from: 'server', to: 'browser', type: 'lost', label: 'Rớt mạng sau id: 42!' },
        { from: 'browser', to: 'server', type: 'request', label: 'Tự nối lại + Last-Event-ID: 42' },
      ],
      metrics: { 'Tự nối lại': 'Có sẵn (retry: 3000ms)', 'Header khôi phục': 'Last-Event-ID: 42' },
    },
    {
      title: 'Bước 5: Server tra Redis phát bù tin bị lỡ (`#43`, `#44`) trước khi nối luồng mới',
      shortTitle: 'Phát bù tin',
      phase: 'solution',
      body: 'Nhận được header `Last-Event-ID: 42`, Server lập tức truy vấn Redis Streams (`XRANGE`) lấy các sự kiện `#43` và `#44` phát sinh trong lúc khách mất mạng, bơm bù xuống trước rồi mới tiếp tục đẩy luồng trực tiếp `#45`. Người dùng không hề hay biết mình vừa bị sót nhịp nào!',
      visibleNodes: ['browser', 'proxy', 'server', 'redis'],
      highlight: ['redis', 'server', 'browser'],
      packets: [
        { from: 'server', to: 'redis', type: 'request', label: 'XRANGE events > 42' },
        { from: 'redis', to: 'server', type: 'response', label: 'Trả bù: #43, #44' },
        { from: 'server', to: 'browser', type: 'event', label: 'id: 43, 44, 45 (Đủ 100%!)' },
      ],
      metrics: { 'Sự kiện bị mất': '0 tin (nhờ Redis buffer)', 'Độ tin cậy': 'Rất cao' },
    },
    {
      title: 'Tóm tắt: SSE — "Vua" của dòng dữ liệu 1 chiều trên nền HTTP/2',
      shortTitle: 'Vua 1 chiều',
      phase: 'recap',
      body: 'Với 70% bài toán real-time chỉ cần Client gửi lệnh qua REST `POST` bình thường và nhận dòng cập nhật 1 chiều từ Server (AI chat streaming, thông báo chuông, bảng giá, log build), **SSE trên HTTP/2 nhẹ hơn, tương thích tường lửa tốt hơn và dễ vận hành hơn WebSocket rất nhiều**.',
      callouts: [
        {
          kind: 'good',
          title: 'Luôn nghĩ tới SSE trước khi dựng WebSocket',
          text: 'Chỉ cần chuyển sang WebSocket khi bạn thực sự cần giao tiếp 2 chiều tần suất cao (chat nhóm sôi nổi, game, Figma) hoặc truyền dữ liệu nhị phân.',
        },
      ],
      visibleNodes: ['browser', 'proxy', 'server'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: 'POST /prompt (HTTP chuẩn)' },
        { from: 'server', to: 'browser', type: 'event', label: 'SSE stream từng token chữ' },
      ],
      metrics: { 'Ưu điểm': 'Thuần HTTP/2, tự reconnect', 'Giới hạn': 'Chỉ 1 chiều, chỉ UTF-8 text' },
    },
  ],
  theory: {
    intro:
      'Server-Sent Events (SSE — chuẩn hóa trong HTML Living Standard) cho phép Server đẩy một luồng sự kiện văn bản liên tục xuống trình duyệt trên duy nhất một kết nối HTTP tiêu chuẩn, không cần bước nâng cấp giao thức phức tạp như WebSocket.',
    beginnerAnalogy: {
      headline: 'SSE giống hệt chiếc "Đài phát thanh FM thông minh" có tính năng tự dò lại sóng và đọc bù đoạn vừa bị mất khi qua hầm!',
      story:
        '- **Mở kênh 1 lần:** Bạn bật đài lên đúng tần số `99.9 MHz` (gửi duy nhất 1 request HTTP với `Accept: text/event-stream`).\n- **Chảy 1 chiều liên tục:** Từ giây phút đó, đài phát thanh (Server) cứ thế phát thanh tin tức, tỷ số bóng đá, giá vàng xuống loa của bạn (**Server → Client**). Bạn không nói ngược vào loa radio được; muốn yêu cầu bài hát thì bạn nhắn tin riêng lên tổng đài (gọi HTTP `POST` bình thường).\n- **Tín hiệu giữ sóng:** Giữa các bản tin nếu im lặng lâu, đài phát 1 tiếng tít siêu nhỏ mà tai bạn không để ý (`: ping`) để chiếc radio biết đài vẫn đang phát sóng.\n- **Qua hầm mất sóng & đọc bù:** Xe chui vào hầm bị mất sóng đúng lúc phát thanh viên vừa đọc xong tin số 42. Vừa ra khỏi hầm, radio **tự động bắt lại sóng** và nhắn lên đài *"Tôi mới nghe tới tin 42"* (`Last-Event-ID: 42`) để đài lập tức đọc bù tin 43, 44 trước khi đọc tiếp tin 45!',
      mapping: [
        { realLife: 'Bật đài đúng tần số 1 lần rồi nghe mãi', techConcept: '`Content-Type: text/event-stream`', meaning: 'Giữ mở 1 HTTP Response liên tục (Chunked / HTTP/2 Data Frames) thay vì đóng lại.' },
        { realLife: 'Phát thanh viên chỉ nói 1 chiều xuống loa', techConcept: 'Unidirectional Stream (Server → Client)', meaning: 'Tối ưu cho streaming chữ AI, thông báo, bảng giá mà không tốn độ phức tạp WebSocket.' },
        { realLife: 'Nhắn yêu cầu bài hát qua hotline riêng', techConcept: '`fetch("POST /api/chat")` + nhận SSE', meaning: 'Khi Client cần gửi dữ liệu dài (prompt AI), gửi qua HTTP `POST` bình thường.' },
        { realLife: 'Tiếng tít nhỏ giữa khoảng lặng giữ sóng', techConcept: 'SSE Comment Heartbeat (`: ping\\n\\n`)', meaning: 'Giữ NAT/Proxy không cắt kết nối rảnh và phát hiện sớm socket chết.' },
        { realLife: 'Ra khỏi hầm tự dò lại & báo "tới tin #42"', techConcept: 'Auto-reconnect + `Last-Event-ID: 42`', meaning: 'Trình duyệt tự động kết nối lại và gửi ID cuối để Server phát bù không sót tin.' },
      ],
    },
    sections: [
      {
        heading: '1. SSE hoạt động thế nào dưới lớp HTTP? (Chunked Transfer & HTTP/2 Streams)',
        paragraphs: [
          'Nhiều người lầm tưởng SSE là một giao thức mới tách biệt với HTTP. Thực tế, **SSE là HTTP 100% thuần túy**! Điểm khác biệt duy nhất so với một HTTP Response thông thường (ví dụ tải file JSON 2 KB có header `Content-Length: 2048`) là Server **không khai báo `Content-Length`** và không bao giờ gửi tín hiệu kết thúc body cho đến khi phiên stream hoàn tất.',
          'Trên HTTP/1.1, Server sử dụng `Transfer-Encoding: chunked` để đẩy từng mẩu văn bản nhỏ xuống mạng ngay khi có dữ liệu. Trên **HTTP/2** (chuẩn khuyến nghị cho SSE), kết nối là một HTTP/2 Stream mang các khung `DATA` liên tiếp — cho phép trình duyệt mở đồng thời hàng trăm luồng SSE và REST API trên **duy nhất 1 kết nối TCP** mà không lo nghẽn cổ chai!',
        ],
      },
      {
        heading: '2. Giải phẫu gói tin `text/event-stream` và 4 trường cốt lõi',
        paragraphs: [
          'Giao thức dây (wire format) của SSE được thiết kế tối giản tuyệt đối bằng văn bản UTF-8. Mỗi sự kiện gồm các dòng `tên_trường: giá_trị` và **bắt buộc kết thúc bằng hai dấu xuống dòng liên tiếp (`\\n\\n`)** để trình duyệt biết đã đủ 1 sự kiện và kích hoạt callback:',
        ],
        code: {
          language: 'http',
          caption: 'Phản hồi HTTP chuẩn của một kênh SSE (đầy đủ Header chống buffer + Heartbeat + Event)',
          content: `HTTP/2 200 OK
Content-Type: text/event-stream; charset=utf-8
Cache-Control: no-cache, no-transform
X-Accel-Buffering: no

: keep-alive heartbeat

id: 101
event: price_update
retry: 3000
data: {"symbol":"FPT","price":132500}

id: 102
event: price_update
data: {"symbol":"VCB","price":91200}
`,
        },
        bullets: [
          '**`data:`** Nội dung sự kiện (thường là chuỗi JSON). Nếu một sự kiện dài nhiều dòng, chỉ cần viết nhiều dòng `data:` liên tiếp, trình duyệt sẽ tự nối bằng dấu `\\n`.',
          '**`event:`** Tên loại sự kiện tùy chỉnh (mặc định là `message`). Client lắng nghe chính xác bằng `es.addEventListener("price_update", ...)`.',
          '**`id:`** Mã định danh sự kiện — trình duyệt tự lưu vào bộ nhớ để gửi lên qua header `Last-Event-ID` khi tự động reconnect.',
          '**`retry:`** Số mili-giây trình duyệt chờ trước khi thử nối lại nếu mất mạng (ví dụ `retry: 3000`).',
          '**Dòng bắt đầu bằng `:`** (ví dụ `: ping`) là comment bị bỏ qua — dùng làm Heartbeat giữ kết nối.',
        ],
      },
      {
        heading: '3. Bí mật của ChatGPT: Vượt giới hạn `EventSource` bằng `fetch()` + `ReadableStream`',
        paragraphs: [
          'Đối tượng `window.EventSource` có sẵn trong trình duyệt cực kỳ tiện lợi nhưng tồn tại **2 hạn chế lớn**: (1) chỉ hỗ trợ phương thức `GET` (không gửi được body JSON prompt dài hàng chục nghìn ký tự), và (2) **không cho phép gắn custom HTTP Header như `Authorization: Bearer <JWT>`**.',
          'Đó chính là lý do **OpenAI (ChatGPT), Anthropic (Claude) và Google (Gemini)** đều không dùng `new EventSource()`, mà dùng chuẩn **SSE qua `fetch("POST ...")` kết hợp `ReadableStream`** (hoặc thư viện `@microsoft/fetch-event-source`). Cách này vừa gửi được body prompt + JWT an toàn trong Header, vừa tận dụng trọn vẹn giao thức `text/event-stream` nhẹ nhàng:',
        ],
        code: {
          language: 'javascript',
          caption: 'Đọc luồng SSE từ request POST có Authorization Header (mô hình ChatGPT)',
          content: `const res = await fetch('/api/ai/chat', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + accessToken,
    'Accept': 'text/event-stream',
  },
  body: JSON.stringify({ prompt: 'Giai thich SSE de hieu nhat' }),
});

const reader = res.body.getReader();
const decoder = new TextDecoder('utf-8');
let buffer = '';

while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  buffer += decoder.decode(value, { stream: true });
  const frames = buffer.split('\\n\\n');
  buffer = frames.pop() || '';
  for (const frame of frames) {
    if (frame.startsWith('data: ')) {
      const payload = frame.slice(6);
      if (payload === '[DONE]') return;
      appendTokenToUI(JSON.parse(payload).delta);
    }
  }
}`,
        },
      },
      {
        heading: '4. So sánh toàn diện: SSE vs WebSocket vs Long-polling',
        paragraphs: [
          'Rất nhiều lập trình viên mặc định mang WebSocket ra dùng cho mọi tính năng real-time mà quên kiểm tra xem mình có thực sự cần giao tiếp 2 chiều tần suất cao hay không. Bảng dưới đây giúp bạn ra quyết định kiến trúc sắc bén:',
        ],
        table: {
          headers: ['Tiêu chí', 'Long-polling', 'Server-Sent Events (SSE)', 'WebSocket'],
          rows: [
            ['Hướng truyền', 'Giả lập đẩy 1 chiều', '**1 chiều thật** (Server → Client)', '**2 chiều toàn phần** (Full-duplex)'],
            ['Giao thức', 'HTTP thuần', 'HTTP/1.1, HTTP/2, HTTP/3 thuần', 'Giao thức riêng (`ws://`, `wss://`) qua Upgrade'],
            ['Kiểu dữ liệu', 'Text / Binary', 'Chỉ văn bản UTF-8 (JSON/Text)', '**Text & Nhị phân** (Binary / Protobuf)'],
            ['Tự động Reconnect', 'Phải tự code', '**Có sẵn** (`EventSource` + `Last-Event-ID`)', 'Phải tự code Reconnect + Backoff'],
            ['Tường lửa / CDN / Proxy', '100% tương thích', 'Gần 100% (chỉ cần tắt Buffering)', 'Hay bị Proxy công ty chặn hoặc cắt idle'],
            ['HTTP/2 Multiplexing', 'Có', '**Có** (100+ stream trên 1 kết nối TCP)', 'Thường chiếm 1 kết nối TCP riêng'],
            ['Chi phí vận hành Scale', 'Trung bình', '**Thấp** (dễ graceful rolling deploy)', '**Cao** (Stateful Gateway + Sticky + Broker)'],
          ],
        },
      },
      {
        heading: '5. Vận hành SSE ở Production: Chống Buffering, HTTP/2 & Dọn Zombie Socket',
        paragraphs: [
          'Để một hệ thống SSE phục vụ mượt mà 50.000 người dùng đồng thời mà không sập sau vài ngày chạy, kỹ sư Backend/SRE cần kiểm soát chặt 3 điểm kỹ thuật:',
        ],
        bullets: [
          '**Tắt đệm & nén trên Proxy:** Luôn gửi `X-Accel-Buffering: no` và `Cache-Control: no-cache, no-transform` để Nginx/Cloudflare xả ngay từng chunk, đồng thời tắt Gzip cho route `/stream` (vì Gzip phải gom đủ khối vài KB mới nén hiệu quả).',
          '**Bắt buộc bật HTTP/2:** Trên HTTP/1.1, mỗi trình duyệt chỉ mở tối đa 6 kết nối TCP/domain — mở 6 tab có SSE là tab thứ 7 đóng băng ngay lập tức. HTTP/2 giải quyết triệt để bằng Multiplexing (mặc định ≥ 100 stream song song trên 1 kết nối TCP).',
          '**Dọn dẹp tài nguyên khi ngắt kết nối:** Phải gửi heartbeat `: ping\\n\\n` mỗi 15–25s và luôn đăng ký `req.on("close", cleanup)` để xóa timer và gỡ subscriber khỏi RAM/Redis — nếu quên, bộ nhớ Server sẽ phình dần tới lúc bị Linux OOM-Kill!',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Nginx / Cloudflare "nuốt chữ" vì Response Buffering',
        scenario: 'Backend đẩy 20 token/giây qua SSE, chạy local thấy chữ chạy mượt như ChatGPT, nhưng deploy lên production sau Nginx thì màn hình trắng 15 giây rồi xả ùa cả đoạn văn một lúc!',
        impact: 'Phá hỏng hoàn toàn trải nghiệm real-time; người dùng tưởng AI bị treo và bấm F5 gửi lại prompt tốn gấp đôi tiền GPU.',
        mitigation: 'Thêm header **`X-Accel-Buffering: no`** và `Cache-Control: no-cache, no-transform` từ Backend, cấu hình `proxy_buffering off;` trong block `location /stream` của Nginx, và tắt Gzip trên route stream.',
      },
      {
        title: 'Đóng băng tab thứ 7 do giới hạn 6 kết nối/domain trên HTTP/1.1',
        scenario: 'Ứng dụng vẫn chạy HTTP/1.1 và mỗi tab mở 1 kết nối `EventSource` nhận thông báo. Người dùng mở 6 tab sản phẩm cùng lúc.',
        impact: 'Mọi request API/tải ảnh trên tab thứ 7 (thậm chí bấm nút Mua hàng) bị **treo cứng vô thời hạn** vì hết sạch 6 slot TCP cho phép trên cùng domain!',
        mitigation: 'Bật **HTTP/2** trên Load Balancer/CDN (cho phép ghép ≥ 100 luồng song song trên 1 TCP), hoặc dùng `SharedWorker` chia sẻ duy nhất 1 kênh SSE cho toàn bộ các tab.',
      },
      {
        title: 'Rò rỉ bộ nhớ (Memory Leak) do Zombie Connection không dọn dẹp',
        scenario: 'Server lưu danh sách các kết nối SSE vào một `Map` trong RAM và đặt `setInterval` đẩy sự kiện, nhưng không gửi heartbeat và quên hủy listener khi `req.on("close")` xảy ra.',
        impact: 'Mỗi ngày có hàng chục nghìn lượt đóng tab/rớt 4G để lại các object response chết trong RAM → bộ nhớ tăng đều đặn cho tới khi Server crash OOM sau 3–7 ngày.',
        mitigation: 'Gửi `: ping\\n\\n` mỗi 20 giây để hệ điều hành phát hiện socket đứt sớm, và luôn gọi `clearInterval()` + xóa khỏi danh sách subscriber trong cả sự kiện `close` lẫn nhánh `catch` khi ghi lỗi.',
      },
      {
        title: 'Rò rỉ JWT trên URL Query String (`?token=eyJ...`)',
        scenario: 'Vì `new EventSource()` không hỗ trợ gắn Header `Authorization`, lập trình viên tiện tay truyền thẳng Access Token lên URL: `new EventSource("/stream?token=eyJhbG...")`.',
        impact: 'JWT bị ghi trần trụi vào Access Log của Nginx/ALB, lịch sử trình duyệt, proxy doanh nghiệp và header `Referer` — vi phạm nghiêm trọng bảo mật!',
        mitigation: 'Dùng Cookie `HttpOnly; Secure; SameSite=Lax` (tự động gửi kèm `EventSource`), hoặc đổi lấy mã ticket dùng 1 lần sống 10 giây qua `POST`, hoặc dùng `fetch()` + `ReadableStream` với header `Authorization: Bearer`.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Chọn công nghệ cho AI Token Streaming và Thông báo chuông',
        junior: 'Lập tức dựng cụm WebSocket với Socket.IO, tự code quản lý room, heartbeat, sticky session chỉ để đẩy chữ 1 chiều.',
        senior: 'Dùng **SSE trên HTTP/2** (hoặc `fetch()` + `ReadableStream` khi cần gửi `POST` + JWT), giữ nguyên hạ tầng Load Balancer/Auth HTTP sẵn có và cắt giảm 80% độ phức tạp vận hành.',
      },
      {
        topic: 'Bảo vệ Server trước Zombie SSE Connection',
        junior: 'Chỉ ghi `res.write()` khi có tin mới, không heartbeat và quên gỡ subscriber khi client đóng kết nối → tràn RAM sau vài ngày chạy production.',
        senior: 'Chạy heartbeat `: ping\\n\\n` mỗi 20 giây, xử lý lỗi ghi (backpressure/broken pipe) và dọn triệt để timer + subscription trong `req.on("close")`.',
      },
      {
        topic: 'Xác thực người dùng cho kênh SSE',
        junior: 'Gắn thẳng JWT dài hạn vào URL `/api/stream?token=...` cho nhanh.',
        senior: 'Dùng Cookie `HttpOnly; Secure` hoặc `fetch()` + `Authorization: Bearer` (nếu cần `EventSource` cross-origin thì dùng One-time Ticket sống 10 giây lưu trên Redis).',
      },
      {
        topic: 'Chống mất sự kiện khi mạng di động chập chờn',
        junior: 'Không gửi trường `id:` trong sự kiện SSE, nên khi 4G chập chờn khách bị mất sạch các thông báo phát sinh lúc rớt mạng.',
        senior: 'Gắn `id: <redis-stream-id>` cho từng gói SSE, lưu buffer ngắn hạn (5–15 phút) trong Redis Streams và đọc `Last-Event-ID` để phát bù trọn vẹn khi Client reconnect.',
      },
    ],
    myths: [
      {
        myth: 'SSE chỉ chạy được với phương thức `GET`, nên không thể dùng cho ChatGPT vì prompt AI quá dài.',
        truth:
          'Chỉ riêng API `window.EventSource` bị giới hạn `GET`. Định dạng `text/event-stream` hoàn toàn hoạt động mượt mà với `POST` thông qua `fetch()` + `ReadableStream` — đây chính là chuẩn mà OpenAI API, Claude API và Gemini đang sử dụng hàng tỷ lượt mỗi ngày!',
      },
      {
        myth: 'Bật nén Gzip cho toàn bộ API trên Nginx sẽ giúp SSE truyền chữ nhanh hơn.',
        truth:
          'Ngược lại! Thuật toán nén Gzip cần gom đủ một khối dữ liệu (thường vài KB) trước khi nén và xả xuống mạng, vô tình biến thành một dạng **Buffering** làm chữ SSE bị giật cục theo từng đoạn lớn. Luôn tắt Gzip hoặc dùng `Cache-Control: no-transform` cho endpoint SSE.',
      },
      {
        myth: 'Dùng `EventSource` là tự động không bao giờ mất tin nhắn mà Backend không cần làm gì thêm.',
        truth:
          'Trình duyệt chỉ làm giúp 1 nửa việc: tự động nối lại và gửi header `Last-Event-ID`. Nếu Backend **không gán trường `id:`** cho từng sự kiện và **không lưu lịch sử ngắn hạn** (Redis Streams / DB) để đọc bù khi thấy `Last-Event-ID`, tin nhắn rơi lúc mất mạng vẫn sẽ mất bình thường!',
      },
      {
        myth: 'SSE kém bảo mật hơn WebSocket vì truyền dữ liệu bằng chữ văn bản thường.',
        truth:
          'Hoàn toàn sai! Khi chạy trên HTTPS (`https://`), toàn bộ luồng SSE được mã hóa đầu cuối bằng **TLS 1.3** hệt như `wss://`. Thậm chí SSE còn thừa hưởng nguyên vẹn chính sách CORS và bộ lọc WAF HTTP có sẵn của doanh nghiệp.',
      },
    ],
    references: [
      { label: 'MDN — Using Server-Sent Events (Hướng dẫn chuẩn)', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events' },
      { label: 'WHATWG HTML Living Standard — Server-Sent Events Specification', url: 'https://html.spec.whatwg.org/multipage/server-sent-events.html' },
      { label: 'MDN — Streams API & ReadableStream (Cách đọc SSE qua fetch POST)', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Streams_API/Using_readable_streams' },
      { label: 'Nginx Documentation — proxy_buffering & X-Accel-Buffering', url: 'https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_buffering' },
    ],
  },
  realWorld: [
    {
      app: 'ChatGPT / Claude / Gemini',
      tag: 'AI Token Streaming',
      title: 'Tại sao chữ trên ChatGPT chạy từng từ một qua SSE thay vì WebSocket?',
      story:
        'Khi bạn gửi 1 câu hỏi (`POST /backend-api/conversation`), mô hình LLM mất 10–30 giây để sinh hết câu trả lời dài 600 từ. Thay vì để người dùng nhìn vòng xoay suốt 20 giây, OpenAI trả về luồng `Content-Type: text/event-stream` bắn ngay từng token (`data: {"choices":[{"delta":{"content":"Xin"}}]}`) ngay khi GPU tính xong. SSE đi qua mọi Cloudflare/CDN và tường lửa công ty không cần nâng cấp giao thức, rồi đóng gọn gàng bằng tín hiệu `data: [DONE]`.',
      takeaway: 'Cảm nhận tốc độ (Perceived Latency — Time To First Token) giảm hơn 40 lần: từ 20 giây xuống dưới 0,5 giây nhờ SSE!',
    },
    {
      app: 'Bảng giá chứng khoán SSI / TCBS',
      tag: 'Market Data Feed',
      title: 'Đẩy biến động giá và khớp lệnh 1 chiều cho hàng trăm nghìn nhà đầu tư',
      story:
        'Trên màn hình xem bảng giá chứng khoán (chỉ đọc theo thời gian thực, còn lệnh đặt mua/bán đi qua REST API riêng có ký xác thực OTP), luồng dữ liệu hoàn toàn là 1 chiều từ sàn xuống hàng trăm nghìn trình duyệt. SSE trên HTTP/2 tận dụng hạ tầng Load Balancer HTTP sẵn có và cơ chế `Last-Event-ID` để nhà đầu tư dùng 4G không bị hụt nến giá khi di chuyển.',
      takeaway: 'Khi bài toán chủ yếu là đẩy dữ liệu 1 chiều Server → Client, SSE luôn là ứng cử viên số 1 cần cân nhắc trước WebSocket.',
    },
    {
      app: 'GitHub Actions / Vercel / GitLab CI',
      tag: 'Live Build Logs',
      title: 'Xem hàng nghìn dòng log build & deploy chạy trực tiếp trên trình duyệt',
      story:
        'Khi lập trình viên push code lên GitHub hoặc Vercel, hàng nghìn dòng log từ container build cần hiện dần theo thời gian thực trên trình duyệt. Vì dữ liệu hoàn toàn là text UTF-8 chảy 1 chiều từ Server xuống, SSE (kết hợp lưu trữ log theo offset/ID) giúp truyền tải siêu nhẹ, tự nối lại đúng dòng đang xem nếu rớt mạng mà không cần duy trì hạ tầng WebSocket phức tạp.',
      takeaway: 'Log streaming và theo dõi tiến trình tác vụ dài là mảnh đất màu mỡ nhất của SSE.',
    },
  ],
  lab: {
    folderPath: 'labs/m5-02-sse-streaming',
    summary: 'Kiểm chứng sức mạnh của SSE trực tiếp trên **Realtime Simulator** ở Tab ④, sau đó dùng `curl.exe -N` trên Windows PowerShell để bắt luồng `text/event-stream` sống của Wikipedia, kiểm tra header `Last-Event-ID` và quan sát cơ chế streaming không buffer.',
    tools: ['Realtime Simulator', 'Windows PowerShell', 'curl.exe'],
    steps: [
      {
        title: 'Bước 1: So sánh SSE với Polling trên Realtime Simulator',
        instruction: 'Chọn chế độ **SSE** ở **Realtime Simulator** phía trên, bấm phát liên tục 5 sự kiện và quan sát rằng chỉ có DUY NHẤT 1 kết nối HTTP được mở lúc đầu — toàn bộ 5 sự kiện sau chảy thẳng 1 chiều không cần gửi thêm request mới nào.',
      },
      {
        title: 'Bước 2: Hứng luồng SSE thật từ Wikipedia Recent Changes bằng `curl.exe -N`',
        instruction: 'Chạy lệnh dưới trong PowerShell (cờ `-N` tắt buffering của `curl.exe`, `--max-time 6` tự dừng sau 6 giây) để tận mắt xem dữ liệu người dùng toàn cầu đang chỉnh sửa Wikipedia đổ về từng gói một.',
        command: 'curl.exe -N -i --max-time 6 -H "Accept: text/event-stream" https://stream.wikimedia.org/v2/stream/recentchange',
        expectedOutput: 'HTTP/2 200 \r\ncontent-type: text/event-stream; charset=utf-8\r\ncache-control: no-cache\r\n\r\nevent: message\nid: [{"topic":"eqiad.mediawiki.recentchange","partition":0,"offset":51209412}]\ndata: {"wiki":"viwiki","title":"Ha Noi","user":"MinhTran","bot":false}\n',
        tip: 'Chú ý header `content-type: text/event-stream`, mỗi bản tin đều có `event:`, `id:`, `data:` và ngăn cách bởi một dòng trắng!',
      },
      {
        title: 'Bước 3: Kiểm chứng header `Last-Event-ID` mà trình duyệt gửi khi tự nối lại',
        instruction: 'Mô phỏng yêu cầu tự động kết nối lại của `EventSource` sau khi nhận tới sự kiện số 42 bằng cách gửi header `Last-Event-ID: 42` lên `httpbin.org/headers` để thấy chính xác Server nhận được gì.',
        command: 'curl.exe -s -H "Accept: text/event-stream" -H "Last-Event-ID: 42" https://httpbin.org/headers',
        expectedOutput: '{\n  "headers": {\n    "Accept": "text/event-stream",\n    "Host": "httpbin.org",\n    "Last-Event-Id": "42",\n    "User-Agent": "curl/8.x"\n  }\n}',
        tip: 'Backend chỉ cần đọc `req.headers["last-event-id"]` là biết chính xác phải phát bù từ sự kiện số 43 trở đi!',
      },
      {
        title: 'Bước 4: Quan sát HTTP Chunked Streaming không bị dồn cục với `curl.exe -N`',
        instruction: 'Gọi endpoint `/stream/3` của `httpbin.org` với cờ `-N` (no-buffer) để xem Server xả lần lượt 3 dòng dữ liệu trên duy nhất 1 kết nối HTTP giữ mở.',
        command: 'curl.exe -i -N https://httpbin.org/stream/3',
        expectedOutput: 'HTTP/2 200 \r\ncontent-type: application/json\r\n\r\n{"id": 0, "url": "https://httpbin.org/stream/3"}\n{"id": 1, "url": "https://httpbin.org/stream/3"}\n{"id": 2, "url": "https://httpbin.org/stream/3"}',
        tip: 'Bạn cũng có thể mở thư mục `labs/m5-02-sse-streaming` để tự chạy server SSE cục bộ bằng Node.js và thử rút/cắm lại mạng!',
      },
    ],
    reflectionQuestions: [
      'Tại sao header `X-Accel-Buffering: no` lại cực kỳ quan trọng khi đặt Nginx trước một SSE Server?',
      'Nếu bạn cần xác thực SSE bằng JWT trong Header `Authorization: Bearer ...`, vì sao `new EventSource()` mặc định không làm được và 3 cách giải quyết an toàn là gì?',
      'Tại sao dòng heartbeat trong SSE lại bắt đầu bằng dấu hai chấm (`: ping\\n\\n`) thay vì gửi `data: ping\\n\\n`?',
      'Điều gì sẽ xảy ra với ứng dụng web dùng SSE nếu máy chủ vẫn đang chạy HTTP/1.1 mà người dùng mở cùng lúc 7 tab?',
    ],
  },
  quiz: [
    {
      id: 'm5-02-q1',
      kind: 'single',
      prompt: 'Header phản hồi nào bắt buộc phải có để trình duyệt nhận diện đây là luồng Server-Sent Events (SSE)?',
      options: [
        'Content-Type: application/event-stream',
        'Content-Type: text/event-stream',
        'Transfer-Encoding: event-stream',
        'Content-Type: multipart/x-mixed-replace',
      ],
      correctIndex: 1,
      explanation: 'SSE chạy hoàn toàn trên HTTP chuẩn (không dùng header `Upgrade`) và được nhận diện bằng header `Content-Type: text/event-stream`.',
    },
    {
      id: 'm5-02-q2',
      kind: 'single',
      prompt: 'Khi kết nối `EventSource` bị rớt mạng và trình duyệt tự động kết nối lại, trình duyệt gửi header nào lên Server để nhận bù các sự kiện bị lỡ?',
      options: [
        'If-Modified-Since',
        'X-Reconnect-Count',
        'Last-Event-ID',
        'Event-Resume-Cursor',
      ],
      correctIndex: 2,
      explanation: 'Nếu các bản tin SSE trước đó có đính kèm trường `id: <mã>`, trình duyệt tự động lưu ID cuối cùng và gửi lại lên Server qua header chuẩn `Last-Event-ID`.',
    },
    {
      id: 'm5-02-q3',
      kind: 'incident',
      context: 'Ứng dụng AI streaming chữ bằng SSE chạy cực mượt trên localhost. Sau khi deploy lên server thật phía sau Nginx Reverse Proxy, người dùng thấy màn hình trắng trơn suốt 15 giây rồi toàn bộ câu trả lời dài 400 từ mới hiện ùa ra cùng một lúc.',
      prompt: 'Nguyên nhân khả dĩ nhất gây ra sự cố này là gì?',
      options: [
        'Nginx tự động chuyển luồng SSE sang giao thức HTTP/1.0 khiến trình duyệt phải chờ đóng kết nối',
        'Backend chưa khai báo trường `retry: 3000` nên `EventSource` gom toàn bộ chunk mới hiển thị',
        'Trình duyệt tự bật bộ đệm bảo mật trên HTTPS cho đến khi nhận đủ ký tự kết thúc `data: [DONE]`',
        'Nginx bật Response Buffering hoặc Gzip gom khối nên giữ dữ liệu lại rồi mới xả',
      ],
      correctIndex: 3,
      explanation: 'Nginx mặc định bật `proxy_buffering on` để gom dữ liệu tối ưu băng thông, vô tình phá hủy tính thời gian thực của SSE. Tắt buffering bằng `X-Accel-Buffering: no` và `Cache-Control: no-cache, no-transform` sẽ giải quyết ngay.',
    },
    {
      id: 'm5-02-q4',
      kind: 'single',
      prompt: 'Vì sao chạy SSE trên HTTP/2 lại khắc phục triệt để lỗi treo trình duyệt khi mở nhiều tab so với HTTP/1.1?',
      options: [
        'HTTP/2 ghép hàng trăm stream song song trên 1 kết nối TCP, xóa giới hạn 6 kết nối',
        'HTTP/2 tự động chia sẻ một phiên `EventSource` duy nhất giữa mọi tab nhờ cơ chế BroadcastChannel',
        'HTTP/2 cho phép nén toàn bộ luồng `text/event-stream` xuống UDP nên không tốn slot TCP của tab',
        'HTTP/2 tự động đóng kết nối SSE ở các tab đang ẩn để nhường tài nguyên cho tab đang hoạt động',
      ],
      correctIndex: 0,
      explanation: 'HTTP/2 Multiplexing cho phép mở hàng trăm stream SSE và API song song trên cùng 1 kết nối TCP duy nhất (mặc định thường 100 stream đồng thời), xóa bỏ hoàn toàn giới hạn 6 kết nối của HTTP/1.1.',
    },
    {
      id: 'm5-02-q5',
      kind: 'single',
      prompt: 'Bài toán nào sau đây KHÔNG phù hợp để dùng SSE thuần túy?',
      options: [
        'Streaming từng token câu trả lời văn bản từ mô hình AI lớn như ChatGPT hoặc Claude về web',
        'Đẩy thông báo chuông, trạng thái đơn hàng và dòng log build CI/CD theo thời gian thực xuống web',
        'Game nhiều người chơi truyền dữ liệu nhị phân 60 lần/giây theo cả hai chiều',
        'Phát trực tiếp biến động bảng giá chứng khoán và tỷ số bóng đá cho hàng trăm nghìn người',
      ],
      correctIndex: 2,
      explanation: 'SSE chỉ hỗ trợ 1 chiều (Server → Client) và chỉ truyền văn bản UTF-8, do đó không phù hợp cho game 2 chiều tần suất cao/nhị phân (cần WebSocket hoặc WebRTC DataChannel).',
    },
    {
      id: 'm5-02-q6',
      kind: 'incident',
      context: 'Một SSE Server viết bằng Node.js phục vụ 5.000 người dùng online liên tục. Lượng người dùng không hề tăng thêm, nhưng biểu đồ RAM của container cứ tăng đều đặn 400 MB mỗi ngày và sau đúng 5 ngày thì container bị Kubernetes giết vì lỗi `OOMKilled` (tràn bộ nhớ).',
      prompt: 'Nguyên nhân nào sau đây có khả năng cao nhất gây ra hiện tượng rò rỉ bộ nhớ này?',
      options: [
        'Header `Last-Event-ID` của trình duyệt tích lũy lịch sử sự kiện trong bộ đệm nội bộ của Node.js',
        'HTTP/2 Multiplexing giữ nguyên toàn bộ các stream cũ trong bộ nhớ cho đến khi khởi động lại Pod',
        'Định dạng `text/event-stream` không dùng nén Gzip nên tốn gấp đôi RAM lưu chuỗi UTF-8 ở Server',
        'Thiếu heartbeat và quên hủy timer/subscriber khi `req.on("close")`, tích tụ zombie',
      ],
      correctIndex: 3,
      explanation: 'Với các kết nối sống lâu như SSE, nếu không có heartbeat để phát hiện socket đứt ngầm và không dọn dẹp sạch timer + tham chiếu response trong `req.on("close")`, bộ nhớ sẽ rò rỉ tích lũy đến khi crash OOM.',
    },
  ],
  interview: [
    {
      question: 'Tại sao OpenAI (ChatGPT) và hầu hết nền tảng LLM lại chọn SSE thay vì WebSocket để truyền câu trả lời từ AI?',
      answer:
        'Bởi vì luồng tương tác AI bản chất là **1 câu hỏi từ Client (`POST`) → 1 dòng token văn bản chảy 1 chiều từ Server xuống**. SSE chạy trên HTTP thuần nên tương thích hoàn toàn với Cloudflare/CDN, WAF, tường lửa doanh nghiệp và hạ tầng Load Balancer sẵn có; dễ dàng tích hợp với `fetch()` + `ReadableStream`, hỗ trợ HTTP/2 multiplexing và không phải gánh chi phí vận hành cụm WebSocket stateful (Sticky Session, Message Broker, Ping/Pong phức tạp).',
    },
    {
      question: 'API `EventSource` mặc định không cho gắn header `Authorization: Bearer <JWT>`. Nếu đồng nghiệp đề xuất truyền `?token=<JWT>` lên URL, bạn phản hồi thế nào và đề xuất giải pháp gì?',
      answer:
        'Tôi sẽ chặn ngay phương án đưa JWT lên URL vì token sẽ bị ghi trần trụi vào Access Log của Nginx/Load Balancer, lịch sử trình duyệt, proxy trung gian và header `Referer`. Ba giải pháp chuẩn production là: (1) dùng **Cookie `HttpOnly; Secure; SameSite=Lax`** (trình duyệt tự động đính kèm `EventSource`); (2) dùng **`fetch()` + `ReadableStream`** để truyền `Authorization: Bearer` sạch sẽ trong Header; hoặc (3) gọi `POST /sse-ticket` lấy **mã ticket ngẫu nhiên dùng 1 lần (sống 10 giây)** lưu trên Redis rồi mới mở `EventSource` với ticket đó.',
    },
    {
      question: 'Làm sao thực hiện Rolling Deployment (deploy bản mới không downtime) cho cụm 5 SSE Server mà không làm rơi sự kiện của 20.000 khách hàng đang kết nối?',
      answer:
        'Kết hợp thiết kế sự kiện có ID + Graceful Shutdown: (1) Mọi sự kiện đều được ghi vào nguồn chung như **Redis Streams hoặc Kafka** kèm ID tăng dần; (2) Khi deploy node cũ, Load Balancer ngừng đưa kết nối mới vào node đó, còn node cũ đóng dần các kết nối SSE hiện có theo từng đợt nhỏ (kèm giá trị `retry:` có jitter để tránh bão reconnect); (3) Trình duyệt tự động mở lại kết nối sang 4 node mới kèm header **`Last-Event-ID`**, và các node mới đọc từ Redis Streams phát bù trọn vẹn không rơi sự kiện nào.',
    },
  ],
  deliverable: {
    title: 'Thiết kế Endpoint SSE thông báo trạng thái đơn hàng có chống Buffering, bù tin & chống tràn RAM',
    brief:
      'Bạn cần xây dựng endpoint `GET /api/orders/stream` dùng SSE cho 20.000 người dùng cùng theo dõi trạng thái đơn hàng thời gian thực. Hãy thiết kế chi tiết:\n1) Bộ HTTP Response Headers bắt buộc + cấu hình Nginx để chống dồn cục dữ liệu\n2) Định dạng payload SSE và luồng đọc bù bằng `Last-Event-ID` qua Redis Streams\n3) Cơ chế Heartbeat, dọn dẹp tài nguyên chống Memory Leak và chiến lược xác thực an toàn.',
    rubric: [
      '25% Đầy đủ Header chuẩn (`Content-Type: text/event-stream; charset=utf-8`, `Cache-Control: no-cache, no-transform`, `X-Accel-Buffering: no`) và cấu hình Nginx HTTP/2 + `proxy_buffering off`',
      '25% Định dạng đúng wire format SSE (`id:`, `event:`, `data:`, `retry:`, `\\n\\n`) và thiết kế đọc bù sự kiện từ Redis Streams (`XRANGE`) theo `Last-Event-ID`',
      '25% Có Heartbeat `: ping\\n\\n` mỗi 20s và cơ chế cleanup (`req.on("close")`) gỡ timer + unsubscribe để đảm bảo 0% Memory Leak',
      '25% Xác thực an toàn (Cookie `HttpOnly` hoặc One-time Ticket / `fetch` Bearer — tuyệt đối không đưa JWT lên URL) và có xử lý Graceful Shutdown',
    ],
    sampleSolution:
      '- **1) HTTP Headers & Nginx:**\n  Backend trả về:\n  `Content-Type: text/event-stream; charset=utf-8`\n  `Cache-Control: no-cache, no-transform`\n  `X-Accel-Buffering: no`\n  Trên Nginx bật `http2 on;`, đặt `proxy_buffering off;`, `gzip off;`, `proxy_read_timeout 65s;` cho route `/api/orders/stream`.\n- **2) Payload & Bù tin bằng Redis Streams:**\n  Mỗi sự kiện đơn hàng được ghi vào Redis Stream `stream:user:<id>` (giữ TTL 15 phút) với Stream ID tự tăng (ví dụ `1734968400000-0`). Bản tin gửi xuống có dạng:\n  `id: 1734968400000-0\\nevent: order_status\\nretry: 3000\\ndata: {"orderId":99,"status":"SHIPPING"}\\n\\n`\n  Khi Client reconnect kèm header `Last-Event-ID`, Server gọi `XRANGE stream:user:<id> (<lastId> +` để phát bù toàn bộ tin bị lỡ trước khi subscribe sự kiện mới.\n- **3) Heartbeat, Cleanup & Xác thực:**\n  Dùng `setInterval` mỗi 20s ghi `: ping\\n\\n` (nhỏ hơn `proxy_read_timeout 65s`). Đăng ký `req.on("close", () => { clearInterval(hb); redisSub.unsubscribe(channel); activeMap.delete(connId); })`. Xác thực bằng Cookie `HttpOnly; Secure; SameSite=Lax` (hoặc `POST /api/sse-ticket` đổi mã dùng 1 lần sống 10 giây nếu chạy cross-domain).',
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu sếp yêu cầu làm tính năng Chat hỗ trợ khách hàng (CSKH) ngay trên web, bạn có thể dùng SSE kết hợp HTTP `POST` được không, hay bắt buộc phải dùng WebSocket? Phân tích ưu/nhược điểm?',
      expectedPoints:
        'Hoàn toàn **làm tốt bằng SSE + HTTP `POST`**! Với chat CSKH (tần suất 1 tin nhắn mỗi vài giây, không cần truyền nhị phân 60 FPS), Client gửi tin qua `POST /messages` (dễ dùng middleware xác thực, rate-limit, retry idempotency HTTP sẵn có) và nhận tin trả lời + trạng thái "nhân viên đang gõ" qua kênh **SSE trên HTTP/2**. Cách này rẻ hơn, đơn giản hơn và ít bị tường lửa chặn hơn WebSocket; chỉ cần chuyển sang WebSocket khi cần tính năng gọi thoại, gửi nhị phân hoặc phòng chat cực đông hàng chục tin/giây.',
    },
    {
      role: 'Security Lead',
      question: 'Nếu một lập trình viên gắn JWT vào query string kiểu `new EventSource("/stream?token=eyJhbG...")` vì `EventSource` không cho thêm Header `Authorization`, rủi ro bảo mật là gì và sửa thế nào?',
      expectedPoints:
        'Token trên URL sẽ bị **lưu trần trụi vào Access Log của Nginx/ALB, lịch sử trình duyệt, proxy doanh nghiệp và header `Referer`**! Nếu log bị rò rỉ, kẻ tấn công chiếm ngay tài khoản. Sửa bằng 1 trong 3 cách chuẩn: (1) dùng Cookie `HttpOnly; Secure; SameSite=Lax` (tự động gửi kèm `EventSource`), (2) gọi `POST` đổi lấy **One-time Ticket** sống 10 giây chỉ có quyền mở stream rồi xóa ngay khỏi Redis sau khi dùng, hoặc (3) dùng `fetch()` + `ReadableStream` để gửi `Authorization: Bearer` trong Header.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Nếu cụm SSE có 5 server và bạn cần ngắt xoay vòng 1 server để nâng cấp bản vá bảo mật (Rolling Deployment), làm sao để không làm mất sự kiện của 5.000 khách đang kết nối vào server đó và tránh bão tái kết nối?',
      expectedPoints:
        'Khi nhận tín hiệu `SIGTERM`, server cũ không cắt đứt đột ngột cả 5.000 kết nối cùng 1 tích tắc: (1) Báo healthcheck fail để Load Balancer ngừng gửi kết nối mới vào; (2) Gửi gói điều chỉnh `retry: <1000 + random(0..4000)>` (Jitter) và đóng dần kết nối theo từng lô (ví dụ 500 kết nối/giây); (3) Trình duyệt tự động reconnect giãn đều sang 4 server còn lại kèm header `Last-Event-ID`, các server mới tra Redis Streams phát bù 100% sự kiện bị lỡ trong 1–5 giây chuyển đổi!',
    },
  ],
};
