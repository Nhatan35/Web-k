import type { Lesson } from '../../types';

export const m2_06_https_tls: Lesson = {
  slug: 'm2-06-https-tls',
  module: 2,
  order: 6,
  code: '2.6',
  title: 'HTTPS & TLS 1.3',
  subtitle:
    'Hiểu trọn vẹn cách ổ khóa HTTPS bảo vệ mật khẩu và giao dịch ngân hàng giữa quán Wi-Fi công cộng bằng mã hóa đối xứng, bất đối xứng, Chứng chỉ CA và bắt tay TLS 1.3.',
  minutes: 22,
  level: 'advanced',
  simulator: 'tls-handshake',
  practicalGoal: {
    goal: 'Hiểu tận gốc toàn bộ vòng đời bắt tay TLS 1.3 và chuỗi tin cậy CA để cấu hình HTTPS an toàn trên production, xử lý sự cố chứng chỉ SSL và bảo vệ bản thân lẫn người dùng trước tấn công nghe lén/giả mạo.',
    applications: [
      {
        situation: 'Triển khai website hoặc API lên production với Nginx / Cloudflare / AWS',
        howYouUseIt:
          'Bật TLS 1.3, tự động hóa gia hạn chứng chỉ Let\'s Encrypt/ACME, bật header `Strict-Transport-Security` (`HSTS`) và cấu hình cảnh báo hết hạn trước 21 ngày.',
      },
      {
        situation: 'Debug lỗi đỏ trình duyệt hoặc lỗi UNABLE_TO_VERIFY_LEAF_SIGNATURE / CERT_HAS_EXPIRED khi gọi API',
        howYouUseIt:
          'Dùng `curl.exe -v` soi trực tiếp bắt tay TLS, kiểm tra thiếu Intermediate Certificate, sai giờ hệ thống hay chứng chỉ hết hạn thay vì tắt kiểm tra SSL một cách nguy hiểm.',
      },
      {
        situation: 'Nhận link lạ có ổ khóa HTTPS hoặc dùng Internet Banking tại quán cà phê / sân bay',
        howYouUseIt:
          'Phân biệt chính xác ổ khóa HTTPS chỉ bảo vệ đường truyền chứ không chứng minh trang web không lừa đảo, và biết tuyệt đối không bỏ qua cảnh báo `ERR_CERT_AUTHORITY_INVALID`.',
      },
    ],
    usedBy: ['Backend Developer', 'DevOps / SRE', 'Security Engineer', 'Frontend Developer'],
  },
  outcomes: [
    'Phân biệt chính xác mã hóa đối xứng (nhanh — AES-256-GCM) và mã hóa bất đối xứng (chậm — dùng để xác thực danh tính và trao đổi khóa ECDHE)',
    'Giải thích chuỗi tin cậy (Chain of Trust) từ Root CA cài sẵn trong máy đến Intermediate CA và chứng chỉ của website',
    'Mô tả từng bước bắt tay TLS 1.3 (1-RTT), vai trò của SNI, Perfect Forward Secrecy (PFS) và header HSTS',
    'Tự kiểm tra chứng chỉ số, phiên bản TLS và chuỗi CA của bất kỳ website nào bằng Chrome DevTools và `curl.exe -v` trên Windows',
  ],
  nodes: [
    { id: 'browser', kind: 'browser', label: 'Trình duyệt', sublabel: 'Chứa sẵn Root CA', x: 140, y: 240 },
    { id: 'wifi', kind: 'attacker', label: 'Wi-Fi Quán Cà Phê', sublabel: 'Nghe lén / Giả mạo?', x: 500, y: 110 },
    { id: 'bank', kind: 'server', label: 'Vietcombank', sublabel: 'Chứng chỉ DigiCert', x: 850, y: 240 },
    { id: 'ca', kind: 'dns', label: 'Tổ chức CA', sublabel: 'DigiCert / Let\'s Encrypt', x: 500, y: 365 },
  ],
  edges: [
    { from: 'browser', to: 'wifi', label: 'Sóng Wi-Fi' },
    { from: 'wifi', to: 'bank', label: 'Internet' },
    { from: 'browser', to: 'bank', label: 'Đường hầm mã hóa TLS 1.3' },
    { from: 'ca', to: 'bank', label: 'Ký chứng chỉ số', dashed: true },
    { from: 'ca', to: 'browser', label: 'Root CA cài sẵn', dashed: true },
  ],
  steps: [
    {
      title: 'Vấn đề 1: HTTP thường giống như hét mật khẩu giữa quán cà phê đông người!',
      shortTitle: '1. Lộ chữ trần',
      phase: 'problem',
      body: 'Khi bạn truy cập một trang dùng `http://` (không có chữ `s`), toàn bộ mật khẩu, session cookie và số thẻ ngân hàng bay qua bộ phát Wi-Fi quán cà phê dưới dạng chữ trần (plaintext). Bất kỳ ai quản trị router hoặc dùng phần mềm bắt gói tin cùng mạng đều đọc trọn vẹn dữ liệu của bạn (nghe lén — Eavesdropping).',
      visibleNodes: ['browser', 'wifi', 'bank'],
      highlight: ['wifi'],
      packets: [
        { from: 'browser', to: 'wifi', type: 'error', label: 'POST /login pass=MatKhau123 (Lộ trần!)' },
        { from: 'wifi', to: 'bank', type: 'error', label: 'Đọc trộm xong mới chuyển tiếp' },
      ],
      metrics: { 'Bảo mật HTTP': '0% (Chữ trần)', 'Nguy cơ': 'Nghe lén (Eavesdropping)' },
    },
    {
      title: 'Vấn đề 2: Nguy hiểm hơn nữa — Kẻ ở giữa còn sửa nội dung & giả mạo (MITM)!',
      shortTitle: '2. Giả mạo',
      phase: 'problem',
      body: 'Không chỉ đứng nghe lén, kẻ nắm quyền kiểm soát Wi-Fi công cộng còn có thể chặn gói tin giữa đường (Man-in-the-Middle — MITM): tự chèn mã quảng cáo/mã độc JavaScript vào trang web, hoặc tệ hơn là dựng một trang ngân hàng giả ngay trên router để lừa bạn chuyển tiền sang số tài khoản của hắn!',
      visibleNodes: ['browser', 'wifi', 'bank'],
      highlight: ['wifi'],
      packets: [
        { from: 'browser', to: 'wifi', type: 'request', label: 'Chuyển 10tr tới STK A' },
        { from: 'wifi', to: 'bank', type: 'error', label: 'Bị sửa thành STK của hacker!' },
      ],
      metrics: { 'Toàn vẹn dữ liệu': 'Bị sửa trộm ✕', 'Xác thực server': 'Không có ✕' },
    },
    {
      title: 'Ý tưởng 1: Mã hóa đối xứng (AES) — siêu nhanh nhưng kẹt khâu đưa chìa khóa!',
      shortTitle: '3. Đối xứng',
      phase: 'setup',
      body: 'Để chống nghe lén, ta cần mã hóa dữ liệu bằng **Mã hóa đối xứng** (ví dụ `AES-256-GCM`): hai bên dùng **chung 1 chìa khóa bí mật** để khóa và mở, tốc độ xử lý đạt hàng GB/giây. Nhưng có một nghịch lý chết người: bạn và máy chủ Vietcombank chưa từng gặp nhau ngoài đời — nếu gửi chìa khóa đó qua sóng Wi-Fi thì kẻ xấu đứng giữa cũng nhặt được ngay!',
      callouts: [
        {
          kind: 'key',
          title: 'Bài toán trao đổi khóa (Key Exchange)',
          text: 'Làm sao hai người chưa từng gặp nhau có thể thống nhất 1 chìa khóa bí mật ngay trước mặt kẻ nghe lén? Đó là lý do mã hóa bất đối xứng ra đời!',
        },
      ],
      visibleNodes: ['browser', 'wifi', 'bank'],
      highlight: ['browser', 'bank'],
      packets: [
        { from: 'browser', to: 'wifi', type: 'error', label: 'Gửi khóa AES qua Wi-Fi → Bị lộ luôn!' },
      ],
      metrics: { 'Tốc độ AES': 'Rất nhanh (GB/s)', 'Điểm nghẽn': 'Không thể gửi khóa trần' },
    },
    {
      title: 'Ý tưởng 2: Mã hóa bất đối xứng — kết hợp 2 loại để vừa an toàn vừa siêu tốc!',
      shortTitle: '4. Bất đối',
      phase: 'setup',
      body: '**Mã hóa bất đối xứng** (như `ECDHE`, `RSA`, `ECDSA`) dùng một cặp 2 khóa: **Public Key** (phát công khai) và **Private Key** (giữ tuyệt mật trong máy chủ). Nó giải quyết bài toán trao đổi khóa qua mạng mở, nhưng tốn CPU gấp hàng trăm lần AES. Vì vậy `TLS` kết hợp cực kỳ thông minh: chỉ dùng bất đối xứng **đúng 1 lần lúc bắt tay** để sinh ra khóa phiên đối xứng `AES` dùng cho toàn bộ dữ liệu phía sau!',
      callouts: [
        {
          kind: 'good',
          title: 'Chiến lược Lai (Hybrid Encryption)',
          text: 'Bất đối xứng lo khâu xác thực và thỏa thuận khóa bí mật; Đối xứng (AES-256-GCM) lo khâu mã hóa hàng nghìn gói HTML, JSON, ảnh và video phía sau.',
        },
      ],
      visibleNodes: ['browser', 'bank'],
      highlight: ['browser', 'bank'],
      packets: [
        { from: 'browser', to: 'bank', type: 'syn', label: 'Bất đối xứng: Thỏa thuận khóa phiên' },
        { from: 'bank', to: 'browser', type: 'response', label: 'Đối xứng AES: Mã hóa siêu tốc!' },
      ],
      metrics: { 'Bắt tay': 'ECDHE (1 RTT)', 'Truyền dữ liệu': 'AES-256-GCM' },
    },
    {
      title: 'Ý tưởng 3: Làm sao biết Public Key đó là của Vietcombank thật? Nhờ Chứng chỉ CA!',
      shortTitle: '5. Chứng chỉ',
      phase: 'setup',
      body: 'Nếu Wi-Fi giả mạo tự tạo cặp Public/Private Key rồi nhận mình là `vietcombank.com.vn` thì sao? Để chặn đứng trò này, hệ thống HTTPS dùng **Tổ chức cấp chứng chỉ uy tín (`CA`)** như DigiCert hay Let\'s Encrypt. Trước khi website hoạt động, CA xác minh chủ sở hữu tên miền rồi ký số vào **Chứng chỉ SSL/TLS**. Trình duyệt và Windows đã cài sẵn danh sách **Root CA** đáng tin để đối chiếu chữ ký!',
      callouts: [
        {
          kind: 'myth',
          title: 'Trình duyệt KHÔNG gọi điện hỏi CA mỗi lần bạn mở web',
          text: 'Danh sách Root CA đã được nhúng sẵn ngay trong Windows/macOS/Chrome. Trình duyệt chỉ cần dùng toán học mật mã để kiểm tra chữ ký trong chứng chỉ server gửi về!',
        },
      ],
      visibleNodes: ['browser', 'bank', 'ca'],
      highlight: ['ca'],
      packets: [
        { from: 'ca', to: 'bank', type: 'event', label: 'CA ký số chứng chỉ vietcombank.com.vn' },
        { from: 'ca', to: 'browser', type: 'dns', label: 'Root CA được cài sẵn trong Chrome/OS' },
      ],
      metrics: { 'Tổ chức CA': 'DigiCert, Let\'s Encrypt', 'Cơ chế': 'Chain of Trust' },
    },
    {
      title: 'Bắt tay TLS 1.3 — Bước 1: ClientHello + SNI + KeyShare',
      shortTitle: '6. ClientHello',
      phase: 'solution',
      body: 'Ngay sau khi bắt tay TCP xong, trình duyệt gửi gói `ClientHello` lên cổng `443`. Trong gói này có 3 thứ cực quan trọng: phiên bản `TLS 1.3`, tiện ích **`SNI`** (ghi rõ tên miền `vietcombank.com.vn` để server/CDN chọn đúng chứng chỉ nếu 1 IP chứa nhiều web), và gửi sẵn **nửa khóa trao đổi (`KeyShare`)** ngay từ phát bắn đầu tiên!',
      visibleNodes: ['browser', 'bank'],
      highlight: ['browser'],
      packets: [{ from: 'browser', to: 'bank', type: 'syn', label: 'ClientHello + SNI + KeyShare (TLS 1.3)' }],
      metrics: { 'TLS 1.2 cũ': '2 RTT bắt tay', 'TLS 1.3 mới': 'Chỉ 1 RTT ⚡' },
    },
    {
      title: 'Bắt tay TLS 1.3 — Bước 2: ServerHello + Chứng chỉ CA + Chữ ký xác thực',
      shortTitle: '7. ServerHello',
      phase: 'solution',
      body: 'Máy chủ Vietcombank lập tức trả lời trong cùng 1 lượt: gửi nửa khóa `KeyShare` của mình (để cả hai bên tự tính ra chung 1 khóa phiên `AES` bằng toán học `ECDHE`), đính kèm **Chứng chỉ số** do CA ký và một **chữ ký số tạo bằng Private Key** để chứng minh nó thực sự sở hữu khóa bí mật chứ không đi copy chứng chỉ của người khác.',
      callouts: [
        {
          kind: 'changed',
          title: 'TLS 1.3 mã hóa luôn cả Chứng chỉ số!',
          text: 'Khác với TLS 1.2 gửi chứng chỉ ở dạng trần, TLS 1.3 sinh khóa phiên ngay sau KeyShare nên phần Certificate và CertificateVerify đã được mã hóa kín kẽ.',
        },
      ],
      visibleNodes: ['browser', 'bank', 'ca'],
      highlight: ['bank'],
      packets: [{ from: 'bank', to: 'browser', type: 'response', label: 'ServerHello + KeyShare + Cert (DigiCert)' }],
      metrics: { 'Xác thực': 'Chain of Trust ✓', 'Kẻ giả mạo': 'Không có Private Key!' },
    },
    {
      title: 'Bước 3: Đường hầm mã hóa mở! Wi-Fi quán cà phê chỉ thấy rác nhị phân',
      shortTitle: '8. Đường hầm',
      phase: 'solution',
      body: 'Trình duyệt kiểm tra 4 điều: chứng chỉ còn hạn, khớp tên miền `vietcombank.com.vn`, chuỗi chữ ký nối về đúng Root CA, và chữ ký Private Key hợp lệ. Mọi thứ khớp 100% → ổ khóa HTTPS bật sáng! Hai bên bắt đầu gửi HTTP Request/Response mã hóa bằng `AES-256-GCM`. Kẻ ngồi ở router Wi-Fi chỉ thấy toàn byte rác vô nghĩa và nếu cố sửa dù chỉ 1 bit, tag xác thực `GCM` sẽ phát hiện và hủy gói tin ngay!',
      callouts: [
        {
          kind: 'good',
          title: 'Khóa phiên chưa bao giờ đi qua mạng!',
          text: 'Nhờ thuật toán ECDHE (Diffie-Hellman đường cong Elliptic), hai bên chỉ trao đổi mảnh công khai nhưng lại tự tính ra đúng cùng 1 khóa bí mật giống hệt nhau!',
        },
      ],
      visibleNodes: ['browser', 'wifi', 'bank'],
      highlight: ['browser', 'bank'],
      packets: [
        { from: 'browser', to: 'bank', type: 'request', label: '🔒 GET /account (AES-256-GCM)' },
        { from: 'bank', to: 'browser', type: 'response', label: '🔒 200 OK (Toàn vẹn & Bí mật ✓)' },
      ],
      metrics: { 'Nghe lén': 'Vô hiệu ✓', 'Sửa gói tin': 'Bị hủy ngay ✓' },
    },
    {
      title: 'Chốt chặn cuối: Header HSTS ngăn chặn kẻ xấu hạ cấp về http:// thường',
      shortTitle: '9. HSTS & 2.6',
      phase: 'recap',
      body: 'Khi người dùng gõ tay `vietcombank.com.vn` (không gõ `https://`), kẻ xấu trên Wi-Fi có thể chặn gói `http://` đầu tiên để thực hiện trò **SSL Stripping** (ép nạn nhân ở mãi trên HTTP thường). Để bịt kẽ hở này, server gửi header `Strict-Transport-Security: max-age=31536000; includeSubDomains` (`HSTS`), dặn Chrome: *"Từ giờ trong 1 năm, dù người dùng gõ http:// cũng tự động đổi sang https:// ngay trong máy trước khi gửi gói tin ra mạng!"*',
      callouts: [
        {
          kind: 'key',
          title: 'Tóm tắt trọn bài 2.6',
          text: 'HTTPS = HTTP + TLS 1.3. Bắt tay 1-RTT dùng ECDHE (trao khóa có PFS) + Chứng chỉ CA (xác thực danh tính) → Truyền dữ liệu bằng AES-256-GCM → Bảo vệ chống hạ cấp bằng HSTS!',
        },
      ],
      visibleNodes: ['browser', 'bank'],
      highlight: ['browser', 'bank'],
      packets: [{ from: 'bank', to: 'browser', type: 'event', label: 'HSTS: Luôn dùng HTTPS trong 1 năm!' }],
      metrics: { 'Chứng chỉ miễn phí': "Let's Encrypt", 'Chống hạ cấp': 'HSTS + Preload' },
    },
  ],
  theory: {
    intro:
      'HTTPS đơn giản là **HTTP chạy bên trong một đường hầm mã hóa TLS** (Transport Layer Security — chuẩn hiện đại nhất là **TLS 1.3, RFC 8446**). Thay vì chỉ giấu dữ liệu cho khó đọc, TLS giải quyết đồng thời 3 bài toán cốt lõi của an toàn thông tin trên mạng công cộng không đáng tin cậy: **Bí mật (Confidentiality)**, **Toàn vẹn (Integrity)** và **Xác thực (Authentication)**.',
    beginnerAnalogy: {
      headline: 'HTTPS giống như "Hộp khóa sắt có giấy phép dấu đỏ công chứng của Nhà nước"!',
      story:
        'Giả sử bạn ngồi quán cà phê muốn gửi mật khẩu cho ngân hàng Vietcombank qua một anh shipper không đáng tin (`Wi-Fi công cộng`):\n1. **Làm sao biết đầu bên kia đúng là Vietcombank thật?** Ngân hàng đưa ra **Giấy phép có dấu đỏ công chứng của tổ chức uy tín (`CA`)** mà trong túi bạn đã có sẵn mẫu dấu đỏ thật để soi (`Root CA` cài sẵn trong Windows/Chrome). Kẻ giả mạo không thể làm giả dấu đỏ này!\n2. **Làm sao thống nhất chìa khóa bí mật giữa chốn đông người?** Hai bên dùng một mẹo pha màu toán học (`ECDHE`): mỗi người giữ 1 màu bí mật riêng, gửi màu đã pha qua anh shipper, rồi tự pha thêm màu bí mật của mình để cùng tạo ra đúng 1 mã két chung duy nhất — anh shipper nhìn trọn quá trình nhưng không thể tách ngược ra màu bí mật!\n3. **Từ lúc đó trở đi:** Hai bên dùng chung mã két bí mật đó để nói chuyện bằng bộ mã hóa siêu tốc (`AES-256-GCM`) có dán niêm phong chống tráo hàng. Anh shipper nghe hết cuộc gọi cũng chỉ thấy tiếng nhiễu, và hễ cố cạy niêm phong sửa 1 chữ là bạn phát hiện ngay!\n4. **Lời dặn cho các lần sau (`HSTS`):** Ngân hàng ghi vào sổ tay của bạn quy tắc: *"Lần sau cứ gặp tôi là đi thẳng vào phòng kín HTTPS, đừng bao giờ đứng ngoài hành lang HTTP nhé!"*',
      mapping: [
        {
          realLife: 'Giấy phép có dấu đỏ công chứng thật',
          techConcept: 'Chứng chỉ số & `CA` (DigiCert, Let\'s Encrypt)',
          meaning: 'Khẳng định tên miền `vietcombank.com.vn` đúng là chủ thật, ngăn kẻ lạ giả mạo ngân hàng.',
        },
        {
          realLife: 'Sổ mẫu dấu đỏ mang sẵn trong túi từ lúc mua máy',
          techConcept: '`Root CA Store` trong OS / Trình duyệt',
          meaning: 'Gốc tin cậy ban đầu giúp trình duyệt tự xác minh hàng triệu website mà không cần hỏi mạng.',
        },
        {
          realLife: 'Mẹo pha màu tạo ra mã két chung mà shipper không biết',
          techConcept: 'Trao đổi khóa bất đối xứng (`ECDHE`)',
          meaning: 'Thiết lập khóa phiên bí mật qua mạng mở và đảm bảo Perfect Forward Secrecy (PFS).',
        },
        {
          realLife: 'Tiếng lóng siêu nhanh có dán tem niêm phong từng gói hàng',
          techConcept: 'Mã hóa đối xứng có xác thực (`AES-256-GCM`)',
          meaning: 'Mã hóa toàn bộ HTTP Headers + Body tốc độ hàng GB/s và phát hiện ngay nếu bị sửa 1 bit.',
        },
        {
          realLife: 'Quy tắc tự động vào thẳng phòng kín mỗi lần quay lại',
          techConcept: 'Header `HSTS` (`Strict-Transport-Security`)',
          meaning: 'Ép trình duyệt tự nâng cấp mọi đường link `http://` sang `https://` để chặn SSL Stripping.',
        },
      ],
    },
    sections: [
      {
        heading: '1. Ba trụ cột bảo mật của HTTPS: Bí mật – Toàn vẹn – Xác thực',
        paragraphs: [
          'Nhiều người mới nhầm tưởng HTTPS chỉ để "mã hóa giấu mật khẩu". Trên thực tế, nếu chỉ mã hóa mà không xác thực danh tính, bạn vẫn có thể đang mã hóa mật khẩu gửi thẳng vào túi kẻ lừa đảo! Vì vậy TLS bắt buộc phải đảm bảo đủ cả 3 tính chất mật mã học sau:',
        ],
        bullets: [
          '**Bí mật (Confidentiality):** Dữ liệu HTTP (URL path, query string, headers, cookie, body) đều được mã hóa bằng thuật toán đối xứng `AES-GCM` hoặc `ChaCha20-Poly1305`. Lưu ý: **tên miền (`SNI`) và địa chỉ IP đích vẫn lộ** trong lúc thiết lập kết nối để router và server biết cần định tuyến đi đâu!',
          '**Toàn vẹn (Integrity):** Mỗi bản ghi TLS đều đính kèm mã xác thực thông điệp (`AEAD Tag`). Nếu nhà mạng, Wi-Fi công cộng hay kẻ tấn công sửa dù chỉ 1 bit trên đường truyền (ví dụ chèn banner quảng cáo vào file JS), phía nhận phát hiện sai lệch ngay và đóng kết nối lập tức.',
          '**Xác thực (Authentication):** Thông qua chứng chỉ X.509 do `CA` ký và chữ ký tạo bởi Private Key của server, trình duyệt chắc chắn đầu bên kia là chủ sở hữu thực sự của tên miền đang hiển thị trên thanh địa chỉ.',
        ],
      },
      {
        heading: '2. Tại sao phải kết hợp Mã hóa Bất đối xứng và Đối xứng?',
        paragraphs: [
          'Về mặt lý thuyết, ta có thể mã hóa toàn bộ web bằng mã hóa bất đối xứng (như RSA). Nhưng về mặt kỹ thuật, phép toán lũy thừa số nguyên cực lớn (2048–4096 bit) tốn tài nguyên CPU gấp hàng trăm đến hàng nghìn lần so với mã hóa đối xứng `AES` (vốn còn được tăng tốc trực tiếp bằng tập lệnh phần cứng `AES-NI` bên trong CPU hiện đại).',
          'Nếu dùng bất đối xứng cho toàn bộ lưu lượng video hay API, một máy chủ phục vụ 10.000 người dùng sẽ lập tức quá tải 100% CPU. Do đó, kiến trúc **Mã hóa lai (Hybrid Cryptography)** trong TLS dùng đúng thế mạnh của từng loại:',
        ],
        table: {
          headers: ['Tiêu chí', 'Mã hóa Đối xứng (AES-256-GCM)', 'Mã hóa Bất đối xứng (ECDHE / ECDSA / RSA)'],
          rows: [
            ['Số lượng khóa', '1 khóa bí mật dùng chung cho cả 2 đầu', '1 cặp 2 khóa: Public Key (công khai) + Private Key (bí mật)'],
            ['Tốc độ xử lý', '**Siêu nhanh** (hàng GB/giây, có phần cứng AES-NI)', 'Chậm hơn hàng trăm lần do tính toán số lớn'],
            ['Bài toán giải quyết', 'Mã hóa toàn bộ HTTP Request/Response sau khi bắt tay', 'Xác thực danh tính (ký số) & thỏa thuận khóa phiên qua mạng mở'],
            ['Vai trò trong TLS 1.3', 'Mã hóa dữ liệu thực tế suốt phiên kết nối', 'Chỉ chạy đúng lúc bắt tay ban đầu (1-RTT)'],
          ],
        },
      },
      {
        heading: '3. Chuỗi tin cậy (Chain of Trust): Root CA → Intermediate CA → Leaf Certificate',
        paragraphs: [
          'Làm sao Chrome tin tưởng chứng chỉ của `shopee.vn` hay `vietcombank.com.vn` trong khi trên thế giới có hơn 1 tỷ website? Câu trả lời là mô hình phân cấp ủy quyền gọi là **Chain of Trust (Chuỗi tin cậy)** gồm 3 tầng:',
        ],
        bullets: [
          '**Root CA (Chứng chỉ gốc):** Do khoảng ~100–150 tổ chức siêu uy tín nắm giữ (DigiCert, ISRG/Let\'s Encrypt, GlobalSign...). Private Key của Root CA được cất trong két ngoại tuyến (offline HSM) cực kỳ nghiêm ngặt, còn Public Key của chúng được cài sẵn trong hệ điều hành (Windows, macOS, Android, iOS) và trình duyệt.',
          '**Intermediate CA (CA trung gian):** Root CA dùng khóa gốc ký cấp quyền cho các Intermediate CA. Nếu chẳng may 1 Intermediate CA bị lộ khóa, người ta chỉ cần thu hồi Intermediate đó mà không phải cập nhật lại hệ điều hành cho hàng tỷ thiết bị!',
          '**Leaf Certificate (Chứng chỉ lá — của website):** Intermediate CA xác minh bạn thực sự kiểm soát tên miền (qua bản ghi DNS TXT hoặc đặt file thử trên web qua giao thức ACME) rồi ký cấp chứng chỉ cho tên miền đó (thường có hạn 90 ngày với Let\'s Encrypt, tối đa 398 ngày theo quy định trình duyệt và đang tiến tới rút ngắn còn 47 ngày).',
        ],
      },
      {
        heading: '4. Giải phẫu bắt tay TLS 1.3 (1-RTT), SNI và Perfect Forward Secrecy (PFS)',
        paragraphs: [
          'TLS 1.2 (2008) cần tới **2 vòng khứ hồi (2 RTT)** chỉ riêng cho phần bắt tay mã hóa — cộng thêm 1 RTT của TCP 3-way handshake là tổng cộng **3 RTT** trước khi gửi được dòng `GET /` đầu tiên! Nếu kết nối từ Việt Nam sang server ở Mỹ (1 RTT ≈ 200 ms), người dùng phải đợi tới 600 ms trống trơn.',
          'TLS 1.3 (RFC 8446, năm 2018) đã cách mạng hóa tốc độ và bảo mật bằng cách loại bỏ toàn bộ thuật toán lỗi thời (RC4, SHA-1, 3DES, RSA key exchange không có PFS) và cho phép trình duyệt **đoán sẵn nhóm mật mã để gửi kèm `KeyShare` ngay trong `ClientHello`**, cắt giảm bắt tay xuống chỉ còn **1 RTT**:',
        ],
        table: {
          headers: ['Tiêu chí', 'TLS 1.2 (Cũ)', 'TLS 1.3 (Chuẩn hiện đại)'],
          rows: [
            ['Số vòng bắt tay', '2 RTT (+ 1 RTT TCP = 3 RTT)', '**1 RTT** (hỗ trợ 0-RTT khi nối lại phiên cũ)'],
            ['Perfect Forward Secrecy (PFS)', 'Tùy chọn (nếu dùng RSA Key Exchange cũ thì KHÔNG có)', '**Bắt buộc 100%** (ECDHE — mỗi phiên 1 khóa tạm thời riêng)'],
            ['Mã hóa chứng chỉ server', 'Gửi trần (kẻ nghe lén đọc được)', '**Được mã hóa** ngay sau ServerHello'],
            ['Thuật toán yếu (CBC, RC4, SHA-1)', 'Vẫn còn tồn tại nếu cấu hình ẩu', '**Loại bỏ hoàn toàn** — chỉ giữ AEAD an toàn'],
          ],
        },
        code: {
          language: 'text',
          caption: 'Dòng chảy gói tin thực tế của bắt tay TLS 1.3 (Chỉ đúng 1 RTT trước khi gửi HTTP!)',
          content: `Trình duyệt (Client)                                     Máy chủ (Server :443)
        |                                                          |
        |--- 1. TCP 3-Way Handshake (SYN / SYN-ACK / ACK) -------->|  [1 RTT]
        |                                                          |
        |--- 2. ClientHello -------------------------------------->|
        |       + Version: TLS 1.3                                 |
        |       + SNI: vietcombank.com.vn  (chọn đúng cert!)       |
        |       + ALPN: h2, http/1.1                               |
        |       + KeyShare: Public tạm của Client (x25519)         |
        |                                                          |  [1 RTT TLS]
        |<-- 3. ServerHello + KeyShare (Public tạm của Server) ----|
        |       (Cả 2 bên tự tính ra Session Key AES-256-GCM!)     |
        |<--    {EncryptedExtensions}                              |
        |<--    {Certificate (Leaf + Intermediate CA)}             |
        |<--    {CertificateVerify (Chữ ký bằng Private Key)}      |
        |<--    {Finished}                                         |
        |                                                          |
        |--- 4. {Finished} + {HTTP Request: GET /account} -------->|  Bắt đầu truyền!
        |<-- 5. {HTTP Response: 200 OK + HSTS Header} -------------|`,
        },
      },
      {
        heading: '5. HSTS, OCSP Stapling và những chi tiết sống còn trên Production',
        paragraphs: [
          'Triển khai xong chứng chỉ mới chỉ đạt 70% yêu cầu bảo mật HTTPS. Để đạt chuẩn Production (điểm A+ trên SSL Labs), kỹ sư hệ thống cần nắm thêm 3 cơ chế sau:',
        ],
        bullets: [
          '**HSTS (`Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`):** Chống tấn công hạ cấp SSL Stripping bằng cách lưu chính sách ép dùng HTTPS ngay trong trình duyệt. Với cờ `preload`, tên miền có thể đăng ký vào danh sách HSTS Preload cứng bên trong mã nguồn Chrome/Firefox/Edge để bảo vệ ngay cả ở **lần truy cập đầu tiên**.',
          '**Redirect 301/308 từ cổng 80 sang cổng 443:** Luôn giữ cổng `80` mở chỉ để chuyển hướng vĩnh viễn sang `https://`, tuyệt đối không phục vụ trang đăng nhập hay API trên cổng 80.',
          '**OCSP Stapling:** Thay vì bắt trình duyệt tự gọi tới máy chủ CA để hỏi *"Chứng chỉ này có bị thu hồi sớm không?"* (vừa chậm vừa lộ lịch sử duyệt web), chính Web Server sẽ tự lấy giấy xác nhận trạng thái có chữ ký của CA định kỳ rồi đính kèm ("ghim") luôn vào gói bắt tay TLS!',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Quên gia hạn chứng chỉ HTTPS (Certificate Expiration Outage)',
        scenario:
          'Chứng chỉ SSL của website hoặc API Gateway hết hạn vào 00:00 Chủ nhật vì team cài thủ công và quên gia hạn.',
        impact:
          'Toàn bộ trình duyệt khách hàng dựng màn hình đỏ **"Kết nối của bạn không phải là kết nối riêng tư"** (`ERR_CERT_DATE_INVALID`), còn các app mobile và microservice gọi API lập tức văng lỗi `CERT_HAS_EXPIRED` — lượng truy cập và doanh thu sụt về 0% ngay lập tức!',
        mitigation:
          'Tự động hóa 100% việc cấp/gia hạn chứng chỉ bằng giao thức ACME (Let\'s Encrypt + Certbot, Caddy, cert-manager trên Kubernetes hoặc AWS ACM/Cloudflare). Cài thêm cảnh báo giám sát (Prometheus/UptimeRobot) báo động khi chứng chỉ còn dưới 21 ngày.',
      },
      {
        title: 'Thiếu Intermediate Certificate (Lỗi trình duyệt vào được nhưng Node.js / Mobile App chết!)',
        scenario:
          'Admin cấu hình Nginx chỉ trỏ tới file `cert.pem` (Leaf Cert) mà quên dùng `fullchain.pem` (gồm cả Leaf + Intermediate CA).',
        impact:
          'Chrome trên máy tính có cơ chế AIA Fetching tự tải bù Intermediate nên dev test thấy "vẫn chạy", nhưng khi lên production toàn bộ app Android cũ, `curl.exe`, Java và Node.js báo lỗi `UNABLE_TO_VERIFY_LEAF_SIGNATURE`!',
        mitigation:
          'Luôn cấu hình `ssl_certificate` trỏ tới file **Full Chain (`fullchain.pem`)** và kiểm tra bằng `curl.exe -v` hoặc SSL Labs sau mỗi lần deploy.',
      },
      {
        title: 'TLS Termination ở Load Balancer — Đường truyền nội bộ phía sau có mã hóa không?',
        scenario:
          'Cloudflare hoặc Nginx Load Balancer giải mã HTTPS ở lớp ngoài cùng, sau đó chuyển tiếp HTTP thường (`http://10.0.1.5:3000`) tới các server backend phía sau.',
        impact:
          'Giảm đáng kể tải CPU mã hóa cho backend và giúp WAF/LB đọc được HTTP headers để định tuyến. Tuy nhiên nếu mạng nội bộ bị xâm nhập (hoặc hệ thống chịu chuẩn ngân hàng PCI-DSS / Zero Trust), dữ liệu giữa LB và Backend có thể bị nghe lén.',
        mitigation:
          'Với ứng dụng web phổ thông: đặt backend trong VPC Private Subnet cô lập chặt chẽ. Với ngân hàng/fintech: bật mã hóa End-to-End (Re-encryption) hoặc mTLS (Mutual TLS — hai chiều) giữa các microservice.',
      },
      {
        title: 'Sai ngày giờ hệ thống (Clock Skew) làm toàn bộ web HTTPS bị lỗi đỏ',
        scenario:
          'Máy tính người dùng hết pin CMOS nên đồng hồ Windows bị lùi về năm 2019 hoặc nhảy sang năm 2030.',
        impact:
          'Mọi chứng chỉ số đều có trường `Not Before` và `Not After`. Khi đồng hồ máy khách nằm ngoài khoảng này, trình duyệt báo lỗi chứng chỉ hết hạn/chưa có hiệu lực trên TẤT CẢ các trang web lớn như Google, Facebook!',
        mitigation:
          'Hướng dẫn người dùng bật đồng bộ giờ tự động qua NTP (`Set time automatically` trên Windows). Trên server production luôn bật `chrony` hoặc `systemd-timesyncd`.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Khi nhìn thấy ổ khóa HTTPS trên thanh địa chỉ',
        junior: 'Nghĩ "trang web này có ổ khóa HTTPS nghĩa là 100% chính chủ, an toàn, không phải trang lừa đảo".',
        senior:
          'Hiểu rõ **kẻ lừa đảo cũng xin được chứng chỉ Let\'s Encrypt miễn phí trong 2 phút** cho tên miền giả như `vietcombank-xacthuc.xyz`. Ổ khóa chỉ chứng minh đường truyền tới đúng tên miền đó được mã hóa — vẫn phải soi kỹ **tên miền gốc**!',
      },
      {
        topic: 'Khi gọi API nội bộ gặp lỗi SSL trong Node.js / Python',
        junior: 'Copy mẹo trên mạng đặt `NODE_TLS_REJECT_UNAUTHORIZED=0` hoặc `verify=False` rồi để nguyên đem lên production!',
        senior:
          'Tuyệt đối KHÔNG tắt xác thực chứng chỉ trên production (làm vô hiệu hóa hoàn toàn chống MITM). Thay vào đó, tìm đúng nguyên nhân (thiếu `fullchain.pem`, chứng chỉ hết hạn, hay cần nạp Internal CA vào `NODE_EXTRA_CA_CERTS`).',
      },
      {
        topic: 'Quản lý chứng chỉ SSL cho hệ thống nhiều tên miền',
        junior: 'Mua chứng chỉ thủ công từng năm, ghi lịch nhắc trên Google Calendar rồi đăng nhập SSH thay file bằng tay.',
        senior:
          'Tự động hóa 100% bằng ACME (Certbot / cert-manager / AWS ACM) có gia hạn tự động trước 30 ngày, đi kèm monitoring cảnh báo sớm và kiểm tra định kỳ HSTS/TLS 1.3.',
      },
      {
        topic: 'Phục vụ nhiều website HTTPS trên cùng 1 địa chỉ IP',
        junior: 'Nghĩ mỗi website HTTPS phải tốn 1 địa chỉ IPv4 riêng biệt.',
        senior:
          'Nắm rõ cơ chế **SNI (Server Name Indication)** cho phép 1 Load Balancer / CDN duy nhất phục vụ hàng nghìn tên miền HTTPS khác nhau trên cùng 1 địa chỉ IP.',
      },
    ],
    myths: [
      {
        myth: 'Chứng chỉ HTTPS rất đắt tiền, dự án nhỏ hay sinh viên không thể có ổ khóa HTTPS.',
        truth:
          'Từ năm 2016, tổ chức phi lợi nhuận **Let\'s Encrypt** (cùng Cloudflare, Vercel, Netlify) cấp chứng chỉ HTTPS chuẩn tin cậy hoàn toàn **miễn phí** và tự động gia hạn — hiện đang bảo vệ hơn 60% website toàn cầu.',
      },
      {
        myth: 'Bật HTTPS sẽ làm website chậm đi rất nhiều vì CPU phải mã hóa.',
        truth:
          'Đó là chuyện của 20 năm trước! Ngày nay CPU đều có phần cứng tăng tốc `AES-NI`, TLS 1.3 chỉ tốn 1 RTT (hoặc 0-RTT), và **HTTP/2 + HTTP/3 chỉ chạy trên HTTPS** — nên thực tế bật HTTPS còn giúp website tải NHANH hơn HTTP thường!',
      },
      {
        myth: 'Nếu 1 năm sau hacker trộm được Private Key của server, chúng có thể giải mã toàn bộ gói tin HTTPS đã nghe lén từ năm ngoái.',
        truth:
          'Sai với TLS 1.3! Nhờ cơ chế bắt buộc **Perfect Forward Secrecy (PFS)** bằng `ECDHE`, khóa phiên được tạo ngẫu nhiên riêng cho từng kết nối rồi xóa sạch trong RAM ngay khi kết thúc — Private Key chỉ dùng để ký xác thực chứ không giải mã được traffic quá khứ.',
      },
      {
        myth: 'Dùng HTTPS thì nhà mạng (ISP) hay công ty sẽ không biết mình vào trang web nào.',
        truth:
          'HTTPS che giấu hoàn toàn đường dẫn chi tiết (`/bai-viet-bi-mat`), dữ liệu gửi lên và nội dung đọc về, nhưng **tên miền gốc** (ví dụ `facebook.com`) vẫn có thể bị thấy qua truy vấn DNS thường và trường `SNI` trong gói `ClientHello` (trừ khi bật thêm DNS-over-HTTPS và ECH — Encrypted Client Hello).',
      },
    ],
    references: [
      { label: 'RFC 8446 — The Transport Layer Security (TLS) Protocol Version 1.3', url: 'https://datatracker.ietf.org/doc/html/rfc8446' },
      { label: 'Let\'s Encrypt — How It Works (ACME Protocol)', url: 'https://letsencrypt.org/how-it-works/' },
      { label: 'MDN — Strict-Transport-Security (HSTS)', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Strict-Transport-Security' },
      { label: 'Cloudflare Learning Center — What happens in a TLS handshake?', url: 'https://www.cloudflare.com/learning/ssl/what-happens-in-a-tls-handshake/' },
    ],
  },
  realWorld: [
    {
      app: 'Ngân hàng Vietcombank & Wi-Fi công cộng',
      tag: 'Bảo vệ thực chiến',
      title: 'Vì sao đăng nhập Internet Banking ở quán cà phê vẫn an toàn nhờ HTTPS?',
      story:
        'Dù chủ quán cà phê hoặc kẻ xấu kiểm soát toàn bộ router Wi-Fi, họ không thể đọc mật khẩu hay mã OTP của bạn vì đường hầm `TLS 1.3` mã hóa đầu cuối từ trình duyệt máy bạn tới thẳng máy chủ `vietcombank.com.vn`. Nếu kẻ xấu dựng máy chủ giả mạo đứng giữa (MITM), họ không thể có Private Key khớp với chứng chỉ DigiCert hợp lệ — Chrome lập tức chặn đứng bằng màn hình cảnh báo đỏ `NET::ERR_CERT_AUTHORITY_INVALID`!',
      takeaway: 'Tuyệt đối không bao giờ bấm "Nâng cao → Tiếp tục truy cập (không an toàn)" khi gặp cảnh báo chứng chỉ đỏ trên mạng công cộng!',
    },
    {
      app: 'Microsoft Teams (2020) & Spotify (2020)',
      tag: 'Sự cố hết hạn SSL',
      title: 'Quên gia hạn đúng 1 chứng chỉ SSL khiến hàng chục triệu người dùng mất kết nối toàn cầu',
      story:
        'Tháng 2/2020, toàn bộ dịch vụ Microsoft Teams bất ngờ tê liệt trên toàn cầu suốt gần 3 giờ chỉ vì **một chứng chỉ xác thực nội bộ hết hạn** mà hệ thống không tự động gia hạn kịp. Vài tháng sau, Spotify cũng gặp sự cố tương tự khiến hàng triệu người nghe nhạc trên web và mobile báo lỗi kết nối trong hơn 1 giờ. Kể cả những tập đoàn công nghệ lớn nhất thế giới vẫn bị hạ gục nếu thiếu tự động hóa ACME và giám sát hạn chứng chỉ.',
      takeaway: 'Chứng chỉ SSL là "quả bom hẹn giờ" có ngày nổ chính xác tới từng giây — bắt buộc tự động gia hạn và gắn cảnh báo trước tối thiểu 21 ngày.',
    },
    {
      app: 'Cloudflare Universal SSL',
      tag: 'SNI quy mô lớn',
      title: 'Phục vụ HTTPS cho hàng triệu website trên cùng tập IP nhờ SNI và tự động hóa',
      story:
        'Trước năm 2014, việc triển khai HTTPS đòi hỏi mua địa chỉ IPv4 riêng rất tốn kém. Khi tiện ích `SNI` được mọi trình duyệt hỗ trợ, Cloudflare tung ra Universal SSL miễn phí: khi trình duyệt gửi `ClientHello` kèm `SNI: shopee.vn` hay `SNI: tinhte.vn` tới cùng 1 máy chủ biên ở Việt Nam, máy chủ đọc SNI trong chưa đầy 1 mili-giây, chọn đúng chứng chỉ tương ứng và hoàn tất bắt tay `TLS 1.3` chỉ trong ~15 ms!',
      takeaway: 'SNI là mảnh ghép hạ tầng giúp phổ cập HTTPS miễn phí cho toàn bộ Internet hiện đại.',
    },
  ],
  lab: {
    summary:
      'Thử nghiệm mô phỏng tấn công MITM Wi-Fi giả mạo trong **TLS 1.3 Simulator** phía trên, sau đó dùng `curl.exe -v` trên Windows PowerShell và Chrome để tự tay mổ xẻ bắt tay TLS 1.3, chuỗi CA và header HSTS của website thật.',
    tools: ['TLS 1.3 Simulator', 'Windows PowerShell', 'curl.exe', 'Chrome'],
    steps: [
      {
        title: 'Bước 1: Chạy mô phỏng TLS 1.3 bình thường vs tấn công Wi-Fi giả mạo (MITM)',
        instruction:
          'Trên **TLS 1.3 Simulator** ở đầu trang, bấm **Chạy hết** để xem bắt tay 1-RTT thành công. Sau đó bật công tắc **"Giả lập Wi-Fi giả mạo (MITM)"** và chạy lại để quan sát trình duyệt phát hiện chứng chỉ tự ký giả mạo và ngắt kết nối ngay lập tức.',
        tip: 'Chú ý bước kiểm tra chữ ký CA: kẻ tấn công có thể chặn gói tin nhưng không bao giờ làm giả được chữ ký của Root CA.',
      },
      {
        title: 'Bước 2: Soi trực tiếp bắt tay TLS 1.3 và thông tin Chứng chỉ bằng curl.exe -v',
        instruction:
          'Mở Windows PowerShell và chạy lệnh `curl.exe -v -I` tới một website HTTPS thật để xem phiên bản TLS, thuật toán mã hóa (`TLS_AES_256_GCM_SHA384`), ngày hết hạn (`expire date`) và tổ chức cấp (`issuer`).',
        command: 'curl.exe -v -I https://vietcombank.com.vn',
        expectedOutput: `* Connected to vietcombank.com.vn (103.x.x.x) port 443
* TLSv1.3 (OUT), TLS handshake, Client hello (1):
* TLSv1.3 (IN), TLS handshake, Server hello (2):
* TLSv1.3 (IN), TLS handshake, Certificate (11):
* SSL connection using TLSv1.3 / TLS_AES_256_GCM_SHA384
* Server certificate:
*  subject: CN=vietcombank.com.vn
*  expire date: Dec 31 23:59:59 2026 GMT
*  issuer: C=US; O=DigiCert Inc; CN=DigiCert Global G2 TLS RSA SHA256 2020 CA1
*  SSL certificate verify ok.
HTTP/2 200`,
        tip: 'Trên Windows PowerShell luôn gõ `curl.exe` (có đuôi `.exe`), vì gõ `curl` không thôi sẽ gọi nhầm lệnh `Invoke-WebRequest` của PowerShell!',
      },
      {
        title: 'Bước 3: Kiểm tra chuyển hướng HTTP → HTTPS và header HSTS',
        instruction:
          'Thử gọi bằng `http://` thường tới một trang lớn (như `http://github.com`) để thấy server trả mã `301 Moved Permanently` đẩy sang `https://`, sau đó gọi `https://github.com` để kiểm tra header `strict-transport-security`.',
        command: 'curl.exe -s -I https://github.com',
        expectedOutput: `HTTP/2 200
server: github.com
content-type: text/html; charset=utf-8
strict-transport-security: max-age=31536000; includeSubdomains; preload`,
        tip: '`max-age=31536000` nghĩa là 31.536.000 giây = đúng 365 ngày (1 năm).',
      },
      {
        title: 'Bước 4: Thử gọi trang chứng chỉ hết hạn của BadSSL để thấy TLS bảo vệ bạn ra sao',
        instruction:
          'Dự án `badssl.com` cung cấp các trang thử nghiệm lỗi chứng chỉ thật. Chạy `curl.exe` tới `https://expired.badssl.com` để tận mắt thấy `curl.exe` từ chối kết nối thay vì gửi dữ liệu qua chứng chỉ hết hạn.',
        command: 'curl.exe -I https://expired.badssl.com',
        expectedOutput: `curl: (60) SSL certificate problem: certificate has expired
More details here: https://curl.se/docs/sslcerts.html
curl failed to verify the legitimacy of the server and therefore could not establish a secure connection to it.`,
        tip: 'Mã lỗi `(60)` của curl là dấu hiệu kinh điển của lỗi xác thực chứng chỉ SSL (hết hạn, sai tên miền, hoặc thiếu Intermediate CA).',
      },
      {
        title: 'Bước 5: Xem chuỗi tin cậy 3 tầng trực quan trong trình duyệt Chrome',
        instruction:
          'Mở `https://github.com` trên Chrome → bấm biểu tượng cài đặt bên trái thanh địa chỉ → chọn **Connection is secure** → **Certificate is valid** → chuyển sang tab **Details** để xem cây 3 tầng: Root CA → Intermediate CA → `github.com`.',
      },
    ],
    reflectionQuestions: [
      'Tại sao TLS không dùng mã hóa bất đối xứng cho toàn bộ file video 1 GB mà chỉ dùng nó đúng lúc bắt tay ban đầu?',
      'Nếu một trang lừa đảo có ổ khóa HTTPS hợp lệ cho tên miền `vcb-quatang.com`, ổ khóa đó chứng minh điều gì và KHÔNG chứng minh điều gì?',
      'Chuyện gì xảy ra nếu admin quên gộp Intermediate Certificate vào cấu hình Nginx — vì sao Chrome đôi khi vẫn vào được nhưng app mobile/Node.js lại báo lỗi?',
      'Khi bạn gõ `vietcombank.com.vn` lần đầu tiên không có `https://`, cơ chế nào giúp ngăn chặn tấn công SSL Stripping ngay từ lần truy cập đầu tiên đó?',
    ],
  },
  quiz: [
    {
      id: 'm2-06-q1',
      kind: 'single',
      prompt: 'Tại sao `TLS` kết hợp cả mã hóa bất đối xứng và mã hóa đối xứng thay vì chỉ dùng 1 loại?',
      options: [
        'Vì mã hóa bất đối xứng chỉ xử lý được văn bản HTTP Headers, còn mã hóa đối xứng dùng riêng cho phần Body',
        'Dùng bất đối xứng để xác thực và trao khóa phiên lúc bắt tay, rồi dùng đối xứng AES để mã hóa nhanh',
        'Vì trình duyệt hiện đại chỉ hỗ trợ mã hóa đối xứng trên HTTP/2, còn bất đối xứng giữ lại để tương thích cũ',
        'Để tăng gấp đôi số vòng tính toán trên đường truyền nhằm ngăn chặn các cuộc tấn công quét cổng tự động',
      ],
      correctIndex: 1,
      explanation:
        'Mã hóa bất đối xứng rất tốn CPU nhưng giải được bài toán trao đổi khóa & xác thực qua mạng mở; kết hợp với AES-GCM đối xứng cho ta vừa độ an toàn tối đa vừa tốc độ truyền hàng GB/giây.',
    },
    {
      id: 'm2-06-q2',
      kind: 'single',
      prompt: 'Trong hệ thống HTTPS, tổ chức `CA` (Certificate Authority như DigiCert, Let\'s Encrypt) có vai trò cốt lõi là gì?',
      options: [
        'Lưu trữ bản sao khóa bí mật của mọi website để giải mã lưu lượng khi người dùng quên mật khẩu đăng nhập',
        'Xác minh quyền sở hữu tên miền và ký số chứng chỉ để trình duyệt tin cậy máy chủ đích là thật',
        'Cấp phát dải địa chỉ IPv4 công cộng và phân giải bản ghi tên miền thay thế trực tiếp cho hệ thống DNS',
        'Đứng làm máy chủ trung gian chuyển tiếp toàn bộ gói tin HTTPS giữa trình duyệt và máy chủ gốc website',
      ],
      correctIndex: 1,
      explanation:
        'Trình duyệt và hệ điều hành chứa sẵn danh sách Root CA tin cậy. Nhờ chữ ký mật mã từ CA, trình duyệt xác minh được chứng chỉ server không bị kẻ tấn công tự chế.',
    },
    {
      id: 'm2-06-q3',
      kind: 'incident',
      context:
        'Bạn đang dùng Wi-Fi miễn phí ở sân bay và truy cập trang ngân hàng, bỗng Chrome hiện màn hình cảnh báo đỏ `NET::ERR_CERT_AUTHORITY_INVALID`.',
      prompt: 'Hành động an toàn duy nhất bạn nên làm trong tình huống này là gì?',
      options: [
        'Bấm "Nâng cao → Tiếp tục truy cập" vì lỗi này chỉ xuất hiện tạm thời do Wi-Fi sân bay dùng DNS quốc tế',
        'Đóng ngay tab và không đăng nhập, vì mạng có thể đang chặn cổng hoặc có kẻ giả mạo MITM',
        'Chuyển thanh địa chỉ sang `http://` để bỏ qua bước kiểm tra chứng chỉ rồi đăng nhập chuyển tiền nhanh',
        'Xóa sạch Cookie cùng lịch sử duyệt web trong Chrome rồi tải lại trang để trình duyệt cấp lại ổ khóa',
      ],
      correctIndex: 1,
      explanation:
        'Cảnh báo chứng chỉ không hợp lệ cho thấy đầu bên kia KHÔNG chứng minh được mình là ngân hàng thật. Bấm bỏ qua hoặc hạ xuống HTTP sẽ dâng thẳng mật khẩu cho kẻ đứng giữa (MITM).',
    },
    {
      id: 'm2-06-q4',
      kind: 'single',
      prompt: 'Header `Strict-Transport-Security` (`HSTS`) giúp ngăn chặn kiểu tấn công nào?',
      options: [
        'Tấn công SQL Injection chèn mã độc qua các tham số Query String vào cơ sở dữ liệu phía Backend',
        'Hạ cấp kết nối SSL Stripping, ép trình duyệt tự nâng cấp mọi truy cập sang `https://`',
        'Tấn công Cross-Site Scripting (XSS) đọc trộm Session Cookie không gắn cờ `HttpOnly` trên trang',
        'Tấn công từ chối dịch vụ DDoS bằng cách giới hạn số kết nối TCP đồng thời tới cổng 443 server',
      ],
      correctIndex: 1,
      explanation:
        '`HSTS` lưu quy tắc trong trình duyệt buộc mọi truy cập vào tên miền đó phải tự động nâng cấp sang `https://` trước khi gửi gói tin ra mạng, triệt tiêu hoàn toàn SSL Stripping.',
    },
    {
      id: 'm2-06-q5',
      kind: 'single',
      prompt: 'So với TLS 1.2 (2 RTT), quá trình bắt tay chuẩn đầy đủ của `TLS 1.3` rút gọn xuống còn bao nhiêu `RTT`?',
      options: [
        '3 RTT để trao đổi đủ chuỗi chứng chỉ CA',
        '2 RTT giống TLS 1.2 nhưng nhẹ CPU hơn',
        '1 RTT cho bắt tay đầy đủ',
        '0 RTT cho mọi kết nối lần đầu tiên',
      ],
      correctIndex: 2,
      explanation:
        'TLS 1.3 gửi sẵn `KeyShare` ngay trong gói `ClientHello` đầu tiên nên cả hai bên thiết lập xong khóa mã hóa chỉ trong đúng 1 RTT (và hỗ trợ 0-RTT khi nối lại phiên cũ).',
    },
    {
      id: 'm2-06-q6',
      kind: 'incident',
      context:
        'Backend Node.js của công ty bạn gọi API đối tác thanh toán và bất ngờ văng lỗi `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, dù mở URL API đó trên Chrome máy tính vẫn thấy ổ khóa xanh bình thường. Một đồng nghiệp đề xuất thêm `NODE_TLS_REJECT_UNAUTHORIZED=0` cho nhanh.',
      prompt: 'Nhận định và cách xử lý chuẩn Senior nhất là gì?',
      options: [
        'Bật `NODE_TLS_REJECT_UNAUTHORIZED=0` trên production vì URL đã chạy `https://` nên dữ liệu vẫn mã hóa',
        'Không tắt xác thực SSL; kiểm tra thiếu Intermediate CA và yêu cầu đối tác gửi đủ `fullchain.pem`',
        'Chuyển endpoint thanh toán sang gọi trực tiếp bằng địa chỉ IPv4 để tránh lỗi khớp tên miền chứng chỉ',
        'Yêu cầu đối tác hạ giao thức từ TLS 1.3 xuống TLS 1.1 để tương thích tốt hơn với phiên bản Node.js cũ',
      ],
      correctIndex: 1,
      explanation:
        'Tắt xác thực SSL trên hệ thống thanh toán là lỗ hổng nghiêm trọng cho phép tấn công MITM đánh cắp toàn bộ giao dịch. Lỗi "Chrome chạy được, Node/curl lỗi" là triệu chứng kinh điển của việc server đối tác cấu hình thiếu Intermediate Certificate.',
    },
  ],
  interview: [
    {
      question: 'Giải thích khái niệm Perfect Forward Secrecy (PFS) trong TLS 1.3 và vì sao nó cực kỳ quan trọng?',
      answer:
        'PFS đảm bảo rằng mỗi phiên kết nối TLS dùng một khóa phiên tạm thời riêng biệt (sinh bằng thuật toán trao đổi khóa tạm `ECDHE`) rồi hủy sạch khỏi RAM ngay sau khi kết nối đóng. Private Key của chứng chỉ chỉ dùng để ký xác thực danh tính chứ không dùng để mã hóa khóa phiên như RSA cũ. Do đó, ngay cả khi 1 năm sau hacker trộm được Private Key của server, chúng vẫn KHÔNG thể giải mã các gói tin đã nghe lén và ghi lại từ trước đó (chống chiến thuật "Harvest Now, Decrypt Later").',
    },
    {
      question: 'Chuỗi tin cậy (Chain of Trust) hoạt động thế nào và tại sao cần có Intermediate CA ở giữa thay vì để Root CA ký trực tiếp mọi website?',
      answer:
        'Trình duyệt chứa sẵn danh sách Root CA tin cậy. Root CA ký cho Intermediate CA, và Intermediate CA mới ký cho chứng chỉ website (Leaf Cert). Khi bắt tay TLS, server gửi cả Leaf + Intermediate để trình duyệt lần ngược chữ ký lên tận Root CA trong máy. Tách Intermediate CA giúp giữ Private Key của Root CA an toàn tuyệt đối trong két ngoại tuyến (offline HSM): nếu 1 Intermediate bị lộ, chỉ cần thu hồi Intermediate đó mà không làm sụp đổ niềm tin vào Root CA đang cài trên hàng tỷ thiết bị.',
    },
    {
      question: 'Chế độ 0-RTT (Early Data) trong TLS 1.3 giúp tăng tốc thế nào và ẩn chứa rủi ro bảo mật gì?',
      answer:
        'Khi client kết nối lại với server đã từng bắt tay trước đó, client có thể tái sử dụng khóa phiên (PSK) để gửi luôn HTTP Request ngay trong gói `ClientHello` đầu tiên — tốn đúng 0 RTT chờ TLS! Tuy nhiên, dữ liệu 0-RTT **không chống được Replay Attack** (kẻ đứng giữa có thể copy gói tin mã hóa đó và gửi lặp lại lên server). Vì vậy chuẩn khuyến nghị chỉ cho phép 0-RTT với các request an toàn, idempotent như `GET`, tuyệt đối không dùng cho `POST /transfer` hay thanh toán.',
    },
  ],
  deliverable: {
    title: 'Viết hướng dẫn ngắn giải thích cho người thân: "Ổ khóa HTTPS có bảo vệ khỏi web lừa đảo không?"',
    brief:
      'Một người thân của bạn nhận được tin nhắn SMS kèm đường link `https://vietcombank-hoan-tien.xyz` và bảo: *"Trang này có biểu tượng ổ khóa bảo mật HTTPS trên Chrome nên chắc chắn là web thật của ngân hàng!"*. Hãy viết một bản giải thích dễ hiểu (6–8 dòng) giúp họ hiểu đúng: ổ khóa HTTPS chứng minh điều gì, KHÔNG chứng minh điều gì, vì sao kẻ xấu vẫn có ổ khóa, và quy tắc 2 bước tự kiểm tra web thật/giả.',
    rubric: [
      '30% Giải thích chính xác: ổ khóa HTTPS chỉ chứng minh đường truyền giữa điện thoại và đúng tên miền trên thanh URL được mã hóa kín',
      '30% Chỉ rõ: kẻ lừa đảo hoàn toàn có thể mua tên miền giả và xin chứng chỉ Let\'s Encrypt miễn phí hợp lệ chỉ trong vài phút',
      '25% Đưa ra quy tắc kiểm tra đúng: đọc kỹ phần tên miền gốc ngay trước dấu `/` đầu tiên (`vietcombank.com.vn` khác hoàn toàn `vietcombank-hoan-tien.xyz`)',
      '15% Diễn đạt ấm áp, dễ hiểu với người không rành kỹ thuật',
    ],
    sampleSolution:
      '- **Ổ khóa HTTPS chỉ chứng minh 1 điều:** Đoạn đường truyền từ điện thoại của bạn tới đúng địa chỉ đang hiện trên thanh URL được mã hóa kín để không ai ngồi cùng Wi-Fi nghe lén được mật khẩu.\n- **Ổ khóa KHÔNG chứng minh chủ trang web là người tốt hay là ngân hàng thật!** Hãy tưởng tượng bạn đang gửi thư trong phong bì niêm phong kín (HTTPS), nhưng lại gửi thẳng tới địa chỉ nhà của kẻ lừa đảo.\n- **Vì sao web lừa đảo vẫn có ổ khóa xanh?** Chứng chỉ HTTPS ngày nay được cấp miễn phí và tự động (như Let\'s Encrypt). Kẻ xấu chỉ cần bỏ ra vài chục nghìn mua tên miền giả `vietcombank-hoan-tien.xyz` rồi bấm xin chứng chỉ là sau 2 phút có ổ khóa y như thật.\n- **Quy tắc 2 bước kiểm tra thật/giả:**\n  1. Luôn đọc kỹ phần **tên miền chính ngay trước dấu `/` đầu tiên**: ngân hàng thật là `vietcombank.com.vn`, còn `vietcombank-hoan-tien.xyz` chắc chắn là giả mạo.\n  2. Tuyệt đối không đăng nhập ngân hàng qua link gửi trong SMS/Zalo lạ — hãy tự mở ứng dụng chính chủ hoặc tự gõ địa chỉ quen thuộc!',
  },
  viva: [
    {
      role: 'Tech Lead',
      question:
        'Giả sử team bạn sắp triển khai một dịch vụ API mới và đang phân vân giữa chấm dứt TLS tại Nginx Load Balancer (rồi gọi HTTP nội bộ) hay chạy HTTPS/mTLS xuyên suốt tới từng microservice. Bạn chọn phương án nào và đánh đổi ra sao?',
      expectedPoints:
        'Phân tích đánh đổi rõ ràng: TLS Termination ở Load Balancer giúp giảm tải CPU mã hóa cho app server, tập trung quản lý chứng chỉ 1 nơi và dễ inspect traffic (WAF/rate limit); phù hợp nếu mạng nội bộ nằm trong VPC Private được cô lập chặt. Ngược lại, với hệ thống ngân hàng/fintech (chuẩn PCI-DSS) hoặc kiến trúc Zero Trust đa vùng, cần re-encrypt hoặc bật mTLS (service mesh như Istio/Linkerd) để vừa mã hóa nội bộ vừa xác thực danh tính hai chiều giữa các service.',
    },
    {
      role: 'Security Lead',
      question:
        'Nếu 1 địa chỉ IP duy nhất trên Cloudflare phục vụ tới 500 website khác nhau, làm sao Cloudflare biết gửi đúng chứng chỉ HTTPS của `shopee.vn` chứ không gửi nhầm chứng chỉ của `tiki.vn` khi HTTP Header `Host` lúc bắt tay TLS vẫn chưa được gửi?',
      expectedPoints:
        'Nhờ tiện ích **SNI (Server Name Indication)**: trình duyệt gửi tên miền `shopee.vn` ở dạng rõ ngay trong gói `ClientHello` đầu tiên của bắt tay TLS, giúp Cloudflare chọn đúng chứng chỉ số tương ứng trước khi mã hóa HTTP. Bổ sung điểm cộng: vì SNI truyền dạng rõ nên ISP vẫn thấy tên miền gốc, và chuẩn mới **ECH (Encrypted Client Hello)** đang được triển khai để mã hóa luôn cả SNI.',
    },
    {
      role: 'SRE / Vận hành',
      question:
        'Làm thế nào để ngăn chặn triệt để sự cố sập toàn bộ hệ thống trên production do quên gia hạn chứng chỉ SSL?',
      expectedPoints:
        'Tự động hóa 100% vòng đời cấp và gia hạn chứng chỉ bằng ACME (Certbot, Caddy, cert-manager trên Kubernetes, AWS ACM hoặc Cloudflare), thiết lập tự động gia hạn trước hạn 30 ngày (như Let\'s Encrypt gia hạn ở ngày 60/90), đồng thời cài monitoring chủ động (blackbox_exporter / synthetic check) kiểm tra trực tiếp cổng 443 mỗi ngày và bắn cảnh báo PagerDuty/Slack khi hạn chứng chỉ còn dưới 21 ngày.',
    },
  ],
};
