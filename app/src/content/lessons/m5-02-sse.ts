import type { Lesson } from '../../types';

export const m5_02_sse: Lesson = {
  slug: 'm5-02-sse',
  module: 5,
  order: 2,
  code: '5.2',
  title: 'Server-Sent Events (SSE)',
  subtitle: 'Hiểu luồng đẩy dữ liệu 1 chiều chuẩn HTTP (`text/event-stream`), cơ chế tự động kết nối lại với `Last-Event-ID`, và lý do ChatGPT chọn SSE thay vì WebSocket.',
  minutes: 16,
  level: 'intermediate',
  simulator: 'realtime-compare',
  outcomes: [
    'Giải thích cách SSE hoạt động trên 1 kết nối HTTP dài duy nhất với `Content-Type: text/event-stream`',
    'Đọc và tạo đúng định dạng bản tin SSE (`id:`, `event:`, `data:`, `retry:` và 2 dấu xuống dòng)',
    'Hiểu cơ chế tự động Reconnect của `EventSource` và khôi phục tin bị sót nhờ header `Last-Event-ID`',
    'Biết cách cấu hình Nginx/Proxy không đệm (`X-Accel-Buffering: no`) và vượt giới hạn 6 kết nối của HTTP/1.1',
  ],
  nodes: [
    { id: 'browser', kind: 'browser', label: 'Trình duyệt', sublabel: 'EventSource API', x: 150, y: 225 },
    { id: 'proxy', kind: 'lb', label: 'Nginx / CDN', sublabel: 'Tắt buffering!', x: 470, y: 225 },
    { id: 'server', kind: 'server', label: 'LLM / Stream API', sublabel: 'text/event-stream', x: 800, y: 155 },
    { id: 'redis', kind: 'cache', label: 'Event Log / Redis', sublabel: 'Lưu lịch sử theo ID', x: 800, y: 330 },
  ],
  edges: [
    { from: 'browser', to: 'proxy', label: '1 kết nối HTTP giữ mở' },
    { from: 'proxy', to: 'server', label: 'Chunked Stream' },
    { from: 'server', to: 'redis', label: 'Đọc bù từ Last-Event-ID' },
  ],
  steps: [
    {
      title: 'Vấn đề: Long-polling phải mở lại kết nối liên tục khi dữ liệu chảy dồn dập!',
      shortTitle: 'Vấn đề stream',
      phase: 'problem',
      body: 'Hãy tưởng tượng ChatGPT đang gõ ra 30 từ mỗi giây hoặc bảng giá chứng khoán nhảy số liên tục. Nếu dùng Long-polling, mỗi từ phải đóng và mở lại 1 HTTP request mới — cực kỳ lãng phí header và gây giật lag.',
      visibleNodes: ['browser', 'server'],
      highlight: ['browser', 'server'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: 'Mở request mới cho từ #1' },
        { from: 'server', to: 'browser', type: 'response', label: 'Từ #1 (đóng request)' },
        { from: 'browser', to: 'server', type: 'request', label: 'Lại mở request cho từ #2!' },
      ],
      metrics: { 'Tần suất đẩy': '30 sự kiện / giây', 'Long-polling': 'Quá tốn overhead' },
    },
    {
      title: 'Bước 1: Trình duyệt mở 1 kênh SSE bằng `GET` chuẩn HTTP',
      shortTitle: 'Mở kênh SSE',
      phase: 'setup',
      body: 'Client tạo `new EventSource("/stream")` (gửi header `Accept: text/event-stream`). Server trả về `200 OK` với `Content-Type: text/event-stream` nhưng **không đóng response**, biến nó thành một đường ống chảy mãi.',
      visibleNodes: ['browser', 'proxy', 'server'],
      highlight: ['server'],
      packets: [
        { from: 'browser', to: 'proxy', type: 'request', label: 'GET /stream (Accept: text/event-stream)' },
        { from: 'proxy', to: 'server', type: 'request', label: 'Forward stream' },
        { from: 'server', to: 'browser', type: 'response', label: '200 OK (text/event-stream, mở liên tục)' },
      ],
      metrics: { 'Giao thức': 'HTTP thuần (1.1 / 2)', 'Hướng dữ liệu': '1 chiều Server → Client' },
    },
    {
      title: 'Bước 2: Server bơm từng mẩu dữ liệu (`event` + `data`) xuống tức thì',
      shortTitle: 'Đẩy từng chunk',
      phase: 'solution',
      body: 'Mỗi khi AI sinh ra 1 token mới hoặc giá cổ phiếu đổi, Server ghi ngay một khối văn bản kết thúc bằng hai dấu xuống dòng (`\\n\\n`). Không cần request mới, không lặp lại HTTP Header!',
      callouts: [
        {
          kind: 'key',
          title: 'Định dạng tối giản của 1 khung SSE',
          text: '`id: 42\\nevent: token\\ndata: {"text":"Xin chào"}\\n\\n` — cực kỳ dễ debug bằng mắt thường hoặc `curl -N`.',
        },
      ],
      visibleNodes: ['browser', 'proxy', 'server'],
      highlight: ['server', 'browser'],
      packets: [
        { from: 'server', to: 'proxy', type: 'event', label: 'id: 41 | data: "Xin "' },
        { from: 'proxy', to: 'browser', type: 'event', label: 'Flush ngay không đệm!' },
        { from: 'server', to: 'browser', type: 'event', label: 'id: 42 | data: "chào bạn"' },
      ],
      metrics: { 'Header lặp lại': '0 byte', 'Độ trễ': 'Vài mili-giây' },
    },
    {
      title: 'Bước 3: Mất mạng giữa chừng → `EventSource` TỰ ĐỘNG kết nối lại!',
      shortTitle: 'Tự Reconnect',
      phase: 'solution',
      body: 'Nếu Wi-Fi chập chờn làm đứt kết nối sau khi vừa nhận `id: 42`, trình duyệt **không cần bạn tự code vòng lặp retry**! Sau 3 giây (hoặc theo trường `retry:`), `EventSource` tự động mở lại kết nối kèm header **`Last-Event-ID: 42`**.',
      visibleNodes: ['browser', 'proxy', 'server', 'redis'],
      highlight: ['browser', 'redis'],
      packets: [
        { from: 'server', to: 'browser', type: 'lost', label: 'Đứt mạng sau id: 42!' },
        { from: 'browser', to: 'server', type: 'request', label: 'Tự nối lại + Last-Event-ID: 42' },
      ],
      metrics: { 'Tự nối lại': 'Có sẵn trong trình duyệt', 'Header bù tin': 'Last-Event-ID: 42' },
    },
    {
      title: 'Bước 4: Server phát bù tin nhắn bị lỡ (43, 44) từ Redis/Log',
      shortTitle: 'Phát bù tin',
      phase: 'solution',
      body: 'Đọc thấy `Last-Event-ID: 42`, Server tra Redis lấy ngay sự kiện 43 và 44 phát sinh trong lúc khách rớt mạng, bơm bù xuống trước rồi mới tiếp tục phát trực tiếp sự kiện 45.',
      visibleNodes: ['browser', 'proxy', 'server', 'redis'],
      highlight: ['redis', 'server'],
      packets: [
        { from: 'server', to: 'redis', type: 'request', label: 'Lấy sự kiện > 42' },
        { from: 'redis', to: 'server', type: 'response', label: 'Trả bù: #43, #44' },
        { from: 'server', to: 'browser', type: 'event', label: 'id: 43, 44, 45 (Không sót tin!)' },
      ],
      metrics: { 'Mất tin khi đứt mạng': '0 tin (nếu có lưu buffer)' },
    },
    {
      title: 'Tóm tắt: Vua của dòng dữ liệu 1 chiều trên nền HTTP',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Nếu Client chỉ cần gửi yêu cầu qua REST bình thường và nhận dòng cập nhật 1 chiều từ Server (AI chat streaming, thông báo, bảng giá, tiến trình build CI/CD), **SSE nhẹ, đơn giản và dễ vận hành hơn WebSocket rất nhiều**.',
      visibleNodes: ['browser', 'proxy', 'server'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: 'POST /prompt (HTTP thường)' },
        { from: 'server', to: 'browser', type: 'event', label: 'SSE stream từng token chữ' },
      ],
      metrics: { 'Ưu điểm': 'Thuần HTTP, tự reconnect', 'Hạn chế': 'Chỉ 1 chiều, chỉ UTF-8 text' },
    },
  ],
  theory: {
    intro:
      'Server-Sent Events (SSE — chuẩn hóa trong HTML Living Standard) cho phép Server đẩy một luồng sự kiện văn bản liên tục xuống trình duyệt qua một kết nối HTTP tiêu chuẩn, không cần nâng cấp giao thức phức tạp như WebSocket.',
    beginnerAnalogy: {
      headline: 'SSE giống hệt chiếc "Đài phát thanh FM" có tính năng tự dò lại sóng và tua lại đoạn vừa bị rè!',
      story:
        '- Bạn bật đài lên đúng tần số `99.9 MHz` (gửi 1 request `GET /stream` duy nhất).\n- Từ giây phút đó, đài phát thanh (Server) cứ thế phát thanh liên tục tin tức, tỷ số bóng đá, giá vàng xuống loa của bạn (**1 chiều Server → Client**). Bạn không nói ngược vào loa radio được; muốn yêu cầu bài hát thì bạn nhắn tin riêng qua số hotline (gọi `POST` HTTP bình thường).\n- Khi xe đi qua hầm bị mất sóng đúng lúc phát thanh viên đang đọc tin số 42, vừa ra khỏi hầm đài **tự động bắt lại sóng** và nhắn lên đài *"Tôi mới nghe tới tin 42"* (`Last-Event-ID: 42`) để đài đọc bù tin 43, 44!',
      mapping: [
        { realLife: 'Bật đài đúng tần số một lần rồi nghe mãi', techConcept: '`GET` + `Content-Type: text/event-stream`', meaning: 'Mở 1 kết nối HTTP giữ sống (keep-alive) nhận dữ liệu liên tục.' },
        { realLife: 'Phát thanh viên chỉ nói 1 chiều xuống loa', techConcept: 'Unidirectional Stream (Server → Client)', meaning: 'Tối ưu cho streaming chữ AI, bảng giá, thông báo mà không cần WebSocket.' },
        { realLife: 'Ra khỏi hầm tự bắt lại sóng & báo "đến tin #42"', techConcept: 'Auto-reconnect + `Last-Event-ID`', meaning: 'Trình duyệt tự động nối lại và gửi ID cuối cùng đã nhận để không sót sự kiện.' },
        { realLife: 'Gửi bài hát yêu cầu qua số hotline riêng', techConcept: '`fetch("POST /api/chat")` + nhận SSE', meaning: 'Khi cần gửi dữ liệu từ Client lên, chỉ cần dùng HTTP `POST` bình thường.' },
      ],
    },
    sections: [
      {
        heading: 'Giải phẫu chuẩn gói tin SSE & mẹo truyền `POST` như ChatGPT',
        paragraphs: [
          'Bản tin SSE là văn bản UTF-8 thuần túy cực kỳ gọn nhẹ. Mỗi sự kiện gồm các trường `id`, `event`, `data`, `retry` và **bắt buộc kết thúc bằng dòng trống (`\\n\\n`)**. Các dòng bắt đầu bằng dấu hai chấm (`: ping`) là comment — thường dùng làm heartbeat mỗi 15–30 giây để giữ kết nối không bị NAT/Firewall cắt:',
        ],
        code: {
          language: 'http',
          caption: 'Phản hồi HTTP chuẩn của một kênh SSE',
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
          '**Lưu ý cực quan trọng:** API `EventSource` mặc định của trình duyệt chỉ hỗ trợ `GET` và **không cho gắn custom header `Authorization: Bearer ...`**!',
          'Đó là lý do **ChatGPT** dùng `fetch()` với `POST /backend-api/conversation` rồi tự đọc `response.body.getReader()` (ReadableStream) để parse định dạng `data: ...\\n\\n` — vừa gửi được body prompt dài + header JWT, vừa hưởng trọn lợi ích streaming 1 chiều của SSE!',
        ],
      },
      {
        heading: 'So sánh nhanh SSE vs WebSocket',
        paragraphs: ['Rất nhiều lập trình viên mặc định mang WebSocket ra dùng cho mọi tính năng real-time, trong khi SSE giải quyết tốt hơn ở 70% bài toán thực tế:'],
        table: {
          headers: ['Tiêu chí', 'Server-Sent Events (SSE)', 'WebSocket'],
          rows: [
            ['Hướng truyền', '1 chiều (Server → Client)', '2 chiều toàn phần (Full-duplex)'],
            ['Giao thức', 'HTTP/1.1, HTTP/2, HTTP/3 thuần', 'Giao thức riêng (`ws://`, `wss://`) qua Upgrade'],
            ['Kiểu dữ liệu', 'Chỉ văn bản UTF-8 (JSON/text)', 'Văn bản & Nhị phân (Binary/Protobuf)'],
            ['Tự động kết nối lại', '**Có sẵn** (`EventSource` + `Last-Event-ID`)', 'Phải tự code logic Reconnect + Backoff'],
            ['Tường lửa / Proxy / Load Balancer', 'Tương thích gần như 100%', 'Hay bị Proxy doanh nghiệp chặn hoặc cắt idle'],
            ['HTTP/2 Multiplexing', '**Có** (100+ stream trên 1 kết nối TCP)', 'Mỗi WebSocket thường chiếm 1 kết nối TCP riêng'],
          ],
        },
      },
    ],
    edgeCases: [
      {
        title: 'Nginx / Cloudflare "nuốt chữ" vì Buffering (Response Buffering)',
        scenario: 'Backend đẩy 20 token mỗi giây qua SSE, chạy local thấy chữ hiện mượt mà, nhưng đưa lên production qua Nginx thì màn hình đứng im 10 giây rồi mới xả ùa ra cả đoạn văn một lúc!',
        impact: 'Mất hoàn toàn hiệu ứng streaming thời gian thực; người dùng tưởng AI bị treo.',
        mitigation: 'Thêm header **`X-Accel-Buffering: no`** và `Cache-Control: no-cache, no-transform` từ Backend (hoặc tắt `proxy_buffering off;` trong Nginx cho route `/stream`), đồng thời không nén Gzip trên các chunk quá nhỏ.',
      },
      {
        title: 'Giới hạn 6 kết nối mỗi Domain trên HTTP/1.1',
        scenario: 'Ứng dụng vẫn chạy HTTP/1.1 và mở 1 kết nối SSE trên mỗi tab trình duyệt. Người dùng mở 6 tab sản phẩm cùng lúc.',
        impact: 'Mọi request API/tải trang trên tab thứ 7 bị **đóng băng vĩnh viễn** vì hết sạch 6 slot TCP cho phép trên mỗi domain của trình duyệt!',
        mitigation: 'Luôn bật **HTTP/2** (cho phép ghép kênh mặc định 100 stream song song trên duy nhất 1 kết nối TCP), hoặc dùng `SharedWorker` chia sẻ 1 luồng SSE cho mọi tab.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Làm tính năng Streaming câu trả lời AI (LLM) và Thông báo chuông',
        junior: 'Dựng hẳn cụm WebSocket Server với Socket.IO, viết hàng trăm dòng code quản lý room, heartbeat, reconnect chỉ để đẩy chữ 1 chiều.',
        senior: 'Dùng **SSE trên HTTP/2** (hoặc `fetch` + `ReadableStream` nếu cần gửi `POST` + `Bearer` token), giữ nguyên hệ thống xác thực/load balancer HTTP sẵn có và tiết kiệm 80% độ phức tạp.',
      },
      {
        topic: 'Bảo vệ Server trước kết nối SSE treo xác (Zombie Connection)',
        junior: 'Không gửi heartbeat và không lắng nghe sự kiện `req.on("close")` nên khi khách rớt mạng, mảng subscriber trên Server vẫn phình to mãi gây tràn RAM (Memory Leak).',
        senior: 'Gửi comment `: heartbeat\\n\\n` mỗi 15–25 giây để phát hiện sớm socket chết và bắt buộc dọn sạch listener trong sự kiện `close` của HTTP request.',
      },
    ],
    myths: [
      {
        myth: 'SSE chỉ chạy được với phương thức `GET` và không thể dùng cho ChatGPT vì prompt quá dài.',
        truth:
          'Chỉ riêng đối tượng `window.EventSource` bị giới hạn `GET`. Định dạng truyền tải `text/event-stream` hoàn toàn dùng được với `POST` thông qua `fetch()` + `ReadableStream` (hoặc thư viện `@microsoft/fetch-event-source`) — chính là cách OpenAI API, Claude và Gemini đang hoạt động!',
      },
    ],
    references: [
      { label: 'MDN — Using Server-Sent Events', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events' },
      { label: 'HTML Living Standard — Server-Sent Events Specification', url: 'https://html.spec.whatwg.org/multipage/server-sent-events.html' },
    ],
  },
  realWorld: [
    {
      app: 'ChatGPT / Claude / Gemini',
      tag: 'AI Token Streaming',
      title: 'Tại sao chữ trên ChatGPT chạy ra từng từ một mượt mà qua SSE thay vì WebSocket?',
      story:
        'Khi bạn gửi một câu hỏi (1 request `POST` duy nhất), mô hình AI mất 10–30 giây để sinh xong toàn bộ câu trả lời. Thay vì bắt bạn nhìn vòng xoay tải suốt 20 giây, OpenAI trả về luồng `Content-Type: text/event-stream` bắn từng token (`data: {"choices":[{"delta":{"content":"Xin"}}]}`) ngay khi GPU tính xong. SSE đi qua mọi CDN/Proxy doanh nghiệp dễ dàng và đóng gọn gàng ngay khi gặp tín hiệu `data: [DONE]`.',
      takeaway: 'Cảm nhận tốc độ (Perceived Latency — Time To First Token) giảm từ 20 giây xuống dưới 0,5 giây nhờ SSE!',
    },
    {
      app: 'Bảng giá chứng khoán SSI / TCBS',
      tag: 'Market Data Feed',
      title: 'Đẩy biến động giá và khớp lệnh 1 chiều cho hàng trăm nghìn nhà đầu tư',
      story:
        'Trên màn hình xem bảng giá (chỉ đọc, không đặt lệnh trên cùng kênh), luồng dữ liệu hoàn toàn là 1 chiều từ sàn xuống hàng trăm nghìn trình duyệt. SSE trên HTTP/2 giúp tận dụng hạ tầng Load Balancer và cơ chế `Last-Event-ID` để khi mạng 4G chập chờn không bị mất nhịp nến giá.',
      takeaway: 'Khi luồng dữ liệu chủ yếu từ Server → Client, SSE luôn là ứng cử viên số 1 cần cân nhắc trước WebSocket.',
    },
  ],
  lab: {
    folderPath: 'labs/m5-02-sse-streaming',
    summary: 'Kiểm chứng sức mạnh của SSE trực tiếp trên **Realtime Simulator** và thử quan sát luồng `text/event-stream` sống của Wikipedia bằng `curl -N`.',
    tools: ['Realtime Simulator', 'Terminal', 'curl'],
    steps: [
      {
        title: 'So sánh SSE trên Realtime Simulator',
        instruction: 'Chọn chế độ **SSE** ở Tab ④, bấm phát liên tục 5 sự kiện và để ý rằng chỉ có DUY NHẤT 1 kết nối HTTP được mở ban đầu, các sự kiện sau chảy thẳng 1 chiều không cần request mới.',
      },
      {
        title: 'Xem luồng SSE thật từ Wikipedia Recent Changes',
        instruction: 'Chạy lệnh `curl -N` (tắt buffer của curl) để hứng trực tiếp dòng sự kiện người dùng toàn cầu đang sửa bài viết Wikipedia theo thời gian thực (bấm Ctrl+C để dừng).',
        command: 'curl.exe -N -H "Accept: text/event-stream" https://stream.wikimedia.org/v2/stream/recentchange',
        expectedOutput: 'event: message\\nid: [...]\\ndata: {"wiki":"viwiki","title":"...", ...}',
        tip: 'Chú ý mỗi sự kiện đều có `id:` riêng và kết thúc bằng một dòng trắng!',
      },
    ],
    reflectionQuestions: [
      'Tại sao header `X-Accel-Buffering: no` lại quan trọng khi đặt Nginx trước một SSE Server?',
      'Nếu bạn cần xác thực SSE bằng JWT trong Header `Authorization: Bearer ...`, vì sao `new EventSource()` mặc định không làm được và cách giải quyết là gì?',
    ],
  },
  quiz: [
    {
      id: 'm5-02-q1',
      kind: 'single',
      prompt: 'Header phản hồi nào bắt buộc phải có để trình duyệt hiểu đây là luồng Server-Sent Events (SSE)?',
      options: [
        'Content-Type: application/websocket',
        'Content-Type: text/event-stream',
        'Upgrade: sse',
        'Content-Type: multipart/stream',
      ],
      correctIndex: 1,
      explanation: 'SSE hoạt động trên HTTP thuần và được nhận diện bằng header `Content-Type: text/event-stream`.',
    },
    {
      id: 'm5-02-q2',
      kind: 'single',
      prompt: 'Khi kết nối `EventSource` bị rớt mạng và tự động kết nối lại, trình duyệt gửi header nào lên Server để nhận bù các sự kiện bị lỡ?',
      options: [
        'If-Modified-Since',
        'X-Reconnect-Count',
        'Last-Event-ID',
        'Resume-Token',
      ],
      correctIndex: 2,
      explanation: 'Nếu các gói SSE trước đó có kèm trường `id: <mã>`, trình duyệt tự động lưu ID cuối cùng và gửi lên qua header `Last-Event-ID`.',
    },
    {
      id: 'm5-02-q3',
      kind: 'incident',
      context: 'Ứng dụng AI streaming chữ bằng SSE chạy cực mượt trên localhost. Sau khi deploy lên server thật phía sau Nginx Reverse Proxy, người dùng thấy màn hình trắng trơn suốt 15 giây rồi toàn bộ câu trả lời hiện ra cùng một lúc.',
      prompt: 'Nguyên nhân khả dĩ nhất gây ra sự cố này là gì?',
      options: [
        'Trình duyệt không hỗ trợ SSE qua HTTPS',
        'Nginx đang bật cơ chế Response Buffering, gom đủ khối dữ liệu (hoặc chờ đóng stream) mới đẩy xuống Client → cần tắt bằng `X-Accel-Buffering: no` / `proxy_buffering off`',
        'Server quên gửi trường `retry:` trong gói tin SSE',
        'DNS phân giải quá chậm',
      ],
      correctIndex: 1,
      explanation: 'Nginx mặc định đệm phản hồi HTTP để tối ưu băng thông, vô tình phá hỏng tính real-time của SSE nếu không tắt `proxy_buffering`.',
    },
    {
      id: 'm5-02-q4',
      kind: 'single',
      prompt: 'Vì sao SSE chạy trên HTTP/2 lại khắc phục được lỗi nghẽn khi người dùng mở nhiều tab trình duyệt so với HTTP/1.1?',
      options: [
        'Vì HTTP/2 nén chữ tốt hơn nên không cần mở kết nối',
        'Vì HTTP/1.1 giới hạn tối đa 6 kết nối TCP/domain, trong khi HTTP/2 cho phép ghép hàng trăm luồng (streams) song song trên duy nhất 1 kết nối TCP',
        'Vì HTTP/2 tự chuyển SSE sang UDP',
        'Vì HTTP/2 tự đóng các tab ẩn',
      ],
      correctIndex: 1,
      explanation: 'Multiplexing của HTTP/2 cho phép mở hàng trăm stream SSE/API cùng lúc trên 1 kết nối TCP duy nhất (mặc định thường 100 stream đồng thời).',
    },
    {
      id: 'm5-02-q5',
      kind: 'single',
      prompt: 'Bài toán nào sau đây KHÔNG phù hợp dùng SSE thuần túy?',
      options: [
        'Streaming từng từ câu trả lời của chatbot AI',
        'Đẩy thông báo chuông (notification) và tiến độ xử lý video từ Server xuống trình duyệt',
        'Game bắn súng nhiều người chơi cần gửi tọa độ nhị phân 60 lần/giây theo cả 2 chiều',
        'Cập nhật bảng tỷ số bóng đá trực tiếp',
      ],
      correctIndex: 2,
      explanation: 'SSE chỉ hỗ trợ 1 chiều (Server → Client) và dữ liệu dạng văn bản UTF-8, không phù hợp cho game 2 chiều tần suất cao/nhị phân (cần WebSocket hoặc WebRTC DataChannel).',
    },
  ],
  interview: [
    {
      question: 'Tại sao OpenAI (ChatGPT) và nhiều nền tảng LLM chọn SSE thay vì WebSocket để truyền câu trả lời từ AI?',
      answer:
        'Bởi vì tương tác chat AI bản chất là **1 câu hỏi từ Client (`POST`) → 1 luồng token chảy 1 chiều từ Server xuống**. SSE đi qua HTTP chuẩn nên tương thích hoàn toàn với Cloudflare/CDN, tường lửa doanh nghiệp, hạ tầng xác thực và Load Balancer sẵn có; dễ log, dễ stream qua `ReadableStream`, và không phải gánh chi phí duy trì kết nối WebSocket có trạng thái (stateful) tốn kém.',
    },
  ],
  deliverable: {
    title: 'Thiết kế Endpoint SSE thông báo trạng thái đơn hàng có chống mất tin & chống tràn RAM',
    brief: `Bạn cần xây dựng endpoint \`GET /api/orders/stream\` dùng SSE cho 20.000 người dùng cùng xem trạng thái đơn hàng. Hãy mô tả:
1) Bộ HTTP Response Headers bắt buộc (bao gồm chống buffer proxy)
2) Định dạng payload SSE hỗ trợ bù tin khi rớt mạng
3) Cơ chế Heartbeat và dọn dẹp tài nguyên khi Client ngắt kết nối.`,
    rubric: [
      '35% Đầy đủ header `Content-Type: text/event-stream`, `Cache-Control: no-cache, no-transform`, `X-Accel-Buffering: no` và bật HTTP/2',
      '35% Có trường `id:` tăng dần, đọc `Last-Event-ID` để phát bù sự kiện từ Redis Stream/Sorted Set',
      '30% Có gửi comment heartbeat định kỳ (`: ping\\n\\n` mỗi 20s) và giải phóng bộ nhớ/unsubscribe khi nhận sự kiện socket `close`',
    ],
    sampleSolution: `- **1) Headers:** \`Content-Type: text/event-stream; charset=utf-8\`, \`Cache-Control: no-cache, no-transform\`, \`Connection: keep-alive\`, \`X-Accel-Buffering: no\` (chạy trên HTTP/2).\n- **2) Định dạng & bù tin:** Mỗi sự kiện có \`id: <redis-stream-id>\`, \`event: order_status\`, \`data: {"orderId":99,"status":"SHIPPING"}\\n\\n\`. Khi Client reconnect gửi \`Last-Event-ID\`, Server gọi \`XRANGE\` trên Redis Streams (lưu giữ 10 phút gần nhất) để phát bù ngay trước khi subscribe tin mới.\n- **3) Heartbeat & Cleanup:** Dùng \`setInterval\` mỗi 20 giây ghi \`: ping\\n\\n\` giữ kết nối qua NAT/Proxy; đăng ký \`req.on("close", () => { clearInterval(timer); unsubscribe(userId); })\` để tuyệt đối không rò rỉ bộ nhớ.`,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Nếu một lập trình viên gắn JWT vào query string kiểu `new EventSource("/stream?token=eyJhbG...")` vì `EventSource` không cho thêm Header `Authorization`, rủi ro bảo mật là gì và sửa thế nào?',
      expectedPoints: 'Token trên URL sẽ bị **lưu trần trụi vào Access Log của Nginx, lịch sử trình duyệt, proxy doanh nghiệp và header `Referer`**! Cách an toàn: (1) dùng Cookie `HttpOnly; Secure; SameSite=Lax` (trình duyệt tự gửi kèm `EventSource`), hoặc (2) đổi lấy một mã ticket dùng 1 lần sống 10 giây qua `POST`, hoặc (3) dùng `fetch()` + `ReadableStream` để gửi `Authorization: Bearer` trong Header.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Nếu cụm SSE có 5 server và Load Balancer ngắt xoay vòng 1 server để deploy bản mới (Rolling Deployment), làm sao để không làm mất sự kiện của 5.000 khách đang kết nối vào server đó?',
      expectedPoints: 'Nhờ tính chất stateless tương đối của SSE: Server cũ đóng kết nối nhẹ nhàng (graceful shutdown), 5.000 trình duyệt tự động reconnect sang 4 server còn lại (có `retry` jitter) kèm header `Last-Event-ID`. Các server mới đọc từ nguồn sự kiện chung (Redis Streams/Kafka) và phát bù trọn vẹn không rơi sự kiện nào!',
    },
  ],
};
