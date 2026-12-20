import type { Lesson } from '../../types';

export const m5_04_webrtc: Lesson = {
  slug: 'm5-04-webrtc',
  module: 5,
  order: 4,
  code: '5.4',
  title: 'WebRTC — kết nối Peer-to-Peer trực tiếp',
  subtitle: 'Hiểu cách Google Meet & Zalo Call truyền video/âm thanh thẳng giữa 2 thiết bị bằng ICE, vượt NAT nhờ STUN, dự phòng qua TURN và vai trò của Signaling Server.',
  minutes: 18,
  level: 'advanced',
  outcomes: [
    'Giải thích vì sao gọi video cần truyền trực tiếp Peer-to-Peer trên UDP thay vì đi vòng qua WebSocket/TCP',
    'Phân biệt chính xác vai trò của 3 hạ tầng phụ trợ: Signaling Server, STUN Server và TURN Server',
    'Hiểu cơ chế trao đổi SDP (Offer/Answer) và thu thập ICE Candidates để đục lỗ tường lửa NAT (NAT Traversal)',
    'Phân biệt kiến trúc Mesh P2P vs SFU (Selective Forwarding Unit) khi mở rộng cuộc gọi nhóm 10–100 người',
  ],
  nodes: [
    { id: 'peerA', kind: 'phone', label: 'Máy Anh An', sublabel: 'LAN: 192.168.1.5', x: 130, y: 315 },
    { id: 'natA', kind: 'router', label: 'NAT Router A', sublabel: 'Public: 113.160.1.8', x: 310, y: 315 },
    { id: 'signal', kind: 'server', label: 'Signaling Server', sublabel: 'WebSocket (SDP/ICE)', x: 500, y: 95 },
    { id: 'stun', kind: 'dns', label: 'STUN / TURN', sublabel: 'Hỏi IP & Chuyển tiếp', x: 500, y: 220 },
    { id: 'natB', kind: 'router', label: 'NAT Router B', sublabel: 'Public: 14.226.4.9', x: 690, y: 315 },
    { id: 'peerB', kind: 'browser', label: 'Máy Chị Bình', sublabel: 'LAN: 10.0.0.12', x: 870, y: 315 },
  ],
  edges: [
    { from: 'peerA', to: 'natA', label: 'LAN' },
    { from: 'natB', to: 'peerB', label: 'LAN' },
    { from: 'natA', to: 'signal', label: 'SDP / ICE', dashed: true },
    { from: 'natB', to: 'signal', label: 'SDP / ICE', dashed: true },
    { from: 'natA', to: 'stun', label: 'STUN/TURN', dashed: true },
    { from: 'natB', to: 'stun', label: 'STUN/TURN', dashed: true },
    { from: 'natA', to: 'natB', label: 'P2P Video (UDP/SRTP)' },
  ],
  steps: [
    {
      title: 'Vấn đề: Hai máy nằm sau 2 lớp NAT Router — không biết IP thật của nhau!',
      shortTitle: 'Rào cản NAT',
      phase: 'problem',
      body: 'Điện thoại An chỉ biết địa chỉ nội bộ `192.168.1.5`, còn laptop Bình chỉ biết `10.0.0.12`. Cả hai đều bị che sau Router NAT nhà mạng nên **không thể gọi thẳng cho nhau**; còn đẩy video 4K đi vòng qua WebSocket/TCP vừa tốn hàng chục nghìn USD băng thông vừa bị giật vì TCP truyền lại gói trễ.',
      visibleNodes: ['peerA', 'natA', 'natB', 'peerB'],
      highlight: ['natA', 'natB'],
      packets: [
        { from: 'peerA', to: 'natA', type: 'lost', label: 'Biết gọi tới IP nào của Bình?' },
        { from: 'peerB', to: 'natB', type: 'lost', label: 'Bị chặn bởi NAT/Firewall!' },
      ],
      metrics: { 'Vấn đề 1': 'Không biết IP Public', 'Vấn đề 2': 'TCP gây giật Video' },
    },
    {
      title: 'Bước 1: Hỏi STUN Server "Địa chỉ IP Public & Cổng ngoài của tôi là gì?"',
      shortTitle: 'Hỏi STUN',
      phase: 'setup',
      body: 'Cả hai máy gửi 1 gói nhỏ lên **STUN Server** (siêu nhẹ, gần như miễn phí). STUN nhìn thấy gói tin đi ra từ Router NAT nào rồi soi gương trả lời lại: *"IP Public của An là `113.160.1.8:54210`, của Bình là `14.226.4.9:61882`"* — đây chính là các **ICE Candidate**.',
      visibleNodes: ['peerA', 'natA', 'stun', 'natB', 'peerB'],
      highlight: ['stun'],
      packets: [
        { from: 'peerA', to: 'stun', type: 'request', label: 'STUN: IP ngoài tôi là gì?' },
        { from: 'stun', to: 'peerA', type: 'response', label: '113.160.1.8:54210' },
        { from: 'peerB', to: 'stun', type: 'request', label: 'STUN: IP ngoài tôi là gì?' },
        { from: 'stun', to: 'peerB', type: 'response', label: '14.226.4.9:61882' },
      ],
      metrics: { 'Chi phí STUN': 'Cực thấp (chỉ vài gói nhỏ)', 'Kết quả': 'Danh sách ICE Candidates' },
    },
    {
      title: 'Bước 2: Trao đổi "Danh thiếp kỹ thuật" (SDP + ICE) qua Signaling Server',
      shortTitle: 'Signaling SDP',
      phase: 'setup',
      body: 'An và Bình chưa kết nối trực tiếp được nên phải mượn một **Signaling Server** (thường là WebSocket/HTTP bình thường) làm "bà mối": An gửi **SDP Offer** (codec video VP8/H.264, khóa mã hóa DTLS + ICE candidates), Bình phản hồi **SDP Answer**.',
      callouts: [
        {
          kind: 'key',
          title: 'WebRTC không quy định giao thức Signaling',
          text: 'Bạn có thể truyền chuỗi văn bản SDP/ICE qua WebSocket, HTTP, Firebase hay thậm chí... copy-paste qua Zalo vẫn bắt tay được!',
        },
      ],
      visibleNodes: ['peerA', 'natA', 'signal', 'natB', 'peerB'],
      highlight: ['signal'],
      packets: [
        { from: 'peerA', to: 'signal', type: 'request', label: 'SDP Offer + ICE của An' },
        { from: 'signal', to: 'peerB', type: 'event', label: 'Chuyển Offer cho Bình' },
        { from: 'peerB', to: 'signal', type: 'response', label: 'SDP Answer + ICE của Bình' },
        { from: 'signal', to: 'peerA', type: 'event', label: 'Chuyển Answer cho An' },
      ],
      metrics: { 'Signaling': 'Chỉ truyền chữ nhỏ', 'Video qua Signaling?': 'KHÔNG!' },
    },
    {
      title: 'Bước 3: Đục lỗ NAT (UDP Hole Punching) & kết nối P2P trực tiếp!',
      shortTitle: 'Kết nối P2P',
      phase: 'solution',
      body: 'Cơ chế **ICE** thử đồng thời các cặp địa chỉ từ ưu tiên cao nhất (cùng Wi-Fi LAN → IP Public từ STUN). Hai NAT Router cùng bắn gói UDP ra cho nhau → tự mở lỗ tường lửa → dòng Video/Âm thanh mã hóa **SRTP** chảy THẲNG từ máy An sang máy Bình!',
      visibleNodes: ['peerA', 'natA', 'natB', 'peerB'],
      highlight: ['peerA', 'peerB'],
      packets: [
        { from: 'peerA', to: 'natA', type: 'event', label: 'Video + Audio (UDP/SRTP)' },
        { from: 'natA', to: 'natB', type: 'event', label: 'Đường thẳng P2P (~15 ms!)' },
        { from: 'natB', to: 'peerB', type: 'event', label: 'Phát trực tiếp không qua Server' },
      ],
      metrics: { 'Băng thông Server': '0 MB (miễn phí!)', 'Độ trễ': 'Cực thấp (UDP)', 'Tỷ lệ thành công': '≈ 80–85%' },
    },
    {
      title: 'Bước 4: Phương án dự phòng — Khi Symmetric NAT / Firewall chặn → dùng TURN!',
      shortTitle: 'Dự phòng TURN',
      phase: 'solution',
      body: 'Ở khoảng 15–20% mạng khắt khe (Wi-Fi ngân hàng, mạng 4G Symmetric NAT đổi cổng theo từng đích), đục lỗ P2P thất bại. Khi đó ICE tự động chuyển sang **TURN Server** đứng giữa làm trạm chuyển tiếp (Relay) để cuộc gọi vẫn thông suốt 100%!',
      visibleNodes: ['peerA', 'natA', 'stun', 'natB', 'peerB'],
      highlight: ['stun'],
      packets: [
        { from: 'natA', to: 'natB', type: 'lost', label: 'Symmetric NAT chặn P2P!' },
        { from: 'natA', to: 'stun', type: 'event', label: 'Chuyển tiếp qua TURN Relay' },
        { from: 'stun', to: 'natB', type: 'event', label: 'Chuyển tiếp tới Bình' },
      ],
      metrics: { 'Tỷ lệ thông cuộc gọi': '≈ 99.9%', 'Chi phí TURN': 'Tốn băng thông Server nhất' },
    },
    {
      title: 'Tóm tắt: Bộ tứ Signaling + STUN + TURN + ICE làm nên kỳ tích WebRTC',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'WebRTC mang lại độ trễ dưới 100 ms, mã hóa bắt buộc đầu-cuối (DTLS-SRTP) và hỗ trợ cả **MediaStream** (Audio/Video) lẫn **RTCDataChannel** (truyền file/game P2P). Khi gọi nhóm đông (> 4 người), thay vì nối chằng chịt Mesh, Google Meet dùng thêm máy chủ trung chuyển **SFU**.',
      visibleNodes: ['peerA', 'natA', 'signal', 'stun', 'natB', 'peerB'],
      packets: [
        { from: 'peerA', to: 'peerB', type: 'event', label: 'Ưu tiên P2P trực tiếp (UDP)' },
        { from: 'natA', to: 'stun', type: 'syn', label: 'Dự phòng TURN khi NAT chặn' },
      ],
      metrics: { 'Mã hóa': 'Bắt buộc 100% (DTLS/SRTP)', 'Ứng dụng': 'Meet, Zalo, Discord' },
    },
  ],
  theory: {
    intro:
      'WebRTC (Web Real-Time Communication) là tập hợp chuẩn mở tích hợp sẵn trong mọi trình duyệt hiện đại, cho phép truyền âm thanh, hình ảnh và dữ liệu thời gian thực trực tiếp giữa các thiết bị (Peer-to-Peer) trên nền UDP với độ trễ cực thấp.',
    beginnerAnalogy: {
      headline: 'WebRTC giống 2 người bạn cùng sống trong 2 chung cư có bảo vệ (NAT) muốn nói chuyện trực tiếp với nhau!',
      story:
        '- **NAT Router:** Anh An sống ở phòng `501` chung cư A, chị Bình ở phòng `802` chung cư B. Nếu chỉ đọc *"Phòng 501"*, bưu tá ngoài đường không biết chung cư nào mà tìm.\n- **STUN Server:** Là chiếc gương soi ngoài cổng — bạn nhắn ra hỏi *"Tôi vừa đi ra từ cổng tòa nhà địa chỉ bao nhiêu?"*, gương báo lại *"Cổng 113.160.1.8, cửa số 54210"*.\n- **Signaling Server:** Là anh bạn chung (bà mối) đứng nhắn tin trao đổi tờ địa chỉ cổng & loại ngôn ngữ hai người nói được (**SDP**) cho nhau.\n- **P2P trực tiếp:** Có địa chỉ cổng của nhau rồi, An và Bình tự gọi thẳng cho nhau không làm phiền anh bạn chung nữa!\n- **TURN Server:** Nếu bảo vệ công ty của Bình quá khó tính cấm mọi cuộc gọi lạ từ ngoài vào (Symmetric NAT / Firewall doanh nghiệp), hai người đành gọi vòng qua một **tổng đài trung chuyển (TURN)** tốn cước phí nhưng đảm bảo 100% nói chuyện được.',
      mapping: [
        { realLife: 'Anh bạn chung chuyển số điện thoại ban đầu', techConcept: 'Signaling Server (SDP Offer/Answer)', meaning: 'Chỉ dùng để bắt tay thỏa thuận codec và địa chỉ mạng lúc khởi tạo cuộc gọi.' },
        { realLife: 'Chiếc gương ngoài đường soi địa chỉ cổng tòa nhà', techConcept: 'STUN Server', meaning: 'Giúp thiết bị phát hiện IP Public và Port mà NAT Router vừa cấp cho mình.' },
        { realLife: 'Danh sách mọi đường đi khả thi (cùng nhà, qua cổng...)', techConcept: 'ICE Framework & Candidates', meaning: 'Tự động thử nghiệm và chọn tuyến đường nhanh nhất, rẻ nhất giữa 2 peer.' },
        { realLife: 'Tổng đài trung chuyển khi bảo vệ chặn gọi thẳng', techConcept: 'TURN Server (Relay)', meaning: 'Đứng giữa chuyển tiếp media khi Symmetric NAT / Firewall chặn P2P (chiếm ~15–20% cuộc gọi).' },
      ],
    },
    sections: [
      {
        heading: 'Tại sao Video Call chọn UDP (WebRTC) thay vì TCP (WebSocket)?',
        paragraphs: [
          'Trong hội thoại video/âm thanh trực tiếp, **độ trễ quan trọng hơn sự hoàn hảo tuyệt đối của từng gói tin**:',
        ],
        table: {
          headers: ['Đặc điểm', 'WebSocket (chạy trên TCP)', 'WebRTC (chạy trên UDP / SRTP)'],
          rows: [
            ['Khi rớt 1 gói tin ở giây thứ 5', 'TCP **dừng toàn bộ luồng** chờ truyền lại gói cũ (Head-of-Line Blocking) → đứng hình rồi tua nhanh', 'Bỏ qua khung hình vỡ 20 ms đó, **phát ngay khung hình hiện tại** → hội thoại mượt mà'],
            ['Đường đi dữ liệu', 'Luôn phải đi vòng qua Server trung tâm (tốn 2× băng thông)', 'Đi thẳng **Peer-to-Peer** giữa 2 thiết bị (chỉ qua TURN/SFU khi cần)'],
            ['Mã hóa', 'Tùy chọn (`ws://` vs `wss://`)', '**Bắt buộc 100%** ở mức giao thức (DTLS + SRTP)'],
            ['Điều chỉnh chất lượng mạng', 'Không tích hợp sẵn cho media', 'Tích hợp sẵn thuật toán kiểm soát nghẽn (GCC) tự hạ độ phân giải 1080p → 480p khi 4G yếu'],
          ],
        },
      },
      {
        heading: 'Mở rộng cuộc gọi nhóm: Mesh P2P vs SFU vs MCU',
        paragraphs: [
          'P2P thuần (Mesh) hoàn hảo cho cuộc gọi 1-1, nhưng nếu có 10 người cùng họp, mỗi máy phải **mã hóa và upload 9 luồng video riêng biệt** lên mạng — làm cháy CPU và nghẽn băng thông upload ngay lập tức! Vì thế Google Meet, Zoom và Discord dùng kiến trúc **SFU**:',
        ],
        code: {
          language: 'text',
          caption: 'So sánh 3 mô hình phòng họp WebRTC cho N người tham gia',
          content: `1) Mesh (P2P thuần — Zalo gọi 2-4 người):
   Mỗi máy upload (N - 1) luồng → 10 người = 90 luồng kết nối! Không scale quá 4–6 người.

2) SFU — Selective Forwarding Unit (Google Meet, Discord, LiveKit):
   Mỗi máy chỉ upload 1 luồng (có thể kèm 3 độ phân giải Simulcast: 720p/360p/180p) lên SFU.
   SFU KHÔNG giải mã video (nhẹ CPU), chỉ chuyển tiếp gói RTP đúng độ phân giải xuống từng người.

3) MCU — Multipoint Control Unit (Hội nghị truyền hình cổ điển):
   Server giải mã toàn bộ N video, ghép thành 1 khung hình duy nhất rồi mã hóa lại → cực tốn CPU/GPU.`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Quên dựng TURN Server — "Chạy ngon ở văn phòng, ra 4G/nhà khách hàng bị màn hình đen"',
        scenario: 'Lập trình viên chỉ cấu hình `stun:stun.l.google.com:19302` miễn phí và test thành công trên Wi-Fi công ty. Khi ra mắt thật, 20% khách dùng 4G hoặc mạng công sở báo gọi không thấy hình, chỉ xoay vòng mãi.',
        impact: 'Tỷ lệ lỗi cuộc gọi lên tới 15–25% — không thể chấp nhận cho sản phẩm sản xuất.',
        mitigation: 'Bắt buộc triển khai cụm **TURN Server** (như `coturn` hoặc dịch vụ Cloud TURN) hỗ trợ cả UDP 3478 lẫn **TURN over TLS cổng 443** để vượt qua cả tường lửa doanh nghiệp chỉ mở duy nhất cổng HTTPS 443!',
      },
      {
        title: 'Lộ mật khẩu tĩnh TURN Server trên Frontend gây hóa đơn băng thông khổng lồ',
        scenario: 'Ghi cứng `username` và `credential` vĩnh viễn của TURN Server ngay trong code JavaScript trình duyệt.',
        impact: 'Kẻ xấu đọc DevTools lấy tài khoản TURN miễn phí của bạn đi làm proxy chuyển tiếp hàng trăm TB video lậu → hóa đơn Cloud cuối tháng lên tới hàng chục nghìn USD.',
        mitigation: 'Dùng cơ chế **Time-Limited Credentials (HMAC-SHA1)** trong `coturn`: Backend chỉ cấp cặp username/password tạm thời có hạn dùng ngắn (ví dụ 1–6 giờ) sau khi người dùng đã đăng nhập.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Thiết kế hệ thống gọi video tư vấn bác sĩ 1-1',
        junior: 'Nghĩ WebRTC "hoàn toàn không cần Server" nên không dự trù chi phí hạ tầng, cũng không xây cơ chế Trickle ICE.',
        senior: 'Dự trù đầy đủ 3 thành phần: **Signaling Server** (nhẹ), **STUN** (gần như miễn phí), và ngân sách băng thông **TURN Server** (dự phòng cho ~20% lưu lượng, hỗ trợ TLS port 443), kết hợp **Trickle ICE** để giảm thời gian đổ chuông từ 5 giây xuống dưới 1 giây.',
      },
      {
        topic: 'Xây phòng học trực tuyến 30 học viên',
        junior: 'Dùng WebRTC Mesh nối thẳng 30 trình duyệt với nhau → học viên vào tới người thứ 6 thì máy treo cứng quạt kêu ầm ĩ.',
        senior: 'Triển khai **SFU** (LiveKit, Mediasoup, Pion/Ion) kèm **Simulcast** (gửi nhiều độ phân giải song song) để SFU chỉ chuyển luồng 180p cho ô nhỏ và 720p cho người đang thuyết trình.',
      },
    ],
    myths: [
      {
        myth: 'WebRTC là Peer-to-Peer nên hoàn toàn KHÔNG cần bất kỳ máy chủ nào phía Backend.',
        truth:
          'Sai hoàn toàn! Hai trình duyệt không thể tự tìm thấy nhau trên Internet nếu thiếu **Signaling Server** để trao đổi SDP/ICE, thiếu **STUN** để biết IP Public, và thiếu **TURN** để cứu ~20% cuộc gọi bị Symmetric NAT chặn.',
      },
    ],
    references: [
      { label: 'MDN — WebRTC API & Protocols Overview', url: 'https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Protocols' },
      { label: 'RFC 8445 — Interactive Connectivity Establishment (ICE)', url: 'https://datatracker.ietf.org/doc/html/rfc8445' },
    ],
  },
  realWorld: [
    {
      app: 'Zalo Call / Google Meet',
      tag: 'Voice & Video Real-time',
      title: 'Cách Zalo giữ cuộc gọi rõ tiếng khi bạn đang chạy xe ngoài đường 4G chập chờn',
      story:
        'Zalo Call (1-1) ưu tiên thiết lập kênh WebRTC/UDP trực tiếp để giảm độ trễ xuống dưới 50 ms trong nội địa Việt Nam. Khi một đầu mạng chuyển từ Wi-Fi sang 4G (đổi IP đột ngột), cơ chế **ICE Restart** tự động tìm lại đường đi mới và codec âm thanh **Opus** tự giảm bitrate xuống 16 kbps kèm khử nhiễu để câu nói không bị đứt quãng.',
      takeaway: 'Sự kết hợp giữa **UDP + ICE Restart + Codec thích ứng (Opus/VP8/AV1)** giúp WebRTC sống sót kỳ diệu trên mạng di động.',
    },
  ],
  lab: {
    summary: 'Kiểm tra trực tiếp cơ chế thu thập ICE Candidates (Host, STUN `srflx`, TURN `relay`) và xem bảng thống kê thời gian thực ngay bên trong trình duyệt Chrome.',
    tools: ['Google Chrome', 'chrome://webrtc-internals', 'WebRTC Trickle ICE Sample'],
    steps: [
      {
        title: 'Quan sát các loại ICE Candidate thật từ máy của bạn',
        instruction: 'Mở trang demo chuẩn của cộng đồng WebRTC tại `https://webrtc.github.io/samples/src/content/peerconnection/trickle-ice/` (mặc định có sẵn Google STUN server) rồi bấm nút **Gather candidates**.',
        expectedOutput: 'Xuất hiện các dòng `host` (IP mạng LAN nội bộ) và `srflx` (IP Public do STUN server soi thấy qua Router nhà bạn!).',
      },
      {
        title: 'Soi thông số truyền nhận thời gian thực của một cuộc gọi Google Meet / Zalo Web',
        instruction: 'Mở một cuộc gọi Google Meet thử nghiệm trên Chrome, sau đó mở tab mới gõ địa chỉ sau vào thanh URL để xem toàn bộ biểu đồ gói tin, độ trễ (RTT), packet loss và cặp ICE Candidate đang thắng cuộc.',
        command: 'chrome://webrtc-internals',
        expectedOutput: 'Tab `Stats graphs` hiện rõ `candidateType: host / srflx / relay`, `packetsLost`, `jitter` và băng thông video theo thời gian thực.',
        tip: 'Xem mục `googActiveConnection` hoặc `nominated: true` để biết cuộc gọi của bạn đang đi thẳng P2P hay phải vòng qua TURN (`relay`)!',
      },
    ],
    reflectionQuestions: [
      'Tại sao trong công cụ Trickle ICE, một số trình duyệt lại hiển thị địa chỉ dạng `xxxx.local` (mDNS) thay vì IP LAN `192.168.x.x`?',
      'Sự khác biệt cốt lõi về chi phí hạ tầng giữa việc vận hành STUN Server và TURN Server là gì?',
    ],
  },
  quiz: [
    {
      id: 'm5-04-q1',
      kind: 'single',
      prompt: 'Chức năng chính của STUN Server trong thiết lập kết nối WebRTC là gì?',
      options: [
        'Lưu trữ bản ghi video của toàn bộ cuộc gọi',
        'Giúp thiết bị nằm sau NAT biết được địa chỉ IP Public và Port ngoài của chính nó',
        'Chuyển tiếp toàn bộ băng thông video khi mạng yếu',
        'Thay thế hoàn toàn Signaling Server',
      ],
      correctIndex: 1,
      explanation: 'STUN đóng vai trò như "chiếc gương mạng" phản hồi lại IP Public & Port mà Router NAT đã gán cho gói tin của thiết bị.',
    },
    {
      id: 'm5-04-q2',
      kind: 'incident',
      context: 'Ứng dụng gọi video 1-1 của startup chạy hoàn hảo khi 2 nhân viên test trên Wi-Fi nhà riêng. Tuy nhiên khi demo cho khách hàng ngồi trong trụ sở ngân hàng có Symmetric NAT và tường lửa chặt, cuộc gọi luôn đứng ở trạng thái "Đang kết nối..." mãi không hiện hình.',
      prompt: 'Thành phần hạ tầng nào đang bị thiếu hoặc cấu hình chưa đúng?',
      options: [
        'Thiếu chứng chỉ DNSSEC',
        'Thiếu **TURN Server** (đặc biệt nên mở TURN over TLS cổng 443) để chuyển tiếp lưu lượng khi đục lỗ P2P qua STUN thất bại',
        'Thiếu CDN Cloudflare cho video',
        'Do trình duyệt ngân hàng không có WebSocket',
      ],
      correctIndex: 1,
      explanation: 'Symmetric NAT và tường lửa doanh nghiệp chặn UDP Hole Punching trực tiếp; bắt buộc phải có TURN Relay dự phòng (ưu tiên port 443 TLS).',
    },
    {
      id: 'm5-04-q3',
      kind: 'single',
      prompt: 'Signaling Server trong WebRTC chịu trách nhiệm truyền tải dữ liệu nào?',
      options: [
        'Toàn bộ luồng âm thanh và hình ảnh HD trong suốt cuộc gọi',
        'Chỉ các bản tin điều khiển ban đầu như SDP Offer/Answer và ICE Candidates để 2 bên tìm thấy nhau',
        'Chỉ truyền các gói tin khi bị mất mạng',
        'Giải mã video từ VP8 sang MP4',
      ],
      correctIndex: 1,
      explanation: 'Signaling Server chỉ làm "bà mối" chuyển văn bản SDP và ICE Candidate; sau khi kết nối P2P thiết lập xong, media đi thẳng giữa 2 peer.',
    },
    {
      id: 'm5-04-q4',
      kind: 'single',
      prompt: 'Vì sao các nền tảng họp nhóm đông người như Google Meet chọn kiến trúc SFU thay vì Mesh P2P thuần túy?',
      options: [
        'Vì Mesh P2P không có mã hóa',
        'Vì trong Mesh P2P, mỗi máy phải upload `(N - 1)` luồng video riêng biệt làm quá tải băng thông upload và CPU khi phòng vượt quá ~5 người',
        'Vì SFU không cần dùng đến UDP',
        'Vì trình duyệt chỉ cho mở tối đa 1 kết nối WebRTC',
      ],
      correctIndex: 1,
      explanation: 'Với SFU, mỗi người chỉ cần upload duy nhất 1 luồng lên Server trung chuyển nhẹ, giúp mở rộng lên hàng chục đến hàng trăm người tham gia.',
    },
    {
      id: 'm5-04-q5',
      kind: 'single',
      prompt: 'Tại sao gọi video thời gian thực trên WebRTC ưu tiên chạy trên UDP thay vì TCP?',
      options: [
        'Vì TCP không truyền được dữ liệu nhị phân',
        'Vì UDP tránh được hiện tượng Head-of-Line Blocking — thà bỏ qua 1 khung hình bị rớt để phát tiếp khung mới nhất còn hơn dừng hình chờ truyền lại quá khứ',
        'Vì UDP đảm bảo 100% không bao giờ mất gói tin',
        'Vì UDP không bị NAT ảnh hưởng',
      ],
      correctIndex: 1,
      explanation: 'Trong thời gian thực, 1 gói âm thanh đến muộn 500 ms là vô giá trị; UDP giúp giữ độ trễ cực thấp mà không bị nghẽn dây chuyền như TCP.',
    },
  ],
  interview: [
    {
      question: 'Giải thích ngắn gọn vai trò khác nhau giữa STUN, TURN và ICE trong 60 giây.',
      answer:
        '**STUN** là máy chủ siêu nhẹ giúp Peer biết IP Public & Port ngoài sau lớp NAT để thử kết nối P2P trực tiếp (~80% thành công). **TURN** là máy chủ chuyển tiếp (Relay) dự phòng khi tường lửa/Symmetric NAT chặn kết nối trực tiếp (~20% còn lại, tốn băng thông). Còn **ICE** là khung thuật toán điều phối toàn bộ quy trình: thu thập mọi ứng viên đường đi (Host LAN, STUN `srflx`, TURN `relay`), kiểm tra song song và chọn ra đường truyền nhanh nhất, tiết kiệm nhất.',
    },
  ],
  deliverable: {
    title: 'Ước tính băng thông & thiết kế hạ tầng WebRTC cho ứng dụng khám bệnh từ xa (Telemedicine)',
    brief: `Một ứng dụng khám bệnh 1-1 dự kiến có tối đa **1.000 cuộc gọi video 1-1 đồng thời** vào giờ cao điểm (mỗi chiều video 720p tốn trung bình 1,5 Mbps). Hãy tính toán và thiết kế:
1) Kiến trúc Signaling + STUN + TURN an toàn (không lộ mật khẩu TURN)
2) Ước tính băng thông đỉnh cho cụm TURN Server giả sử 20% cuộc gọi phải đi qua TURN
3) Giải pháp xử lý khi bệnh nhân đột ngột chuyển từ Wi-Fi sang 4G giữa buổi khám.`,
    rubric: [
      '35% Phân tách đúng 3 thành phần Signaling (WSS) + STUN + TURN (cấp HMAC credentials ngắn hạn, bật TLS port 443)',
      '35% Tính đúng băng thông TURN: 200 cuộc gọi qua TURN × 2 chiều (1,5 Mbps × 2 = 3 Mbps vào + 3 Mbps ra = 6 Mbps tổng I/O mỗi cuộc) ≈ 1,2 Gbps tổng băng thông',
      '30% Đề xuất cơ chế ICE Restart tự động khi mạng đổi giao diện và fallback chỉ còn Audio khi 4G quá yếu',
    ],
    sampleSolution: `- **1) Hạ tầng & Bảo mật:** Signaling chạy WebSocket (\`wss://\`) đã xác thực JWT. Dùng \`coturn\` đặt tại 2 region gần người dùng (HN/HCM), mở UDP 3478 và **TLS 443**; Backend phát credentials tạm thời sống 2 giờ bằng thuật toán **HMAC-SHA1** (TURN REST API).\n- **2) Ước tính băng thông TURN:** 20% × 1.000 = **200 cuộc gọi qua TURN**. Mỗi cuộc gọi 2 người gồm 2 luồng 1,5 Mbps đi vào TURN (3 Mbps ingress) và 2 luồng đi ra (3 Mbps egress) → tổng lưu lượng ≈ **600 Mbps mỗi chiều (1,2 Gbps tổng)** → cần ít nhất 2 node TURN 1 Gbps có Auto-scaling.\n- **3) Chuyển mạng mượt mà:** Lắng nghe \`iceConnectionState === "disconnected"\` để tự động kích hoạt **ICE Restart** (tạo Offer mới với \`{ iceRestart: true }\`) qua Signaling Server; nếu băng thông rớt dưới 200 kbps thì tự tắt luồng Video giữ nguyên luồng Audio Opus để buổi tư vấn không gián đoạn.`,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Bác sĩ và bệnh nhân lo ngại công ty hoặc hacker nghe lén hình ảnh buổi khám đi qua TURN Server. TURN Server có xem trộm được nội dung video không?',
      expectedPoints: 'KHÔNG! WebRTC bắt buộc mã hóa đầu-cuối (End-to-End) bằng **DTLS-SRTP** với khóa phiên trao đổi trực tiếp giữa 2 Peer (xác thực qua `a=fingerprint` trong SDP). TURN Server chỉ nhìn thấy các gói tin UDP đã mã hóa mù (opaque encrypted packets), hoàn toàn không thể giải mã xem trộm hình ảnh hay âm thanh!',
    },
    {
      role: 'Tech Lead',
      question: 'Tại sao nếu người dùng bị lộ IP Public trong quá trình ICE Gathering lại là một vấn đề riêng tư, và trình duyệt xử lý việc này ra sao?',
      expectedPoints: 'Trước đây các trang web độc hại lợi dụng WebRTC gọi STUN ngầm để lấy IP LAN thật hoặc IP Public thật (ngay cả khi bật VPN yếu). Hiện nay trình duyệt dùng **mDNS (`xxxx.local`)** ẩn IP mạng LAN cho tới khi người dùng cấp quyền Micro/Camera, và cung cấp chính sách `iceTransportPolicy: "relay"` nếu ứng dụng muốn giấu tuyệt đối IP thật của 2 bên (chỉ đi qua TURN).',
    },
  ],
};
