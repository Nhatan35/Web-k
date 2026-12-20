import type { Lesson } from '../../types';

export const m2_06_https_tls: Lesson = {
  slug: 'm2-06-https-tls',
  module: 2,
  order: 6,
  code: '2.6',
  title: 'HTTPS & TLS 1.3',
  subtitle: 'Hiểu trọn vẹn cách ổ khóa HTTPS bảo vệ mật khẩu của bạn giữa quán Wi-Fi công cộng bằng mã hóa đối xứng, bất đối xứng và Chứng chỉ CA.',
  minutes: 16,
  level: 'advanced',
  simulator: 'tls-handshake',
  outcomes: [
    'Phân biệt mã hóa đối xứng (nhanh — AES) và mã hóa bất đối xứng (chậm — dùng để trao khóa & ký số)',
    'Giải thích chuỗi tin cậy (Chain of Trust) từ Root CA trong trình duyệt tới chứng chỉ của website',
    'Nắm bắt tay TLS 1.3 (1-RTT), vai trò của SNI và header HSTS',
    'Biết kiểm tra chứng chỉ số của website thật bằng Chrome và curl.exe -v',
  ],
  nodes: [
    { id: 'browser', kind: 'browser', label: 'Trình duyệt', sublabel: 'Chứa sẵn Root CA', x: 140, y: 230 },
    { id: 'wifi', kind: 'attacker', label: 'Wi-Fi Quán Cà Phê', sublabel: 'Nghe lén / Giả mạo?', x: 500, y: 115 },
    { id: 'bank', kind: 'server', label: 'Vietcombank', sublabel: 'Chứng chỉ DigiCert', x: 850, y: 230 },
  ],
  edges: [
    { from: 'browser', to: 'wifi', label: 'Sóng Wi-Fi' },
    { from: 'wifi', to: 'bank', label: 'Internet' },
    { from: 'browser', to: 'bank', label: 'Đường hầm mã hóa TLS 1.3' },
  ],
  steps: [
    {
      title: 'Vấn đề: HTTP thường giống như hét mật khẩu giữa quán cà phê!',
      shortTitle: 'Vấn đề HTTP',
      phase: 'problem',
      body: 'Khi dùng `http://` không mã hóa, toàn bộ mật khẩu, cookie, số thẻ đi qua Wi-Fi quán cà phê dưới dạng chữ trần. Bất kỳ ai cầm router Wi-Fi đều có thể đọc trộm (Eavesdropping) hoặc chèn quảng cáo/sửa dữ liệu (MITM).',
      visibleNodes: ['browser', 'wifi', 'bank'],
      highlight: ['wifi'],
      packets: [
        { from: 'browser', to: 'wifi', type: 'error', label: 'pass=MatKhau123 (Lộ trần!)' },
        { from: 'wifi', to: 'bank', type: 'error', label: 'Đọc trộm xong chuyển tiếp' },
      ],
      metrics: { 'Bảo mật HTTP': '0% (Chữ trần)', 'Nguy cơ': 'Nghe lén & giả mạo' },
    },
    {
      title: 'Giải pháp: TLS 1.3 kết hợp 2 loại mã hóa (Nhanh + An toàn)',
      shortTitle: '2 loại mã hóa',
      phase: 'setup',
      body: '**Mã hóa bất đối xứng** (Khóa công khai + Khóa bí mật) giúp hai người chưa từng gặp nhau trao đổi khóa an toàn, nhưng chạy rất chậm. Do đó `TLS` chỉ dùng nó **lúc bắt tay ban đầu** để tạo ra 1 **khóa đối xứng (AES-256)** siêu nhanh cho toàn bộ cuộc trò chuyện sau đó!',
      visibleNodes: ['browser', 'bank'],
      packets: [
        { from: 'browser', to: 'bank', type: 'syn', label: 'Bất đối xứng: Thỏa thuận khóa phiên' },
        { from: 'bank', to: 'browser', type: 'response', label: 'Đối xứng AES: Mã hóa siêu nhanh!' },
      ],
      metrics: { 'Bắt tay': 'ECDHE (1 RTT)', 'Truyền dữ liệu': 'AES-256-GCM' },
    },
    {
      title: 'Bước 1 — ClientHello + SNI + KeyShare',
      shortTitle: '1. ClientHello',
      phase: 'solution',
      body: 'Trình duyệt gửi `ClientHello` báo phiên bản TLS 1.3, tên miền cần kết nối qua `SNI` (`vietcombank.com.vn`), và gửi sẵn nửa khóa trao đổi (`KeyShare`) để tiết kiệm 1 vòng RTT so với TLS 1.2 cũ.',
      visibleNodes: ['browser', 'bank'],
      highlight: ['browser'],
      packets: [{ from: 'browser', to: 'bank', type: 'syn', label: 'ClientHello + SNI + KeyShare' }],
      metrics: { 'TLS 1.2 cũ': '2 RTT', 'TLS 1.3 mới': 'Chỉ 1 RTT ⚡' },
    },
    {
      title: 'Bước 2 — Server gửi Chứng chỉ số do CA ký & nửa khóa còn lại',
      shortTitle: '2. Chứng chỉ CA',
      phase: 'solution',
      body: 'Vietcombank gửi lại nửa khóa còn lại kèm **Chứng chỉ số (SSL/TLS Certificate)** có chữ ký của tổ chức uy tín `CA` (như DigiCert, Let\'s Encrypt). Trình duyệt đối chiếu với danh sách Root CA cài sẵn trong Windows/Chrome.',
      visibleNodes: ['browser', 'bank'],
      highlight: ['bank'],
      packets: [{ from: 'bank', to: 'browser', type: 'response', label: 'ServerHello + Cert (DigiCert CA)' }],
      metrics: { 'Xác thực': 'Chain of Trust ✓', 'Kẻ giả mạo': 'Không có Private Key!' },
    },
    {
      title: 'Bước 3 — Đường hầm mã hóa mở! Wi-Fi quán cà phê chỉ thấy rác nhị phân',
      shortTitle: '3. Mã hóa 🔒',
      phase: 'solution',
      body: 'Chứng chỉ hợp lệ! Hai bên tự tính ra cùng 1 khóa bí mật phiên mà **chưa từng gửi khóa đó qua mạng**. Từ giây phút này, kẻ ngồi ở Wi-Fi quán cà phê chỉ thấy toàn ký tự vô nghĩa `8f#a9!x...`.',
      visibleNodes: ['browser', 'wifi', 'bank'],
      packets: [
        { from: 'browser', to: 'bank', type: 'request', label: '🔒 GET /account (AES-256)' },
        { from: 'bank', to: 'browser', type: 'response', label: '🔒 200 OK (Mã hóa)' },
      ],
      metrics: { 'Nghe lén': 'Vô hiệu ✓', 'Sửa dữ liệu': 'Bị phát hiện ngay ✓' },
    },
    {
      title: 'HSTS: Không cho kẻ xấu hạ cấp xuống http:// thường',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Để chặn trò "SSL Stripping" (ép trình duyệt ở lại `http://`), server gửi header `Strict-Transport-Security` (`HSTS`) dặn Chrome: *"Từ nay về sau trong 1 năm, dù người dùng gõ http:// cũng tự động đổi sang https:// trước khi gửi gói tin!"*',
      visibleNodes: ['browser', 'bank'],
      packets: [{ from: 'bank', to: 'browser', type: 'event', label: 'HSTS: Luôn dùng HTTPS!' }],
      metrics: { 'Chứng chỉ miễn phí': "Let's Encrypt", 'Bắt buộc': 'HSTS' },
    },
  ],
  theory: {
    intro:
      'HTTPS đơn giản là **HTTP chạy bên trong một đường hầm mã hóa TLS** (Transport Layer Security — RFC 8446). Nó giải quyết trọn vẹn 3 bài toán bảo mật: **Bí mật** (không nghe lén được), **Toàn vẹn** (không sửa trộm được), và **Xác thực** (đúng là ngân hàng thật, không phải trang giả mạo).',
    beginnerAnalogy: {
      headline: 'HTTPS giống như "Hộp khóa sắt có sổ công chứng thật của Nhà nước"!',
      story:
        'Giả sử bạn ngồi quán cà phê muốn gửi mật khẩu cho ngân hàng Vietcombank qua một anh shipper không đáng tin (`Wi-Fi công cộng`):\n1. **Làm sao biết đầu bên kia đúng là Vietcombank thật?** Ngân hàng đưa ra **Giấy phép có dấu đỏ công chứng của Bộ Công Thương (`CA` — Certificate Authority)** mà trong túi bạn đã có sẵn mẫu dấu đỏ thật để soi (`Root CA` cài sẵn trong Chrome/Windows). Kẻ giả mạo không thể làm giả dấu đỏ này!\n2. **Làm sao thống nhất chìa khóa bí mật giữa chốn đông người?** Ngân hàng đưa bạn **1 chiếc ổ khóa đang mở** (Public Key — ai cầm cũng được, chỉ bấm khóa vào chứ không mở ra được!), còn **chìa khóa mở** (Private Key) ngân hàng giữ chặt trong két sắt. Bạn tự tạo 1 mã két bí mật (Session Key), bỏ vào hộp, bấm ổ khóa lại gửi qua shipper → chỉ duy nhất ngân hàng mở được hộp lấy mã bí mật đó.\n3. Từ lúc đó trở đi, hai bên dùng chung mã bí mật đó nói chuyện bằng tiếng lóng riêng — anh shipper đứng giữa nghe trọn cuộc gọi nhưng không hiểu lấy một chữ!',
      mapping: [
        { realLife: 'Giấy phép có dấu đỏ công chứng thật', techConcept: 'Chứng chỉ số & `CA`', meaning: 'Khẳng định tên miền `vietcombank.com.vn` đúng là chủ thật, do tổ chức uy tín (DigiCert, Let\'s Encrypt) bảo chứng.' },
        { realLife: 'Ổ khóa mở (ai cũng khóa được) + Chìa giữ trong két sắt', techConcept: 'Mã hóa bất đối xứng (Public / Private Key)', meaning: 'Dùng trong lúc bắt tay TLS để xác thực danh tính và thỏa thuận khóa bí mật an toàn.' },
        { realLife: 'Tiếng lóng riêng hai bên thống nhất xong là nói siêu nhanh', techConcept: 'Mã hóa đối xứng (`AES-256-GCM`)', meaning: 'Mã hóa toàn bộ HTML, JSON, ảnh, video với tốc độ hàng GB/giây.' },
        { realLife: 'Lời dặn "Từ giờ hễ gặp tôi là tự động vào phòng kín"', techConcept: '`HSTS` Header', meaning: 'Buộc trình duyệt luôn tự chuyển sang `https://` ngay cả khi người dùng gõ thiếu chữ `s`.' },
      ],
    },
    sections: [
      {
        heading: 'So sánh TLS 1.2 và TLS 1.3 (RFC 8446)',
        paragraphs: ['TLS 1.3 là bản nâng cấp lớn nhất sau 10 năm — vừa nhanh hơn vừa an toàn hơn hẳn TLS 1.2:'],
        table: {
          headers: ['Tiêu chí', 'TLS 1.2 (Cũ)', 'TLS 1.3 (Hiện đại)'],
          rows: [
            ['Số vòng bắt tay', '2 RTT', '**1 RTT** (và hỗ trợ 0-RTT khi kết nối lại)'],
            ['Forward Secrecy (PFS)', 'Tùy chọn (RSA cũ không có)', '**Bắt buộc** (ECDHE — lộ Private Key sau này vẫn không giải mã được dữ liệu cũ!)'],
            ['Thuật toán yếu (RC4, SHA-1, CBC)', 'Còn tồn tại nếu cấu hình ẩu', 'Loại bỏ hoàn toàn'],
          ],
        },
      },
    ],
    edgeCases: [
      {
        title: 'Quên gia hạn chứng chỉ HTTPS (Certificate Expiration Outage)',
        scenario: 'Chứng chỉ của website hết hạn vào 00:00 Chủ nhật vì quên cài tự động gia hạn.',
        impact: 'Toàn bộ khách hàng mở web gặp màn hình đỏ chói **"Kết nối của bạn không phải là kết nối riêng tư"** — lượng truy cập sụt về 0% ngay lập tức (nhiều ông lớn như Spotify, Teams từng bị dính!).',
        mitigation: 'Dùng Let\'s Encrypt + Certbot/ACME tự động gia hạn mỗi 60 ngày (trước hạn 90 ngày) và cài cảnh báo giám sát khi chứng chỉ còn dưới 21 ngày.',
      },
      {
        title: 'TLS Termination ở Load Balancer — đường truyền nội bộ phía sau có mã hóa không?',
        scenario: 'Nginx/Cloudflare giải mã HTTPS ở cửa trước, rồi chuyển tiếp HTTP thường tới cụm backend.',
        impact: 'Giảm tải CPU mã hóa cho backend, nhưng nếu mạng nội bộ bị xâm nhập (hoặc tuân thủ chuẩn ngân hàng PCI-DSS), dữ liệu bên trong có thể bị nghe lén.',
        mitigation: 'Với hệ thống thông thường: dùng VPC Private tách biệt; với ngân hàng/tài chính: bật mã hóa đầu cuối hoặc mTLS giữa các service.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Khi thấy ổ khóa HTTPS màu xanh',
        junior: 'Nghĩ "có ổ khóa HTTPS nghĩa là trang web này 100% uy tín, không bao giờ lừa đảo".',
        senior: 'Biết **kẻ lừa đảo cũng xin được chứng chỉ Let\'s Encrypt miễn phí** cho tên miền giả như `vietcombank-login.xyz`! Ổ khóa chỉ chứng minh đường truyền tới đúng tên miền đó được mã hóa — vẫn phải tự kiểm tra kỹ **tên miền gốc**!',
      },
    ],
    myths: [
      {
        myth: 'Chứng chỉ HTTPS rất đắt tiền, doanh nghiệp nhỏ không mua nổi.',
        truth:
          'Từ năm 2016, tổ chức phi lợi nhuận **Let\'s Encrypt** cấp chứng chỉ HTTPS hoàn toàn **miễn phí** và tự động gia hạn — hiện đang bảo vệ hơn một nửa số website trên toàn thế giới.',
      },
    ],
    references: [
      { label: 'RFC 8446 — The Transport Layer Security (TLS) Protocol Version 1.3', url: 'https://datatracker.ietf.org/doc/html/rfc8446' },
      { label: 'Let\'s Encrypt — How It Works', url: 'https://letsencrypt.org/how-it-works/' },
    ],
  },
  realWorld: [
    {
      app: 'Ngân hàng Vietcombank & Wi-Fi công cộng',
      tag: 'Bảo vệ thật',
      title: 'Vì sao đăng nhập Internet Banking ở quán cà phê vẫn an toàn nhờ HTTPS?',
      story:
        'Dù chủ quán cà phê kiểm soát toàn bộ router Wi-Fi, họ không thể giải mã mật khẩu hay mã OTP của bạn vì đường hầm `TLS 1.3` mã hóa từ tận trình duyệt máy bạn tới thẳng máy chủ ngân hàng. Nếu kẻ xấu thử giả làm ngân hàng, Chrome lập tức chặn đỏ vì không có chữ ký CA hợp lệ!',
      takeaway: 'Tuyệt đối không bao giờ bấm "Tiếp tục truy cập (không an toàn)" khi thấy cảnh báo chứng chỉ đỏ!',
    },
  ],
  lab: {
    summary: 'Thử nghiệm bật/tắt tấn công MITM Wi-Fi giả mạo trong mô phỏng **TLS 1.3** phía trên, rồi soi chứng chỉ số thật bằng `curl.exe -v`.',
    tools: ['TLS 1.3 Simulator', 'Terminal', 'curl.exe', 'Chrome'],
    steps: [
      {
        title: 'Mô phỏng cuộc tấn công Wi-Fi giả mạo (MITM)',
        instruction: 'Tick vào ô **"Giả lập Wi-Fi giả mạo (MITM)"** trên mô phỏng phía trên và bấm **Chạy hết** để thấy trình duyệt chặn chứng chỉ tự ký ngay lập tức.',
      },
      {
        title: 'Xem trực tiếp bắt tay TLS 1.3 và tên tổ chức CA',
        instruction: 'Chạy `curl.exe -v https://vietcombank.com.vn` trong Terminal để đọc mục `subject`, `issuer` và `TLSv1.3`.',
        command: 'curl.exe -v https://vietcombank.com.vn',
      },
    ],
    reflectionQuestions: [
      'Tại sao TLS không dùng mã hóa bất đối xứng cho toàn bộ file video 1 GB mà chỉ dùng nó trong bước bắt tay đầu tiên?',
      'Nếu một trang lừa đảo có ổ khóa HTTPS hợp lệ cho tên miền `vcb-quatang.com`, ổ khóa đó có nghĩa trang đó là của Vietcombank không?',
    ],
  },
  quiz: [
    {
      id: 'm2-06-q1',
      kind: 'single',
      prompt: 'Tại sao `TLS` kết hợp cả mã hóa bất đối xứng và mã hóa đối xứng?',
      options: [
        'Vì trình duyệt không hỗ trợ mã hóa đối xứng',
        'Dùng bất đối xứng (an toàn khi trao đổi qua mạng mở) để thiết lập khóa phiên, rồi dùng đối xứng (AES — siêu nhanh) để mã hóa toàn bộ dữ liệu',
        'Để làm tăng độ trễ mạng',
        'Chỉ để tương thích với Windows XP',
      ],
      correctIndex: 1,
      explanation: 'Mã hóa bất đối xứng rất tốn CPU; kết hợp cả hai cho ta vừa độ an toàn cao lúc khởi tạo vừa tốc độ truyền cực nhanh.',
    },
    {
      id: 'm2-06-q2',
      kind: 'single',
      prompt: 'Trong hệ thống HTTPS, tổ chức `CA` (Certificate Authority như DigiCert, Let\'s Encrypt) có vai trò gì?',
      options: [
        'Lưu trữ mật khẩu người dùng',
        'Xác minh quyền sở hữu tên miền và ký số chứng chỉ để trình duyệt tin tưởng máy chủ đó là thật',
        'Cấp địa chỉ IP cho router nhà bạn',
        'Thay thế hoàn toàn hệ thống DNS',
      ],
      correctIndex: 1,
      explanation: 'Trình duyệt chứa sẵn danh sách Root CA tin cậy; nhờ chữ ký CA, trình duyệt kiểm chứng được chứng chỉ server không bị kẻ xấu tự chế.',
    },
    {
      id: 'm2-06-q3',
      kind: 'incident',
      context: 'Bạn đang dùng Wi-Fi miễn phí ở sân bay và truy cập trang ngân hàng, bỗng Chrome hiện màn hình cảnh báo đỏ `NET::ERR_CERT_AUTHORITY_INVALID`.',
      prompt: 'Hành động an toàn duy nhất bạn nên làm là gì?',
      options: [
        'Bấm "Nâng cao → Tiếp tục truy cập" cho nhanh để chuyển tiền xong',
        'Tắt ngay tab đó (không đăng nhập!), vì có thể Wi-Fi sân bay đang chặn cổng đăng nhập hoặc có kẻ đang thực hiện tấn công giả mạo MITM',
        'Đổi sang dùng http:// thay vì https://',
        'Xóa toàn bộ Cookie rồi đăng nhập lại',
      ],
      correctIndex: 1,
      explanation: 'Cảnh báo chứng chỉ không hợp lệ cho thấy đầu bên kia KHÔNG chứng minh được mình là ngân hàng thật — tuyệt đối không bỏ qua cảnh báo.',
    },
    {
      id: 'm2-06-q4',
      kind: 'single',
      prompt: 'Header `Strict-Transport-Security` (`HSTS`) giúp ngăn chặn kiểu tấn công nào?',
      options: [
        'SQL Injection',
        'Hạ cấp kết nối (SSL Stripping) — ép người dùng quay về http:// thường không mã hóa',
        'Đứt cáp quang biển',
        'Tràn ổ cứng server',
      ],
      correctIndex: 1,
      explanation: '`HSTS` buộc trình duyệt luôn tự động chuyển mọi truy cập sang `https://` trước khi gửi gói tin ra mạng.',
    },
    {
      id: 'm2-06-q5',
      kind: 'single',
      prompt: 'So với TLS 1.2, quá trình bắt tay chuẩn của `TLS 1.3` rút gọn xuống còn bao nhiêu `RTT`?',
      options: ['4 RTT', '2 RTT', '1 RTT (và hỗ trợ 0-RTT khi nối lại)', '10 RTT'],
      correctIndex: 2,
      explanation: 'TLS 1.3 gửi sẵn KeyShare ngay trong ClientHello nên chỉ tốn đúng 1 RTT bắt tay.',
    },
  ],
  interview: [
    {
      question: 'Giải thích khái niệm Perfect Forward Secrecy (PFS) trong TLS 1.3.',
      answer:
        'PFS đảm bảo rằng mỗi phiên kết nối dùng một khóa phiên tạm thời riêng biệt (sinh bằng ECDHE) rồi hủy đi sau khi đóng kết nối. Ngay cả khi 1 năm sau hacker trộm được Private Key chứng chỉ của server, chúng vẫn KHÔNG thể giải mã các gói tin đã ghi lén từ trước đó.',
    },
  ],
  deliverable: {
    title: 'Giải thích cho người thân hiểu "Ổ khóa HTTPS có bảo vệ khỏi web lừa đảo không?"',
    brief: `Một người thân của bạn nhận được tin nhắn SMS kèm link \`https://vietcombank-hoan-tien.xyz\` và bảo: *"Trang này có ổ khóa bảo mật HTTPS trên Chrome nên chắc chắn là web thật của ngân hàng!"*.
Hãy viết một đoạn giải thích ngắn gọn, dễ hiểu (5–6 dòng) giúp họ hiểu đúng ổ khóa HTTPS chứng minh điều gì, KHÔNG chứng minh điều gì, và cách kiểm tra thật/giả.`,
    rubric: [
      '40% Giải thích chính xác: ổ khóa HTTPS chỉ chứng minh đường truyền tới đúng tên miền ghi trên thanh địa chỉ được mã hóa',
      '35% Chỉ rõ kẻ lừa đảo vẫn mua được tên miền giả và lấy chứng chỉ Let\'s Encrypt miễn phí hoàn toàn hợp lệ',
      '25% Hướng dẫn cách kiểm tra đúng: đọc kỹ tên miền gốc ngay trước dấu `/` đầu tiên (`vietcombank.com.vn` vs `vietcombank-hoan-tien.xyz`)',
    ],
    sampleSolution: `- Ổ khóa HTTPS **chỉ chứng minh 1 điều**: đoạn đường từ điện thoại tới đúng địa chỉ đang hiện trên thanh URL được mã hóa để không ai nghe lén giữa đường.\n- Ổ khóa **KHÔNG chứng minh** chủ trang web đó là người tốt hay là ngân hàng thật! Kẻ lừa đảo hoàn toàn có thể mua tên miền giả \`vietcombank-hoan-tien.xyz\` rồi xin chứng chỉ HTTPS miễn phí trong 2 phút để có ổ khóa y như thật.\n- **Quy tắc kiểm tra:** Luôn đọc kỹ phần tên miền chính ngay trước dấu \`/\` đầu tiên: ngân hàng thật là \`vietcombank.com.vn\`, còn \`vietcombank-hoan-tien.xyz\` chắc chắn là giả mạo!`,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Nếu 1 địa chỉ IP duy nhất trên Cloudflare phục vụ tới 500 website khác nhau, làm sao Cloudflare biết gửi đúng chứng chỉ HTTPS của `shopee.vn` chứ không gửi nhầm chứng chỉ của `tiki.vn` khi HTTP Header `Host` lúc bắt tay TLS vẫn chưa được gửi?',
      expectedPoints: 'Nhờ tiện ích **SNI (Server Name Indication)**: trình duyệt gửi tên miền `shopee.vn` ở dạng rõ ngay trong gói `ClientHello` đầu tiên của bắt tay TLS, giúp Cloudflare chọn đúng chứng chỉ số tương ứng trước khi mã hóa HTTP!',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Làm thế nào để ngăn chặn triệt để sự cố sập web do quên gia hạn chứng chỉ SSL trên production?',
      expectedPoints: 'Tự động hóa 100% việc cấp và gia hạn chứng chỉ bằng ACME (Let\'s Encrypt / Certbot / AWS ACM / Cloudflare), đồng thời cài hệ thống monitoring kiểm tra hạn chứng chỉ mỗi ngày và báo động trước khi hết hạn ít nhất 21 ngày.',
    },
  ],
};
