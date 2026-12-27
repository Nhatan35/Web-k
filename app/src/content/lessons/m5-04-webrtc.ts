import type { Lesson } from '../../types';

export const m5_04_webrtc: Lesson = {
  slug: 'm5-04-webrtc',
  module: 5,
  order: 4,
  code: '5.4',
  title: 'WebRTC — kết nối Peer-to-Peer trực tiếp',
  subtitle: 'Hiểu cách Google Meet & Zalo Call truyền video/âm thanh thẳng giữa 2 thiết bị trên UDP bằng ICE, vượt NAT nhờ STUN, dự phòng qua TURN và mở rộng họp nhóm bằng SFU.',
  minutes: 22,
  level: 'advanced',
  practicalGoal: {
    goal: 'Sau bài học này, bạn hiểu trọn vẹn đường đi của một cuộc gọi video/âm thanh trên Web và Mobile: tự chẩn đoán được lỗi "đứng hình / màn hình đen khi gọi qua 4G hoặc mạng công ty", ước tính được chi phí băng thông TURN/SFU và đọc thành thạo bảng thống kê chrome://webrtc-internals.',
    applications: [
      {
        situation: 'App gọi video tư vấn bác sĩ chạy tốt ở Wi-Fi văn phòng nhưng 20% khách dùng 4G hoặc mạng ngân hàng bị màn hình đen',
        howYouUseIt: 'Kiểm tra chrome://webrtc-internals thấy ICE thất bại ở cặp srflx, bổ sung ngay cụm TURN Server hỗ trợ TLS cổng 443 và cấp credential HMAC-SHA1 ngắn hạn.',
      },
      {
        situation: 'PM yêu cầu mở rộng tính năng gọi video 1-1 hiện tại sang phòng học trực tuyến 30 học sinh bật camera',
        howYouUseIt: 'Chứng minh rõ giới hạn của Mesh P2P (mỗi máy phải upload 29 luồng video sẽ treo CPU) và đề xuất chuyển sang kiến trúc SFU (LiveKit/Mediasoup) kèm Simulcast.',
      },
      {
        situation: 'Cuộc gọi Zalo/Meet bị giật hoặc rớt tiếng 10 giây mỗi khi người dùng bước từ Wi-Fi nhà ra đường dùng 4G',
        howYouUseIt: 'Cài đặt sự kiện lắng nghe iceConnectionState để kích hoạt ICE Restart tự động qua Signaling Server và hạ bitrate ưu tiên luồng âm thanh Opus.',
      },
    ],
    usedBy: ['Frontend Developer', 'Backend Developer', 'Mobile Engineer', 'DevOps / SRE'],
  },
  outcomes: [
    'Giải thích từ nguyên lý gốc vì sao gọi video/âm thanh thời gian thực cần UDP + Peer-to-Peer thay vì đi vòng qua WebSocket/TCP',
    'Phân biệt chính xác vai trò, chi phí và đường đi dữ liệu của 4 thành phần: Signaling Server, STUN, TURN và thuật toán ICE',
    'Mô tả trọn vẹn quy trình bắt tay SDP Offer/Answer, Trickle ICE và kỹ thuật đục lỗ tường lửa UDP Hole Punching',
    'Phân biệt 3 kiến trúc gọi nhóm (Mesh P2P vs SFU vs MCU) và tính toán chính xác băng thông hạ tầng TURN/SFU',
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
      title: 'Vấn đề 1: Hai máy nằm sau 2 lớp NAT Router — không hề biết IP thật của nhau!',
      shortTitle: 'Rào cản NAT',
      phase: 'problem',
      body: 'Điện thoại anh An chỉ biết địa chỉ nội bộ `192.168.1.5`, còn laptop chị Bình chỉ biết `10.0.0.12`. Cả hai địa chỉ này chỉ có nghĩa trong nhà riêng của từng người và bị chặn sau Router NAT nhà mạng. Vì vậy máy An không thể tự mở kết nối thẳng tới máy Bình được.',
      visibleNodes: ['peerA', 'natA', 'natB', 'peerB'],
      highlight: ['natA', 'natB'],
      packets: [
        { from: 'peerA', to: 'natA', type: 'lost', label: 'Gọi 10.0.0.12? Không thấy!' },
        { from: 'peerB', to: 'natB', type: 'lost', label: 'NAT chặn gói lạ từ ngoài!' },
      ],
      metrics: { 'IP An biết': '192.168.1.5 (LAN)', 'IP Bình biết': '10.0.0.12 (LAN)', 'Gọi thẳng?': 'Bất khả thi' },
    },
    {
      title: 'Vấn đề 2: Tại sao không đẩy Video đi vòng qua WebSocket/TCP cho dễ?',
      shortTitle: 'Vì sao UDP?',
      phase: 'problem',
      body: 'Nếu đẩy video HD đi vòng qua Server bằng WebSocket/TCP sẽ gặp 2 thảm họa: (1) Tốn gấp đôi băng thông máy chủ (1.000 cuộc gọi ngốn ngay hàng tỷ đồng tiền Cloud), và (2) Khi 4G rớt 1 gói tin, TCP dừng toàn bộ hình ảnh để chờ gửi lại gói cũ (Head-of-Line Blocking) khiến cuộc gọi đứng hình rồi tua nhanh.',
      callouts: [
        {
          kind: 'key',
          title: 'Trong gọi trực tiếp, trễ 500 ms tệ hơn vỡ 1 khung hình 20 ms',
          text: 'WebRTC chạy trên **UDP** để thà bỏ qua 1 gói bị rớt và phát ngay giọng nói hiện tại, giữ độ trễ hội thoại dưới 100 ms.',
        },
      ],
      visibleNodes: ['peerA', 'natA', 'signal', 'natB', 'peerB'],
      highlight: ['signal'],
      packets: [
        { from: 'peerA', to: 'signal', type: 'error', label: 'Đẩy Video qua TCP? Quá tải!' },
        { from: 'signal', to: 'peerB', type: 'lost', label: 'Rớt 1 gói → Đứng hình cả luồng' },
      ],
      metrics: { 'TCP khi rớt gói': 'Dừng chờ truyền lại', 'UDP trong WebRTC': 'Bỏ gói cũ, phát tiếp' },
    },
    {
      title: 'Bước 1: Hỏi STUN Server "Địa chỉ IP Public & Cổng ngoài của tôi là gì?"',
      shortTitle: 'Hỏi STUN',
      phase: 'setup',
      body: 'Để tự biết mình đang đi ra Internet từ cửa nào, cả hai máy gửi 1 gói UDP tí hon lên **STUN Server**. STUN đóng vai chiếc gương soi: nó nhìn thấy gói tin đi ra từ Router NAT nào rồi trả lời ngay: An đang ở `113.160.1.8:54210`, Bình đang ở `14.226.4.9:61882`. Mỗi cặp IP:Port tìm được gọi là một **ICE Candidate**.',
      visibleNodes: ['peerA', 'natA', 'stun', 'natB', 'peerB'],
      highlight: ['stun'],
      packets: [
        { from: 'peerA', to: 'stun', type: 'request', label: 'STUN: IP ngoài tôi là gì?' },
        { from: 'stun', to: 'peerA', type: 'response', label: 'srflx: 113.160.1.8:54210' },
        { from: 'peerB', to: 'stun', type: 'request', label: 'STUN: IP ngoài tôi là gì?' },
        { from: 'stun', to: 'peerB', type: 'response', label: 'srflx: 14.226.4.9:61882' },
      ],
      metrics: { 'Chi phí STUN': 'Siêu rẻ (gói < 100 byte)', 'Kết quả': 'Danh sách ICE Candidates' },
    },
    {
      title: 'Bước 2: Kết nối "Bà mối" Signaling Server để tìm nhau trước khi gọi',
      shortTitle: 'Bà mối Signal',
      phase: 'setup',
      body: 'Dù An đã biết IP ngoài của mình, An vẫn chưa hề biết IP của Bình và ngược lại. Cả hai cần kết nối sẵn tới một **Signaling Server** trung gian (thường là WebSocket hoặc HTTP bình thường) để làm "bà mối" chuyển giúp vài dòng văn bản giới thiệu ban đầu.',
      callouts: [
        {
          kind: 'myth',
          title: 'Lầm tưởng: WebRTC không cần bất kỳ Server nào',
          text: 'Chuẩn WebRTC cố tình KHÔNG quy định giao thức Signaling — bạn có thể dùng WebSocket, Firebase, HTTP hay thậm chí copy-paste qua Zalo, nhưng luôn cần một kênh để 2 bên trao đổi thông tin mở đầu!',
        },
      ],
      visibleNodes: ['peerA', 'natA', 'signal', 'natB', 'peerB'],
      highlight: ['signal'],
      packets: [
        { from: 'peerA', to: 'signal', type: 'syn', label: 'An online phòng #room-99' },
        { from: 'peerB', to: 'signal', type: 'syn', label: 'Bình online phòng #room-99' },
      ],
      metrics: { 'Vai trò Signaling': 'Chỉ chuyển chữ nhỏ', 'Video đi qua Signaling?': 'KHÔNG bao giờ' },
    },
    {
      title: 'Bước 3: Trao đổi "Danh thiếp kỹ thuật" SDP Offer/Answer & Trickle ICE',
      shortTitle: 'Trao đổi SDP',
      phase: 'setup',
      body: 'An tạo một văn bản **SDP Offer** liệt kê codec hỗ trợ (VP8, H.264, Opus), dấu vân tay khóa mã hóa **DTLS** rồi gửi qua Signaling cho Bình. Bình chọn codec chung và trả lại **SDP Answer**. Song song đó, mỗi khi tìm thêm được ICE Candidate nào, hai máy gửi lẻ ngay lập tức (**Trickle ICE**) để đổ chuông dưới 1 giây.',
      visibleNodes: ['peerA', 'natA', 'signal', 'natB', 'peerB'],
      highlight: ['peerA', 'signal', 'peerB'],
      packets: [
        { from: 'peerA', to: 'signal', type: 'request', label: 'SDP Offer + ICE Candidates' },
        { from: 'signal', to: 'peerB', type: 'event', label: 'Chuyển Offer cho Bình' },
        { from: 'peerB', to: 'signal', type: 'response', label: 'SDP Answer + ICE Candidates' },
        { from: 'signal', to: 'peerA', type: 'event', label: 'Chuyển Answer cho An' },
      ],
      metrics: { 'Nội dung SDP': 'Codec + DTLS Fingerprint', 'Trickle ICE': 'Giảm trễ nối máy 5s → <1s' },
    },
    {
      title: 'Bước 4: Đục lỗ NAT (UDP Hole Punching) & nối thẳng Peer-to-Peer!',
      shortTitle: 'Đục lỗ P2P',
      phase: 'solution',
      body: 'Thuật toán **ICE** thử bắt tay song song mọi cặp địa chỉ theo thứ tự ưu tiên: cùng Wi-Fi LAN (`host`) → IP Public từ STUN (`srflx`). Hai Router NAT cùng lúc bắn gói UDP sang nhau nên cả hai tường lửa đều hiểu đây là kết nối hợp lệ do máy bên trong chủ động gọi ra → lỗ NAT mở thông và Video/Audio mã hóa **SRTP** chảy THẲNG giữa 2 máy!',
      callouts: [
        {
          kind: 'good',
          title: 'Kết nối thành công thẳng P2P trong ~80–85% trường hợp',
          text: 'Toàn bộ hình ảnh 720p/1080p chảy thẳng giữa 2 nhà mạng mà **không tốn 1 byte băng thông** nào của máy chủ công ty bạn!',
        },
      ],
      visibleNodes: ['peerA', 'natA', 'natB', 'peerB'],
      highlight: ['peerA', 'natA', 'natB', 'peerB'],
      packets: [
        { from: 'peerA', to: 'natA', type: 'event', label: 'Video + Audio (UDP/SRTP)' },
        { from: 'natA', to: 'natB', type: 'event', label: 'Đục lỗ P2P thành công (~18 ms)' },
        { from: 'natB', to: 'peerB', type: 'event', label: 'Phát trực tiếp không qua Server' },
      ],
      metrics: { 'Băng thông Server': '0 MB/giây', 'Độ trễ nội địa': '≈ 15–40 ms', 'Tỷ lệ P2P': '≈ 80–85%' },
    },
    {
      title: 'Bước 5: Phương án dự phòng — Khi Symmetric NAT chặn P2P → bật TURN Relay!',
      shortTitle: 'Dự phòng TURN',
      phase: 'solution',
      body: 'Ở khoảng 15–20% mạng khắt khe (Wi-Fi ngân hàng, doanh nghiệp chặn UDP, hoặc mạng 4G dùng Symmetric NAT đổi số cổng mới cho mỗi địa chỉ đích), đục lỗ P2P sẽ thất bại. ICE tự động chuyển sang ứng viên cuối cùng: **TURN Server** đứng giữa chuyển tiếp gói tin (ưu tiên TURN over TLS cổng 443 để lọt qua tường lửa gắt nhất).',
      callouts: [
        {
          kind: 'changed',
          title: 'TURN là nơi tốn tiền nhất nhưng không thể thiếu',
          text: 'Dù đi vòng qua TURN, dữ liệu vẫn được mã hóa đầu-cuối bằng **DTLS-SRTP** nên ngay cả máy chủ TURN cũng không xem trộm được hình ảnh cuộc gọi.',
        },
      ],
      visibleNodes: ['peerA', 'natA', 'stun', 'natB', 'peerB'],
      highlight: ['stun'],
      packets: [
        { from: 'natA', to: 'natB', type: 'lost', label: 'Symmetric NAT chặn P2P!' },
        { from: 'natA', to: 'stun', type: 'event', label: 'TURN Relay (TLS 443)' },
        { from: 'stun', to: 'natB', type: 'event', label: 'Chuyển tiếp gói mã hóa SRTP' },
      ],
      metrics: { 'Tỷ lệ thông cuộc gọi': '≈ 99,9%', 'Lưu lượng qua TURN': '≈ 15–20% tổng cuộc gọi' },
    },
    {
      title: 'Bước 6: Mở rộng họp nhóm 10–100 người — Từ Mesh P2P sang SFU!',
      shortTitle: 'Nhóm đông SFU',
      phase: 'solution',
      body: 'Kết nối P2P thẳng hoàn hảo cho 2–4 người. Nhưng nếu phòng họp có 20 người dùng mô hình Mesh (ai cũng nối thẳng với 19 người kia), mỗi laptop phải nén và upload 19 luồng video cùng lúc → cháy CPU và nghẽn mạng! Vì thế Google Meet và Discord dùng máy chủ trung chuyển **SFU** (Selective Forwarding Unit): mỗi người chỉ upload đúng 1 luồng lên SFU để SFU nhân bản gửi xuống.',
      visibleNodes: ['peerA', 'natA', 'stun', 'natB', 'peerB'],
      highlight: ['stun', 'peerA', 'peerB'],
      packets: [
        { from: 'peerA', to: 'stun', type: 'event', label: 'Upload 1 luồng (Simulcast)' },
        { from: 'stun', to: 'peerB', type: 'event', label: 'SFU chọn đúng 720p/180p gửi xuống' },
      ],
      metrics: { 'Upload mỗi máy (SFU)': 'Chỉ 1 luồng', 'Scale phòng họp': '50–500 người mượt mà' },
    },
    {
      title: 'Tóm tắt: Bức tranh trọn vẹn của hạ tầng WebRTC chuẩn Production',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'WebRTC mang lại độ trễ dưới 100 ms, mã hóa bắt buộc 100% (DTLS-SRTP), hỗ trợ cả **MediaStream** (Audio/Video) lẫn **RTCDataChannel** (truyền file/game P2P). Muốn chạy ổn định ngoài đời thực, bạn luôn cần bộ 4 phối hợp: **Signaling** (bắt tay) + **STUN** (soi IP) + **TURN** (cứu 20% mạng khó) + **SFU** (nếu gọi nhóm đông).',
      visibleNodes: ['peerA', 'natA', 'signal', 'stun', 'natB', 'peerB'],
      packets: [
        { from: 'peerA', to: 'signal', type: 'request', label: '1. Bắt tay SDP/ICE' },
        { from: 'natA', to: 'natB', type: 'event', label: '2. Ưu tiên P2P UDP/SRTP' },
        { from: 'natA', to: 'stun', type: 'syn', label: '3. Dự phòng TURN / SFU' },
      ],
      metrics: { 'Mã hóa': 'Bắt buộc DTLS-SRTP', 'Ứng dụng': 'Meet, Zalo, Discord' },
    },
  ],
  theory: {
    intro:
      'WebRTC (Web Real-Time Communication) là bộ chuẩn mở tích hợp sẵn trong mọi trình duyệt hiện đại và SDK di động, cho phép truyền âm thanh, hình ảnh và dữ liệu độ trễ cực thấp trực tiếp giữa các thiết bị trên nền UDP. Đằng sau nút bấm "Gọi Video" đơn giản là sự phối hợp tinh vi của hàng loạt giao thức vượt tường lửa, chống nghẽn mạng và mã hóa bắt buộc.',
    beginnerAnalogy: {
      headline: 'WebRTC giống 2 người bạn sống trong 2 chung cư có bảo vệ (NAT) muốn gọi mặt đối mặt trực tiếp!',
      story:
        '- **NAT Router:** Anh An sống ở phòng `501` chung cư A, chị Bình ở phòng `802` chung cư B. Nếu chỉ đưa tờ giấy ghi *"Phòng 501"*, bưu tá ngoài đường không thể biết nằm ở chung cư nào.\n- **STUN Server:** Là chiếc gương soi đặt ngoài đường — bạn thò đầu ra hỏi *"Tôi vừa đi qua cổng tòa nhà địa chỉ số mấy?"*, gương soi lại ngay *"Tòa 113.160.1.8, cửa phụ số 54210"*.\n- **Signaling Server:** Là anh bạn chung (bà mối) giúp hai người gửi cho nhau tờ danh thiếp ghi địa chỉ cổng tòa nhà và ngôn ngữ cả hai cùng biết nói (**SDP**).\n- **P2P trực tiếp:** Có địa chỉ cổng của nhau rồi, An và Bình tự bắt loa nói thẳng qua lại mà không làm phiền anh bạn chung thêm giây nào nữa!\n- **TURN Server:** Nếu bảo vệ công ty của Bình quá khó tính cấm mọi cuộc gọi lạ từ ngoài vào (Symmetric NAT / Firewall công sở), hai người gọi vòng qua một **tổng đài trung chuyển (TURN)** có tính cước nhưng đảm bảo 100% vẫn nghe thấy nhau rõ ràng.',
      mapping: [
        { realLife: 'Anh bạn chung chuyển danh thiếp mở đầu', techConcept: 'Signaling Server (SDP Offer/Answer)', meaning: 'Chỉ truyền văn bản thỏa thuận codec, khóa DTLS và ICE Candidates lúc khởi tạo hoặc đổi mạng.' },
        { realLife: 'Chiếc gương ngoài đường soi số cổng tòa nhà', techConcept: 'STUN Server (`srflx`)', meaning: 'Máy chủ siêu nhẹ phản hồi lại IP Public và Port mà Router NAT vừa gán cho thiết bị.' },
        { realLife: 'Cuốn sổ liệt kê mọi đường đi khả thi rồi thử lần lượt', techConcept: 'ICE Framework & Candidates', meaning: 'Tự động thử song song mạng LAN (`host`), IP Public (`srflx`) và chuyển tiếp (`relay`) để chọn tuyến nhanh nhất.' },
        { realLife: 'Tổng đài trung chuyển khi bảo vệ chặn gọi thẳng', techConcept: 'TURN Server (`relay`)', meaning: 'Đứng giữa chuyển tiếp gói SRTP mã hóa khi Symmetric NAT hoặc tường lửa chặn đục lỗ P2P (~15–20% cuộc gọi).' },
        { realLife: 'Người điều phối phòng họp lớn gom hình chia cho 30 người', techConcept: 'SFU (Selective Forwarding Unit)', meaning: 'Giúp mỗi người chỉ upload 1 luồng video lên Server thay vì upload 29 luồng trực tiếp cho từng thành viên.' },
      ],
    },
    sections: [
      {
        heading: '1. Tại sao Video Call bắt buộc chọn UDP (WebRTC) thay vì TCP (WebSocket)?',
        paragraphs: [
          'Nhiều người mới nghĩ rằng WebSocket đã đủ nhanh cho mọi thứ thời gian thực. Nhưng WebSocket chạy trên **TCP** — giao thức được thiết kế để đảm bảo 100% byte đến nơi theo đúng thứ tự bằng mọi giá. Trong tải trang web hay giao dịch ngân hàng, mất 1 byte là hỏng toàn bộ file nên TCP phải dừng mọi dữ liệu phía sau lại chờ truyền lại gói bị mất (**Head-of-Line Blocking**).',
          'Ngược lại, trong cuộc gọi thoại hoặc video trực tiếp, **tính kịp thời quan trọng hơn sự hoàn hảo của quá khứ**. Nếu một gói âm thanh ở giây thứ 5 bị rớt khi đi qua sóng 4G yếu, việc dừng cuộc gọi lại 400 ms để xin gửi lại âm tiết của nửa giây trước là vô nghĩa — người nghe chỉ muốn nghe tiếp câu nói ở giây thứ 5,5 ngay lập tức.',
          'WebRTC xây trên **UDP** kèm giao thức truyền media **SRTP** và bộ điều khiển nghẽn **GCC (Google Congestion Control)** để vừa tránh đứng hình dây chuyền vừa tự hạ độ phân giải 1080p xuống 360p khi băng thông yếu.',
        ],
        table: {
          headers: ['Tiêu chí kỹ thuật', 'WebSocket (chạy trên TCP)', 'WebRTC (chạy trên UDP / SRTP)'],
          rows: [
            ['Xử lý khi rớt 1 gói tin', 'TCP dừng toàn bộ luồng chờ truyền lại (Head-of-Line Blocking) → đứng hình rồi tua nhanh', 'Bỏ qua khung hình vỡ 20 ms, phát tiếp khung hình hiện tại → hội thoại liền mạch'],
            ['Đường đi dữ liệu media', 'Bắt buộc đi vòng qua Server trung tâm (tốn 2× băng thông Cloud)', 'Ưu tiên đi thẳng Peer-to-Peer giữa 2 máy (~80–85%), chỉ qua TURN/SFU khi cần'],
            ['Bảo mật mã hóa', 'Tùy chọn (`ws://` không mã hóa vs `wss://`)', 'Bắt buộc 100% ở mức chuẩn giao thức (DTLS + SRTP), không có chế độ tắt mã hóa'],
            ['Thích ứng mạng yếu', 'Không tích hợp sẵn cho media, dễ phình bộ đệm gây trễ nhiều giây', 'Tích hợp sẵn GCC, RTCP feedback, tự chỉnh bitrate Video và Audio Opus theo từng giây'],
            ['Hỗ trợ dữ liệu tùy ý', 'Text & Binary đáng tin cậy theo thứ tự', 'RTCDataChannel (SCTP trên UDP): tùy chọn chế độ đáng tin cậy hoặc không thứ tự cho game'],
          ],
        },
      },
      {
        heading: '2. Giải phẫu quá trình bắt tay: SDP, STUN, TURN và Trickle ICE',
        paragraphs: [
          'Trước khi bất kỳ khung hình video nào được truyền đi, hai trình duyệt phải vượt qua 2 rào cản: không biết khả năng giải mã của nhau (codec, độ phân giải, khóa mã hóa) và không biết đường mạng vượt qua NAT. WebRTC giải quyết bằng chuẩn **SDP (Session Description Protocol)** và khung thuật toán **ICE (Interactive Connectivity Establishment)**.',
          'Thay vì chờ gom đủ toàn bộ ứng viên đường mạng trong 3–5 giây mới gửi đi một cục (Vanilla ICE gây đổ chuông cực chậm), hệ thống thực tế luôn dùng **Trickle ICE**: gửi SDP Offer đi trước, sau đó cứ mỗi khi trình duyệt phát hiện thêm 1 ICE Candidate (theo thứ tự `host` → `srflx` → `relay`) thì lập tức bắn lẻ qua Signaling Server để hai đầu kiểm tra nối thông song song.',
        ],
        code: {
          language: 'text',
          caption: 'Cấu trúc rút gọn của SDP Offer và 3 loại ICE Candidate thật trên dây mạng',
          content: `# 1) SDP Offer (rút gọn) trao đổi qua Signaling Server (WebSocket/HTTPS)
v=0
m=audio 9 UDP/TLS/RTP/SAVPF 111
a=rtpmap:111 opus/48000/2
m=video 9 UDP/TLS/RTP/SAVPF 96
a=rtpmap:96 VP8/90000
a=fingerprint:sha-256 4A:9C:11:...:8F  <-- Dấu vân tay xác thực khóa mã hóa DTLS
a=ice-ufrag:7kP9
a=ice-pwd:mX4qR9vL2nT8yB5cW1zK3pH6

# 2) 3 loại ICE Candidate theo thứ tự ưu tiên từ cao xuống thấp:
# [Ưu tiên 1 - host] IP mạng LAN nội bộ (hoặc mDNS xxxx.local để bảo vệ riêng tư)
candidate:1 1 udp 2122260223 192.168.1.5 54210 typ host

# [Ưu tiên 2 - srflx] IP Public + Port do STUN Server soi thấy (Server Reflexive)
candidate:2 1 udp 1686052607 113.160.1.8 54210 typ srflx raddr 192.168.1.5 rport 54210

# [Ưu tiên 3 - relay] Địa chỉ trung chuyển của TURN Server khi Symmetric NAT chặn P2P
candidate:3 1 udp 41885439 103.28.36.50 49152 typ relay raddr 113.160.1.8 rport 54210`,
        },
      },
      {
        heading: '3. Phân loại NAT & lý do ~15–20% cuộc gọi bắt buộc cần TURN Server',
        paragraphs: [
          'Không phải mọi bộ định tuyến NAT đều giống nhau. Với **Full-Cone / Restricted NAT** (phổ biến ở modem Wi-Fi cáp quang gia đình FPT, VNPT, Viettel), Router giữ nguyên một cặp `IP Public : Port` cho thiết bị bên trong khi nói chuyện với cả STUN Server lẫn máy đối phương → kỹ thuật **UDP Hole Punching** thành công gần như tuyệt đối.',
          'Tuy nhiên, nhiều nhà mạng di động 4G (CGNAT) và tường lửa ngân hàng/doanh nghiệp áp dụng **Symmetric NAT**: mỗi khi điện thoại gửi gói tới một đích khác nhau, Router lại cấp một số Port hoàn toàn mới. Lúc này Port mà STUN Server nhìn thấy hoàn toàn vô dụng khi kết nối tới máy đối phương! Nếu tường lửa công ty chặn luôn toàn bộ cổng UDP ra ngoài, giải pháp duy nhất là chạy **TURN over TLS trên cổng 443** (ngụy trang lưu lượng giống hệt HTTPS thông thường để vượt tường lửa).',
        ],
        bullets: [
          'STUN chỉ xử lý vài gói tin nhỏ lúc mở đầu → 1 máy chủ STUN 2 vCPU có thể phục vụ hàng trăm nghìn người dùng đồng thời với chi phí gần bằng 0.',
          'TURN phải gánh toàn bộ luồng video 2 chiều đi vào và đi ra (ingress + egress) cho ~15–20% cuộc gọi → đây là hạng mục chi phí băng thông lớn nhất khi vận hành WebRTC 1-1.',
          'Tuyệt đối không dùng STUN miễn phí công cộng (như `stun.l.google.com`) làm điểm phụ thuộc duy nhất cho hệ thống thương mại SLA 99,9% vì không có cam kết uptime — nên tự dựng `coturn` vừa làm STUN vừa làm TURN.',
        ],
      },
      {
        heading: '4. Mở rộng cuộc gọi nhóm đông: Mesh P2P vs SFU vs MCU',
        paragraphs: [
          'Khi chuyển từ gọi 1-1 sang họp nhóm N người, câu hỏi kiến trúc sống còn là: ai sẽ gửi video cho ai? Với mô hình **Mesh P2P**, mỗi máy phải tự mã hóa và upload `(N - 1)` luồng video riêng biệt. Chỉ cần 10 người trong phòng, cả phòng tạo ra `10 × 9 = 90` luồng kết nối; mỗi laptop phải upload 9 luồng video HD (~13,5 Mbps) khiến quạt quay hết tốc lực và mạng gia đình nghẽn cứng.',
          'Các nền tảng hiện đại như Google Meet, Zoom Web, Discord và LiveKit đều chọn kiến trúc **SFU (Selective Forwarding Unit)** kết hợp **Simulcast** hoặc **SVC (Scalable Video Coding)**. Mỗi thiết bị chỉ upload duy nhất 1 luồng (chia sẵn 3 lớp chất lượng: 720p, 360p, 180p) lên SFU. SFU không tốn CPU giải mã video mà chỉ chọn lọc đúng gói RTP phù hợp để chuyển tiếp: gửi lớp 180p cho các ô camera nhỏ và lớp 720p cho người đang thuyết trình chính.',
        ],
        table: {
          headers: ['Mô hình', 'Số luồng Upload / 1 máy', 'Tải CPU Server', 'Phù hợp thực tế'],
          rows: [
            ['Mesh P2P thuần', 'N - 1 luồng (tăng tuyến tính)', 'Bằng 0 (chỉ tốn TURN ~20%)', 'Gọi 1-1 hoặc nhóm nhỏ tối đa 3–4 người'],
            ['SFU + Simulcast', 'Đúng 1 luồng (kèm 2–3 lớp độ phân giải)', 'Thấp (chỉ định tuyến gói RTP, không giải mã)', 'Họp nhóm 5–500 người (Google Meet, Discord, LiveKit)'],
            ['MCU (Multipoint Control)', 'Đúng 1 luồng duy nhất', 'Cực cao (giải mã toàn bộ N video, ghép hình rồi nén lại)', 'Thiết bị hội nghị cũ yếu CPU hoặc phát ghi hình 1 khung cố định'],
          ],
        },
      },
    ],
    edgeCases: [
      {
        title: 'Quên dựng TURN Server — "Chạy mượt ở văn phòng, ra 4G/ngân hàng bị màn hình đen"',
        scenario: 'Nhóm phát triển chỉ cấu hình `stun:stun.l.google.com:19302` và kiểm thử thành công trên Wi-Fi công ty. Khi ra mắt thật, khoảng 20% khách dùng 4G CGNAT hoặc mạng doanh nghiệp đứng mãi ở trạng thái "Đang kết nối...".',
        impact: 'Tỷ lệ gọi thất bại lên tới 15–25%, khách hàng rời bỏ sản phẩm ngay trong lần sử dụng đầu tiên.',
        mitigation: 'Triển khai cụm **TURN Server** (`coturn` hoặc dịch vụ Cloud TURN) đặt tại region gần người dùng (Việt Nam/Singapore), mở đủ UDP 3478, TCP 3478 và bắt buộc có **TURNS (TLS cổng 443)** để xuyên qua tường lửa doanh nghiệp.',
      },
      {
        title: 'Lộ mật khẩu tĩnh TURN Server trong JavaScript gây hóa đơn Cloud hàng chục nghìn USD',
        scenario: 'Ghi cứng `username` và `credential` vĩnh viễn của máy chủ TURN ngay trong mã nguồn Frontend.',
        impact: 'Kẻ xấu mở Chrome DevTools lấy tài khoản TURN miễn phí rồi lợi dụng làm proxy chuyển tiếp hàng trăm TB lưu lượng lậu, khiến hóa đơn băng thông cuối tháng tăng vọt.',
        mitigation: 'Bật cơ chế **TURN REST API (Time-Limited Credentials)** dùng thuật toán **HMAC-SHA1** trên `coturn`: Backend chỉ phát cặp `username` (chứa timestamp hết hạn) và `credential` tạm thời có hiệu lực 1–6 giờ cho người dùng đã xác thực.',
      },
      {
        title: 'Rò rỉ IP mạng nội bộ và IP Public khi trình duyệt thu thập ICE Candidate',
        scenario: 'Một website nhúng mã JavaScript tạo `RTCPeerConnection` ngầm để gọi STUN mà không cần người dùng bật camera, nhằm thu thập IP LAN (`192.168.x.x`) hoặc IP thật phía sau VPN yếu để theo dõi người dùng (fingerprinting).',
        impact: 'Vi phạm quyền riêng tư người dùng, đặc biệt nguy hiểm cho người dùng doanh nghiệp hoặc phóng viên cần ẩn danh.',
        mitigation: 'Trình duyệt hiện đại mặc định thay IP LAN bằng tên miền ngẫu nhiên **mDNS (`xxxx.local`)** cho tới khi người dùng cấp quyền Micro/Camera. Với ứng dụng bảo mật cao (như gọi ẩn danh), đặt `iceTransportPolicy: "relay"` để ép mọi lưu lượng qua TURN và giấu tuyệt đối IP thật của cả hai phía.',
      },
      {
        title: 'Cuộc gọi "câm tiếng" 15 giây khi chuyển Wi-Fi sang 4G (Network Handover)',
        scenario: 'Người dùng đang gọi video bằng Wi-Fi rồi bước ra khỏi nhà chuyển sang 4G. Địa chỉ IP thay đổi đột ngột khiến cặp ICE Candidate cũ không còn nhận được gói UDP nào.',
        impact: 'Hình đứng cứng và mất tiếng hoàn toàn dù cả hai đầu đều có sóng 4G mạnh.',
        mitigation: 'Lắng nghe sự kiện `iceConnectionState` chuyển sang `disconnected` hoặc `failed`, sau đó phía khởi tạo lập tức tạo SDP Offer mới với tùy chọn `{ iceRestart: true }` gửi qua Signaling Server để tìm nhanh đường đi mới mà không cần cúp máy gọi lại.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Lập dự toán hạ tầng cho ứng dụng gọi video tư vấn bác sĩ 1-1',
        junior: 'Tin rằng WebRTC là Peer-to-Peer nên báo sếp "không tốn tiền Server media", chỉ dựng 1 máy chủ WebSocket nhỏ và dùng Google STUN miễn phí.',
        senior: 'Dự toán đầy đủ 3 hạng mục: Signaling Server nhẹ (WSS), cụm STUN/TURN riêng hỗ trợ TLS cổng 443 với ngân sách băng thông cho 20% cuộc gọi đi qua TURN, kèm Trickle ICE để thời gian đổ chuông dưới 1 giây.',
      },
      {
        topic: 'Thiết kế phòng học trực tuyến 30 học sinh bật camera',
        junior: 'Tái sử dụng code gọi 1-1 ghép thành lưới Mesh P2P 30 người → tới học sinh thứ 6 thì cả lớp giật tung và rớt mạng.',
        senior: 'Dùng kiến trúc **SFU** (LiveKit/Mediasoup) bật **Simulcast** (720p/360p/180p) và **Active Speaker Detection** để chỉ truyền hình độ phân giải cao cho người đang nói và tạm dừng tải video các ô nằm ngoài màn hình.',
      },
      {
        topic: 'Chẩn đoán lỗi khách hàng phàn nàn "gọi hay bị giật hình và rè tiếng"',
        junior: 'Chỉ đổ lỗi "do mạng nhà khách yếu" mà không có số liệu chứng minh.',
        senior: 'Thu thập định kỳ API `pc.getStats()` (hoặc mở `chrome://webrtc-internals`) để kiểm tra chính xác `candidateType` (P2P hay TURN), `roundTripTime`, `jitter`, `packetsLost` và `qualityLimitationReason` (nghẽn CPU hay nghẽn băng thông).',
      },
    ],
    myths: [
      {
        myth: 'WebRTC là Peer-to-Peer nên hoàn toàn KHÔNG cần bất kỳ máy chủ nào phía Backend.',
        truth:
          'Sai hoàn toàn! Hai trình duyệt không thể tự tìm thấy nhau giữa hàng tỷ thiết bị trên Internet nếu thiếu **Signaling Server** để trao đổi SDP/ICE, thiếu **STUN** để biết IP Public, và thiếu **TURN** để cứu ~20% cuộc gọi bị Symmetric NAT hoặc Firewall chặn.',
      },
      {
        myth: 'Nếu cuộc gọi phải đi vòng qua TURN Server thì quản trị viên TURN có thể nghe lén và xem trộm video.',
        truth:
          'Không thể! WebRTC bắt buộc mã hóa đầu-cuối bằng **DTLS-SRTP** với khóa phiên trao đổi trực tiếp giữa hai trình duyệt (được xác thực qua dấu vân tay `a=fingerprint` trong SDP). TURN Server chỉ nhìn thấy các gói UDP đã mã hóa mù và chuyển tiếp chúng đi.',
      },
      {
        myth: 'WebRTC chỉ dùng để gọi Video và Audio, không truyền được dữ liệu khác.',
        truth:
          'WebRTC còn có **RTCDataChannel** (chạy SCTP trên DTLS/UDP) cho phép truyền file dung lượng lớn P2P (như Snapdrop/LocalSend web), đồng bộ trạng thái game nhiều người chơi độ trễ thấp hoặc chia sẻ clipboard trực tiếp giữa 2 máy.',
      },
      {
        myth: 'Cứ tăng độ phân giải video lên 1080p 60fps thì chất lượng cuộc gọi sẽ luôn tốt hơn.',
        truth:
          'Trên mạng di động 4G băng thông dao động, ép bitrate quá cao gây tràn hàng đợi Router (Bufferbloat), làm độ trễ tăng vọt lên 500 ms và vỡ âm thanh. Trải nghiệm gọi tốt luôn ưu tiên âm thanh Opus rõ ràng trước, sau đó để bộ điều khiển nghẽn GCC tự chọn độ phân giải video tối ưu.',
      },
    ],
    references: [
      { label: 'MDN — WebRTC API & Protocols Overview', url: 'https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Protocols' },
      { label: 'RFC 8445 — Interactive Connectivity Establishment (ICE)', url: 'https://datatracker.ietf.org/doc/html/rfc8445' },
      { label: 'WebRTC For The Curious — Kiến trúc ICE, STUN, TURN, DTLS & SFU từ chuyên gia Pion', url: 'https://webrtcforthecurious.com/' },
      { label: 'LiveKit Docs — Hiểu sâu về SFU & Simulcast trong cuộc gọi nhóm', url: 'https://docs.livekit.io/home/concepts/architecture/' },
    ],
  },
  realWorld: [
    {
      app: 'Zalo Call',
      tag: 'Voice & Video tại Việt Nam',
      title: 'Cách Zalo giữ cuộc gọi rõ tiếng khi bạn đang chạy xe ngoài đường 4G chập chờn',
      story:
        'Zalo Call 1-1 ưu tiên tối đa kênh UDP/P2P trực tiếp giữa hai thuê bao Việt Nam để đạt độ trễ nội địa dưới 50 ms. Khi một đầu mạng chuyển đột ngột từ Wi-Fi quán cà phê sang 4G Viettel/VNPT (đổi địa chỉ IP), cơ chế **ICE Restart** tự tìm đường mới trong chưa đầy 1 giây mà không rớt máy. Đồng thời, codec âm thanh **Opus** tự động hạ bitrate xuống 16–24 kbps kèm khôi phục gói mất (FEC — Forward Error Correction) để giọng nói vẫn rõ ràng ngay cả khi mất tới 10% gói tin.',
      takeaway: 'Sự kết hợp giữa **UDP + ICE Restart + Codec thích ứng (Opus FEC)** là bí quyết giúp gọi thoại qua Internet mượt như sóng di động truyền thống.',
    },
    {
      app: 'Google Meet',
      tag: 'SFU & Simulcast quy mô toàn cầu',
      title: 'Cách Google Meet gánh phòng họp 100 người mà laptop văn phòng không bị treo quạt',
      story:
        'Khi bạn vào phòng Google Meet 50 người, laptop của bạn KHÔNG kết nối tới 49 người kia mà chỉ nối tới một cụm **SFU** đặt tại điểm POP gần nhất của Google (như ở Hà Nội/TP.HCM/Singapore). Camera của bạn gửi lên 1 luồng Simulcast nhiều lớp độ phân giải; SFU dựa vào kích thước từng ô hiển thị trên màn hình người nhận để chỉ chuyển tiếp lớp 180p cho ô nhỏ và dừng hẳn luồng video của những người nằm ở trang sau — tiết kiệm tới 85% băng thông download cho từng máy.',
      takeaway: 'Ở quy mô phòng họp lớn, **SFU + Simulcast + tắt luồng ngoài khung hình** là công thức bắt buộc để bảo vệ CPU và băng thông người dùng.',
    },
    {
      app: 'Discord',
      tag: 'Voice Chat cho hàng triệu game thủ',
      title: 'Tối ưu độ trễ âm thanh và cách ly IP thật bằng máy chủ trung gian',
      story:
        'Discord phục vụ hàng triệu phòng thoại đồng thời cho game thủ — nhóm cực kỳ nhạy cảm với độ trễ và nguy cơ bị tấn công DDoS nếu lộ IP cá nhân. Thay vì nối P2P thẳng làm lộ địa chỉ IP nhà riêng của từng game thủ cho người lạ trong phòng, Discord định tuyến toàn bộ lưu lượng WebRTC/UDP qua cụm máy chủ **Voice SFU** viết bằng Rust/Elixir đặt gần người chơi, vừa giữ ping dưới 40 ms vừa giấu tuyệt đối IP thật của mọi thành viên.',
      takeaway: 'Đôi khi ta cố tình đi qua máy chủ SFU/TURN không phải vì NAT chặn, mà để **bảo vệ địa chỉ IP thật của người dùng** trước các cuộc tấn công DDoS cá nhân.',
    },
  ],
  lab: {
    summary: 'Thực hành thu thập ICE Candidates thật ngay từ trình duyệt trên máy Windows của bạn, giải mã cấu trúc SDP/ICE và kiểm tra trực tiếp thống kê thời gian thực bằng công cụ chẩn đoán tích hợp sẵn trong Chrome.',
    tools: ['Google Chrome (DevTools Console)', 'chrome://webrtc-internals', 'Windows PowerShell (nslookup / curl.exe)'],
    steps: [
      {
        title: 'Bước 1: Kiểm tra máy chủ STUN công cộng của Google có phản hồi DNS từ mạng nhà bạn',
        instruction: 'Mở **Windows PowerShell** và tra cứu bản ghi DNS của máy chủ STUN Google để thấy các IP đứng sau tên miền `stun.l.google.com`.',
        command: 'nslookup stun.l.google.com',
        expectedOutput: 'Non-authoritative answer:\nName:    stun.l.google.com\nAddresses:  142.250.204.127\n            2404:6800:4005:81b::7f',
        tip: 'STUN sử dụng giao thức UDP (mặc định cổng 19302 hoặc 3478) nên rất nhẹ và gần như không cần mở kết nối TCP.',
      },
      {
        title: 'Bước 2: Tự chạy mã JavaScript tạo RTCPeerConnection và thu thập ICE Candidates trong DevTools Console',
        instruction: 'Mở bất kỳ trang HTTPS nào trên Chrome (ví dụ `https://example.com`), bấm **F12** → tab **Console**, dán đoạn mã dưới đây để tự tay gọi STUN Server và in ra từng ICE Candidate tìm được từ mạng nhà bạn.',
        command: 'const pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] }); pc.createDataChannel("lab"); pc.onicecandidate = (e) => { if (e.candidate) console.log(e.candidate.type, e.candidate.address, e.candidate.port, e.candidate.candidate); }; pc.createOffer().then((o) => pc.setLocalDescription(o));',
        expectedOutput: 'host a8f3c210-4b2e-4f1a.local 54210 candidate:... typ host\nsrflx 113.160.1.8 54210 candidate:... typ srflx raddr 0.0.0.0 rport 0',
        tip: 'Chú ý dòng `host` có đuôi `.local` — đó chính là cơ chế mDNS giúp trình duyệt giấu IP LAN thật (`192.168.x.x`) khi bạn chưa cấp quyền Camera/Micro!',
      },
      {
        title: 'Bước 3: So sánh trực quan với trang kiểm thử Trickle ICE chuẩn của cộng đồng WebRTC',
        instruction: 'Mở trình duyệt Chrome tới địa chỉ `https://webrtc.github.io/samples/src/content/peerconnection/trickle-ice/`. Giữ nguyên máy chủ `stun:stun.l.google.com:19302` rồi bấm nút **Gather candidates** để xem bảng tổng hợp thời gian thu thập từng loại `host` và `srflx`.',
        expectedOutput: 'Bảng hiển thị từng ứng viên theo thứ tự mili-giây: dòng host xuất hiện sau ~5 ms, dòng srflx (IP Public của router nhà bạn) xuất hiện sau ~40–120 ms.',
      },
      {
        title: 'Bước 4: Soi biểu đồ gói tin thật của một cuộc gọi Google Meet bằng công cụ nội bộ Chrome',
        instruction: 'Mở một phòng Google Meet thử nghiệm (chỉ cần mình bạn vào phòng), sau đó mở một tab Chrome mới và gõ địa chỉ `chrome://webrtc-internals` vào thanh URL. Bấm vào tab của Google Meet và kéo xuống phần **Stats graphs** để soi trực tiếp đường đi media.',
        expectedOutput: 'Thấy rõ mục ice-candidate-pair có nominated: true (biết cuộc gọi đang đi P2P hay qua TURN/SFU), biểu đồ packetsSent, packetsLost, jitter và currentRoundTripTime vẽ theo thời gian thực.',
        tip: 'Bạn có thể bấm nút **Create a WebRTC-Internals dump** để tải file JSON thống kê về phân tích giống hệt quy trình debug của kỹ sư WebRTC thực thụ.',
      },
    ],
    reflectionQuestions: [
      'Tại sao ở Bước 2, địa chỉ `host` hiển thị dưới dạng chuỗi ngẫu nhiên kết thúc bằng `.local` thay vì `192.168.1.x`, và khi nào trình duyệt mới để lộ IP LAN thật?',
      'Nếu bạn thử chạy Bước 2 khi máy tính đang bật 4G phát Wi-Fi từ điện thoại hoặc ngồi trong mạng công ty có Firewall chặt, loại ứng viên nào có thể bị thiếu hoặc không thể nối P2P?',
      'Sự khác biệt cốt lõi về chi phí hạ tầng Cloud giữa việc tự vận hành STUN Server và TURN Server cho 10.000 người dùng là gì?',
    ],
  },
  quiz: [
    {
      id: 'm5-04-q1',
      kind: 'single',
      prompt: 'Chức năng chính của STUN Server trong quá trình thiết lập kết nối WebRTC là gì?',
      options: [
        'Chuyển tiếp toàn bộ luồng video và âm thanh HD khi tường lửa doanh nghiệp chặn kết nối UDP trực tiếp',
        'Trao đổi trực tiếp bản tin SDP Offer/Answer và quản lý danh sách phòng gọi giữa hai trình duyệt',
        'Giúp thiết bị sau NAT phát hiện IP Public và Port ngoài của mình (`srflx`)',
        'Xác thực chứng chỉ DTLS và cấp phát khóa giải mã SRTP cho từng cuộc gọi ngang hàng P2P',
      ],
      correctIndex: 2,
      explanation: 'STUN là máy chủ siêu nhẹ chỉ làm nhiệm vụ soi lại IP Public & Port mà Router NAT vừa gán cho thiết bị. Chuyển tiếp lưu lượng là việc của TURN, còn trao đổi SDP là việc của Signaling Server.',
    },
    {
      id: 'm5-04-q2',
      kind: 'incident',
      context: 'Ứng dụng gọi video tư vấn bác sĩ 1-1 của startup chạy hoàn hảo khi 2 nhân viên test trên Wi-Fi nhà riêng. Tuy nhiên khi demo cho khách hàng ngồi trong trụ sở ngân hàng có Symmetric NAT và tường lửa chặt chặn toàn bộ cổng UDP, cuộc gọi luôn đứng ở trạng thái "Đang kết nối..." mãi không hiện hình.',
      prompt: 'Thành phần hạ tầng nào đang bị thiếu hoặc cấu hình chưa đạt chuẩn Production?',
      options: [
        'Thiếu cụm **TURN Server** (có hỗ trợ **TURNS qua TLS cổng 443**) để chuyển tiếp',
        'Thiếu bản ghi cấu hình STUN dự phòng trên nhiều vùng địa lý để đục lỗ Symmetric NAT nhanh hơn',
        'Thiếu máy chủ Signaling chạy HTTP/3 (QUIC) để vượt qua chính sách kiểm tra gói tin sâu của ngân hàng',
        'Thiếu cấu hình CDN Edge Cache cho luồng media để giảm độ trễ bắt tay DTLS trên cổng 443',
      ],
      correctIndex: 0,
      explanation: 'Symmetric NAT và tường lửa doanh nghiệp chặn UDP Hole Punching trực tiếp. Chỉ có TURN Server chạy trên TLS cổng 443 (TURNS) mới đi lọt tường lửa doanh nghiệp và đảm bảo tỷ lệ gọi thành công đạt ~99,9%.',
    },
    {
      id: 'm5-04-q3',
      kind: 'single',
      prompt: 'Signaling Server trong kiến trúc WebRTC chịu trách nhiệm truyền tải dữ liệu nào?',
      options: [
        'Toàn bộ luồng âm thanh Opus và hình ảnh video trong trường hợp hai máy không nối được P2P',
        'Dữ liệu bảng định tuyến NAT giúp router hai đầu mở sẵn cổng UDP trước khi bắt đầu truyền hình',
        'Các khung hình chính (keyframe) và thông số điều khiển nghẽn GCC xuyên suốt cuộc gọi',
        'Các bản tin điều khiển nhẹ như SDP Offer/Answer và ICE Candidates lúc bắt tay',
      ],
      correctIndex: 3,
      explanation: 'Signaling Server chỉ làm "bà mối" trao đổi văn bản SDP và ICE Candidate lúc mở đầu (hoặc khi ICE Restart). Sau khi kết nối thông, media đi thẳng P2P hoặc qua TURN/SFU.',
    },
    {
      id: 'm5-04-q4',
      kind: 'single',
      prompt: 'Vì sao các nền tảng họp nhóm đông người như Google Meet chọn kiến trúc SFU kèm Simulcast thay vì Mesh P2P thuần túy?',
      options: [
        'Vì kiến trúc Mesh P2P không hỗ trợ mã hóa đầu-cuối DTLS-SRTP khi phòng họp có từ 3 người trở lên',
        'Vì Mesh P2P buộc mỗi máy nén và upload `(N - 1)` luồng video, gây quá tải CPU/mạng',
        'Vì trình duyệt giới hạn mỗi tab chỉ được khởi tạo tối đa 4 đối tượng `RTCPeerConnection` song song',
        'Vì SFU giải mã và ghép toàn bộ camera thành một video duy nhất trên CPU máy chủ trước khi gửi',
      ],
      correctIndex: 1,
      explanation: 'Với SFU, mỗi thiết bị chỉ cần upload 1 luồng (chia sẵn nhiều lớp độ phân giải Simulcast) lên Server trung chuyển nhẹ, giúp mở rộng lên hàng chục tới hàng trăm người tham gia.',
    },
    {
      id: 'm5-04-q5',
      kind: 'incident',
      context: 'Cuối tháng, nhóm DevOps hoảng hốt nhận hóa đơn băng thông Cloud cho cụm TURN Server tăng gấp 20 lần (lên tới 18.000 USD) dù lượng người dùng thật của ứng dụng không hề tăng. Kiểm tra log thấy hàng nghìn địa chỉ IP lạ trên thế giới đang nối vào TURN Server 24/7.',
      prompt: 'Nguyên nhân gốc rễ nào phổ biến nhất gây ra sự cố bị "xài chùa" TURN Server này và cách khắc phục triệt để?',
      options: [
        'Do bật chế độ Trickle ICE làm trình duyệt mở quá nhiều cổng UDP song song tới TURN chưa kịp đóng',
        'Do cấu hình ưu tiên ứng viên `relay` cao hơn `srflx` trong SDP khiến 100% cuộc gọi đi qua TURN',
        'Do nhúng cứng tài khoản TURN tĩnh trên Frontend → cần cấp HMAC tạm thời từ Backend',
        'Do thiếu giới hạn bitrate trên codec VP8/H.264 nên mỗi cuộc gọi tự đẩy độ phân giải lên 4K',
      ],
      correctIndex: 2,
      explanation: 'Mọi tài khoản tĩnh nhúng trên Frontend đều bị đọc dễ dàng qua DevTools và bị lợi dụng làm proxy chuyển tiếp miễn phí. Chuẩn bảo mật của `coturn` là dùng cơ chế TURN REST API cấp mật khẩu tạm thời bằng HMAC-SHA1 chỉ sống vài giờ sau khi xác thực.',
    },
    {
      id: 'm5-04-q6',
      kind: 'single',
      prompt: 'Tại sao gọi video thời gian thực trên WebRTC ưu tiên chạy trên UDP thay vì TCP?',
      options: [
        'Tránh Head-of-Line Blocking: bỏ qua khung hình rớt thay vì dừng hình chờ truyền lại',
        'Vì UDP tự động đục lỗ xuyên qua mọi loại Symmetric NAT và tường lửa doanh nghiệp không cần TURN',
        'Vì gói tin UDP được mã hóa sẵn ở tầng mạng nên không tốn chi phí bắt tay bảo mật như DTLS/TLS',
        'Vì TCP bị giới hạn kích thước khung tối đa quá nhỏ không đủ truyền một khung hình video 720p',
      ],
      correctIndex: 0,
      explanation: 'Trong hội thoại trực tiếp, gói âm thanh đến muộn nửa giây là vô giá trị. UDP giúp giữ độ trễ cực thấp mà không bị nghẽn dây chuyền như TCP (tuy nhiên vẫn cần STUN/TURN/ICE để vượt NAT).',
    },
  ],
  interview: [
    {
      question: 'Giải thích ngắn gọn vai trò khác nhau giữa Signaling, STUN, TURN và ICE trong 60 giây.',
      answer:
        '**Signaling Server** là "bà mối" (thường dùng WebSocket/HTTP) để 2 bên trao đổi văn bản SDP (codec, khóa DTLS) và địa chỉ mạng lúc bắt đầu gọi. **STUN** là máy chủ siêu nhẹ giúp thiết bị sau NAT biết được IP Public & Port ngoài để thử nối P2P trực tiếp (~80–85% thành công). **TURN** là máy chủ trung chuyển dự phòng khi tường lửa/Symmetric NAT chặn P2P (~15–20% còn lại, tốn băng thông nhất). Còn **ICE** là thuật toán điều phối toàn bộ quá trình: gom mọi ứng viên (`host`, `srflx`, `relay`), thử song song và chốt tuyến nhanh nhất, rẻ nhất.',
    },
    {
      question: 'Nếu một ứng dụng gọi điện 1-1 đã đi qua TURN Server, dữ liệu có bị mất tính bảo mật đầu-cuối (End-to-End Encryption) không? Còn với SFU thì sao?',
      answer:
        'Với **TURN Server**, cuộc gọi vẫn giữ nguyên mã hóa đầu-cuối **DTLS-SRTP** giữa 2 thiết bị — TURN chỉ là trạm chuyển tiếp mù ở tầng vận chuyển, không có khóa giải mã nên không xem trộm được video/audio. Ngược lại, với **SFU** (họp nhóm đông), SFU phải giải mã lớp SRTP (hoặc đọc tiêu đề RTP) để định tuyến gói tin tới nhiều người nhận, nên mặc định SFU có thể truy cập media; muốn đạt End-to-End Encryption tuyệt đối qua SFU, các nền tảng như Google Meet/Zoom phải bổ sung thêm lớp mã hóa tầng khung hình **Insertable Streams (SFrame / MLS)** ngay trên trình duyệt trước khi gửi lên SFU.',
    },
    {
      question: 'Làm thế nào để giảm thời gian từ lúc người dùng bấm "Nghe máy" tới lúc thấy hình ảnh đầu tiên xuống dưới 1 giây trong WebRTC?',
      answer:
        'Áp dụng đồng thời 4 tối ưu chuẩn Production: (1) Bật **Trickle ICE** để bắn từng ICE Candidate ngay khi tìm thấy thay vì chờ gom đủ toàn bộ; (2) Pre-warm kết nối Signaling WebSocket và xin sẵn quyền Camera/Micro (hoặc khởi tạo trước `RTCPeerConnection` & lấy sẵn credential TURN tạm thời) ngay lúc đổ chuông; (3) Đặt cụm TURN/SFU gần người dùng (Edge Region) để giảm RTT bắt tay DTLS; (4) Dùng cấu hình `bundlePolicy: "max-bundle"` để gộp chung Audio, Video và DataChannel lên duy nhất 1 cổng UDP, giảm số lần bắt tay ICE/DTLS xuống chỉ còn 1 lần.',
    },
  ],
  deliverable: {
    title: 'Thiết kế hạ tầng & dự toán băng thông WebRTC cho ứng dụng khám bệnh từ xa (Telemedicine)',
    brief: `Một ứng dụng khám bệnh trực tuyến 1-1 dự kiến phục vụ tối đa **1.000 cuộc gọi video đồng thời** vào giờ cao điểm (mỗi chiều video 720p + âm thanh Opus tốn trung bình 1,5 Mbps). Hãy lập bản thiết kế kỹ thuật gồm 4 nội dung:
1) Kiến trúc đầy đủ gồm Signaling, STUN và TURN bảo mật (chống lộ tài khoản TURN và vượt tường lửa bệnh viện)
2) Dự toán chi tiết băng thông đỉnh cho cụm TURN Server giả sử 20% cuộc gọi không đục lỗ P2P được
3) Chiến lược xử lý mượt mà khi bệnh nhân đang gọi thì di chuyển từ Wi-Fi sang 4G yếu
4) Danh sách 4 chỉ số chất lượng (KPI) cần thu thập từ trình duyệt để cảnh báo sớm sự cố cuộc gọi.`,
    rubric: [
      '25% Phân tách đúng 3 thành phần Signaling (WSS có JWT), STUN và cụm TURN đặt gần người dùng, bật TURNS cổng 443 và cấp credential tạm thời bằng HMAC-SHA1',
      '30% Tính chính xác băng thông đỉnh cụm TURN: 20% × 1.000 = 200 cuộc gọi × 2 chiều (3 Mbps ingress + 3 Mbps egress = 6 Mbps tổng I/O mỗi cuộc) ≈ 1,2 Gbps tổng lưu lượng kèm dự phòng N+1',
      '25% Đề xuất cơ chế lắng nghe trạng thái ICE để kích hoạt ICE Restart tự động khi đổi mạng và tự hạ cấp sang Audio-only khi băng thông 4G tụt dưới 200 kbps',
      '20% Liệt kê đúng các chỉ số chẩn đoán từ `RTCPeerConnection.getStats()`: RTT, Jitter, Packet Loss, tỷ lệ cuộc gọi phải dùng Relay và thời gian nối máy (Call Setup Time)',
    ],
    sampleSolution: `1) Hạ tầng & Bảo mật:
- Signaling Server: Chạy WebSocket bảo mật (wss://) xác thực bằng JWT, đồng bộ nhiều node qua Redis Pub/Sub. Chỉ truyền SDP Offer/Answer và Trickle ICE.
- STUN & TURN: Tự triển khai cụm coturn đặt tại 2 vùng gần người dùng (Hà Nội & TP.HCM), mở đủ UDP/TCP 3478 và bắt buộc có TURNS (TLS cổng 443) để xuyên tường lửa bệnh viện/ngân hàng.
- Bảo mật chống xài chùa: Backend cấp cặp username/credential động bằng thuật toán HMAC-SHA1 (TURN REST API) có thời hạn sống 2 giờ ngay trước khi mở cuộc gọi.

2) Dự toán băng thông cụm TURN:
- Số cuộc gọi phải đi qua TURN: 20% × 1.000 = 200 cuộc gọi đồng thời.
- Mỗi cuộc gọi 1-1 gồm 2 chiều video (Bác sĩ ↔ Bệnh nhân):
  + Lưu lượng đi vào TURN (Ingress): 200 × (1,5 + 1,5) Mbps = 600 Mbps.
  + Lưu lượng đi ra TURN (Egress): 200 × (1,5 + 1,5) Mbps = 600 Mbps.
  + Tổng băng thông I/O đỉnh: ≈ 1,2 Gbps → Cần tối thiểu 3 node TURN card mạng 1 Gbps (cấu hình dự phòng N+1, chịu tải an toàn khi 1 node bảo trì hoặc tăng đột biến lên 30% relay).

3) Xử lý chuyển mạng Wi-Fi ↔ 4G mượt mà:
- Lắng nghe sự kiện iceConnectionState === "disconnected" (chờ đệm 2 giây) hoặc "failed" để tự động gọi createOffer({ iceRestart: true }) gửi qua Signaling Server tìm cặp ICE Candidate mới mà không cắt cuộc gọi.
- Khi băng thông đo được tụt dưới 200 kbps trong 5 giây liên tiếp, chủ động tạm tắt track Video (hoặc hạ xuống 180p 10fps) và ưu tiên giữ vững luồng âm thanh Opus để bác sĩ vẫn nghe rõ bệnh nhân.

4) Giám sát chất lượng (Observability qua pc.getStats()):
- Call Setup Time (mục tiêu < 1,5 giây từ lúc bấm nghe tới khung hình đầu tiên).
- Candidate Type Ratio (cảnh báo nếu tỷ lệ TURN relay tăng bất thường > 30%).
- Audio/Video Packet Loss Rate (> 3% cảnh báo) & Jitter (> 30 ms cảnh báo).
- Round-Trip Time (RTT > 250 ms cảnh báo) kèm qualityLimitationReason.`,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Bác sĩ và bệnh nhân rất lo ngại công ty hoặc hacker nghe lén hình ảnh nhạy cảm của buổi khám khi lưu lượng đi qua TURN Server. TURN Server có xem trộm được video không, và cần đảm bảo điều kiện gì ở Signaling Server để chống tấn công Man-in-the-Middle?',
      expectedPoints: 'TURN Server KHÔNG xem trộm được vì WebRTC bắt buộc mã hóa đầu-cuối bằng **DTLS-SRTP** trực tiếp giữa 2 Peer. Tuy nhiên, dấu vân tay khóa DTLS (`a=fingerprint`) được trao đổi qua Signaling Server — do đó Signaling Server BẮT BUỘC phải chạy trên **WSS/HTTPS** đã xác thực chặt chẽ; nếu kẻ tấn công chèn vào Signaling Server không mã hóa để sửa `a=fingerprint` thì mới có thể thực hiện tấn công MITM.',
    },
    {
      role: 'Tech Lead',
      question: 'Tại sao nếu ứng dụng bật chế độ gọi nhóm 3 người dùng Mesh P2P rồi bất ngờ người thứ 4 và thứ 5 tham gia, bạn không nên đột ngột nâng cấp phòng đang gọi lên SFU mà thiếu chiến lược chuyển đổi rõ ràng?',
      expectedPoints: 'Việc chuyển đổi nóng từ Mesh sang SFU giữa chừng đòi hỏi thiết lập lại toàn bộ `RTCPeerConnection` của mọi thành viên (dễ gây khựng hình/rớt tiếng 1–2 giây). Ở góc độ kiến trúc, nếu sản phẩm xác định có tính năng gọi nhóm thường xuyên, nên chạy thẳng qua **SFU ngay từ người thứ 2 hoặc thứ 3** (chi phí SFU thấp hơn nhiều so với rủi ro đứt cuộc gọi khi chuyển topology), hoặc thiết kế cơ chế kết nối song song (make-before-break) trước khi ngắt luồng Mesh cũ.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Làm sao bạn phát hiện sớm sự cố một node TURN Server bị nghẽn băng thông hoặc cạn cổng UDP vào giờ cao điểm trước khi bệnh nhân gọi lên tổng đài khiếu nại?',
      expectedPoints: 'Giám sát đồng thời 4 nhóm chỉ số trên cụm `coturn` và Client: (1) Tỷ lệ sử dụng băng thông card mạng và số lượng allocation/port UDP đang mở (tránh chạm giới hạn `ulimit` File Descriptors hoặc dải cổng `min-port..max-port`); (2) Chạy Synthetic Probe (bot tự thực hiện cuộc gọi thử qua TURN mỗi 1 phút ở các region); (3) Theo dõi tỷ lệ lỗi `iceConnectionState: failed` đẩy về từ Client telemetry; (4) Thiết lập DNS/Geo-routing + Auto-scaling để tự tách node quá tải ra khỏi danh sách cấp credential mới.',
    },
  ],
};
