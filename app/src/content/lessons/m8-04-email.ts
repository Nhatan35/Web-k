import type { Lesson } from '../../types';

export const m8_04_email: Lesson = {
  slug: 'm8-04-email',
  module: 8,
  order: 4,
  code: '8.4',
  title: 'Email hoạt động thế nào (SMTP, SPF, DKIM, DMARC)',
  subtitle: 'Hiểu trọn luồng gửi thư SMTP (cổng 25/587), bản ghi MX, nhận thư IMAP/POP3 và thiết lập đúng 3 lá chắn chống giả mạo SPF, DKIM, DMARC để email OTP & xác nhận đơn hàng không rơi vào hộp Spam.',
  minutes: 17,
  level: 'intermediate',
  outcomes: [
    'Mô tả trọn vẹn đường đi của một email từ App Backend → Mail Server gửi (SMTP) → Tra bản ghi MX → Mail Server nhận (Gmail) → Hộp thư khách (IMAP/POP3)',
    'Phân biệt chính xác vai trò các cổng mạng email: `587` (Submission + STARTTLS), `465` (SMTPS), `25` (Server ↔ Server relay), `993` (IMAPS)',
    'Giải thích cơ chế và cách cấu hình 3 bản ghi DNS xác thực sống còn: **SPF**, **DKIM** và **DMARC**',
    'Chẩn đoán nhanh lý do email OTP bị Gmail/Yahoo đẩy vào Spam hoặc từ chối thẳng (`550 5.7.26`)',
  ],
  nodes: [
    { id: 'app', kind: 'server', label: 'Backend App (shop.vn)', sublabel: 'Gửi email OTP / Đơn hàng', x: 115, y: 230 },
    { id: 'mta_out', kind: 'server', label: 'SMTP gửi (SES/Resend)', sublabel: 'Cổng 587 · Ký chữ ký DKIM', x: 350, y: 230 },
    { id: 'dns', kind: 'dns', label: 'DNS (MX/SPF/DKIM/DMARC)', sublabel: 'Tra bưu cục & xác minh', x: 590, y: 95 },
    { id: 'mta_in', kind: 'server', label: 'Mail nhận (Gmail MX)', sublabel: 'Cổng 25 · Kiểm tra 3 lá chắn', x: 640, y: 230 },
    { id: 'inbox', kind: 'phone', label: 'Hộp thư Khách (IMAP)', sublabel: 'Cổng 993 · Vào Inbox sạch!', x: 870, y: 230 },
    { id: 'spoof', kind: 'attacker', label: 'Kẻ giả mạo (Phishing)', sublabel: 'Bịa From: no-reply@shop.vn', x: 350, y: 370 },
  ],
  edges: [
    { from: 'app', to: 'mta_out', label: 'SMTP :587 (STARTTLS)' },
    { from: 'mta_out', to: 'dns', label: '1. Tra MX gmail.com', dashed: true },
    { from: 'mta_out', to: 'mta_in', label: '2. SMTP :25 + DKIM Sig' },
    { from: 'mta_in', to: 'dns', label: '3. Soi SPF, DKIM, DMARC', dashed: true },
    { from: 'mta_in', to: 'inbox', label: 'IMAP :993 (TLS)' },
    { from: 'spoof', to: 'mta_in', label: 'Giả mạo → Bị DMARC chặn!', dashed: true },
  ],
  steps: [
    {
      title: 'Vấn đề: Giao thức SMTP đời 1982 vốn KHÔNG hề kiểm tra xem ai là người gửi thật!',
      shortTitle: 'Giả mạo Mail',
      phase: 'problem',
      body: 'Khi email ra đời năm 1982, Internet chỉ có vài trường đại học tin tưởng nhau — nên **SMTP** cho phép BẤT KỲ máy chủ nào trên thế giới tự điền `From: support@vietcombank.com.vn` rồi gửi thư lừa đảo! Hậu quả là Gmail/Outlook hiện nay rất khắt khe: nếu tên miền bạn thiếu 3 lá chắn xác thực, **email OTP chính chủ cũng bị ném thẳng vào Spam hoặc bị từ chối**!',
      visibleNodes: ['spoof', 'mta_in', 'inbox'],
      highlight: ['spoof', 'mta_in'],
      packets: [
        { from: 'spoof', to: 'mta_in', type: 'error', label: 'From: otp@shop.vn (Giả mạo!)' },
        { from: 'mta_in', to: 'inbox', type: 'error', label: 'Không có xác thực → Rơi vào Spam!' },
      ],
      metrics: { 'SMTP gốc': 'Không kiểm tra danh tính', 'Hậu quả': 'Phishing tràn lan & OTP lạc vào Spam' },
    },
    {
      title: 'Bước 1: App nộp thư qua SMTP cổng `587` & Tra bản ghi `MX` của người nhận',
      shortTitle: 'SMTP & MX',
      phase: 'setup',
      body: 'Backend của `shop.vn` gửi email sang dịch vụ gửi thư chuyên nghiệp (AWS SES, SendGrid, Resend, Postmark) qua cổng **`587` (STARTTLS)** hoặc HTTP API. Sau đó máy chủ gửi (MTA) hỏi DNS bản ghi **`MX`** của `gmail.com` để biết IP bưu cục nhận thư, rồi chuyển thư sang đó qua cổng **`25`**.',
      visibleNodes: ['app', 'mta_out', 'dns', 'mta_in'],
      highlight: ['mta_out', 'dns'],
      packets: [
        { from: 'app', to: 'mta_out', type: 'request', label: 'SMTP :587 (Auth + TLS)' },
        { from: 'mta_out', to: 'dns', type: 'dns', label: 'MX gmail.com?' },
        { from: 'dns', to: 'mta_out', type: 'response', label: 'gmail-smtp-in.l.google.com' },
        { from: 'mta_out', to: 'mta_in', type: 'request', label: 'SMTP :25 (Chuyển thư)' },
      ],
      metrics: { 'Nộp thư (Submission)': 'Cổng 587 / 465', 'Bưu cục ↔ Bưu cục': 'Cổng 25 + Bản ghi MX' },
    },
    {
      title: 'Lá chắn #1 — SPF (Sender Policy Framework): Danh sách IP được phép gửi thay mặt tên miền!',
      shortTitle: 'Lá chắn SPF',
      phase: 'solution',
      body: 'Chủ tên miền `shop.vn` công bố 1 bản ghi DNS **`TXT`** ghi rõ: *"Chỉ những IP của AWS SES mới được quyền gửi email nhân danh `shop.vn`!"* (`v=spf1 include:amazonses.com ~all`). Gmail kiểm tra IP máy gửi: khớp danh sách → **SPF PASS**; còn kẻ giả mạo gửi từ IP lạ → **SPF FAIL**!',
      visibleNodes: ['mta_out', 'dns', 'mta_in', 'spoof'],
      highlight: ['dns', 'mta_in'],
      packets: [
        { from: 'mta_in', to: 'dns', type: 'dns', label: 'TXT shop.vn (SPF)?' },
        { from: 'dns', to: 'mta_in', type: 'response', label: 'Chỉ cho phép IP amazonses.com!' },
        { from: 'spoof', to: 'mta_in', type: 'error', label: 'IP lạ → SPF FAIL!' },
      ],
      metrics: { 'SPF kiểm tra gì?': 'IP máy chủ gửi (Envelope From)', 'Điểm yếu SPF': 'Dễ gãy khi email bị Forward' },
    },
    {
      title: 'Lá chắn #2 — DKIM: Niêm phong chữ ký số mật mã chống sửa trộm nội dung!',
      shortTitle: 'Chữ ký DKIM',
      phase: 'solution',
      body: 'Trước khi gửi, máy chủ của `shop.vn` dùng **Private Key** ký số lên tiêu đề và nội dung email, gắn vào header `DKIM-Signature`. Gmail tra **Public Key** trên bản ghi DNS `selector._domainkey.shop.vn` để giải mã kiểm chứng: đảm bảo thư **đúng do `shop.vn` ký** và **không bị sửa dù chỉ 1 dấu phẩy** trên đường truyền (kể cả khi bị Forward)!',
      visibleNodes: ['mta_out', 'dns', 'mta_in'],
      highlight: ['mta_out', 'dns'],
      packets: [
        { from: 'mta_out', to: 'mta_in', type: 'event', label: 'Kèm header DKIM-Signature (Private Key)' },
        { from: 'mta_in', to: 'dns', type: 'dns', label: 'Lấy Public Key _domainkey.shop.vn' },
        { from: 'dns', to: 'mta_in', type: 'response', label: 'Khớp chữ ký → DKIM PASS!' },
      ],
      metrics: { 'DKIM bảo vệ gì?': 'Nguồn gốc + Toàn vẹn nội dung', 'Sống sót khi Forward?': 'CÓ!' },
    },
    {
      title: 'Lá chắn #3 — DMARC: Khớp tên miền hiển thị & ra lệnh xử lý thẳng tay thư giả mạo!',
      shortTitle: 'Luật DMARC',
      phase: 'solution',
      body: '**DMARC** (`_dmarc.shop.vn`) kết hợp SPF + DKIM, buộc tên miền xác thực phải **khớp (Alignment)** với địa chỉ `Header From:` mà người dùng nhìn thấy, đồng thời ra lệnh cho Gmail biết phải làm gì nếu thư giả mạo thất bại: `p=none` (chỉ báo cáo), `p=quarantine` (ném vào Spam) hay **`p=reject`** (từ chối thẳng không cho tới tay khách)!',
      visibleNodes: ['mta_out', 'dns', 'mta_in', 'spoof', 'inbox'],
      highlight: ['dns', 'mta_in'],
      packets: [
        { from: 'mta_in', to: 'dns', type: 'dns', label: 'TXT _dmarc.shop.vn → p=reject!' },
        { from: 'spoof', to: 'mta_in', type: 'lost', label: 'Thư giả mạo bị REJECT ngay cửa!' },
        { from: 'mta_in', to: 'inbox', type: 'response', label: 'Thư thật PASS cả 3 → Inbox!' },
      ],
      metrics: { 'Alignment': 'Khớp domain ở Header From', 'p=reject': 'Chặn triệt để email giả mạo' },
    },
    {
      title: 'Bước cuối: Người dùng đọc thư bằng IMAP (`993`) thay vì POP3 (`995`)',
      shortTitle: 'Đọc IMAP',
      phase: 'recap',
      body: '**SMTP** chỉ để **GỬI (Đẩy đi)**; để **ĐỌC thư** từ hộp thư Gmail trên điện thoại và laptop, phần mềm mail dùng **IMAP (cổng 993 TLS)** giúp đồng bộ 2 chiều trạng thái Đã đọc/Thư mục xuyên suốt mọi thiết bị (khác với **POP3** đời cũ tải về 1 máy rồi xóa trên server).',
      visibleNodes: ['app', 'mta_out', 'dns', 'mta_in', 'inbox'],
      highlight: ['inbox'],
      packets: [
        { from: 'app', to: 'mta_out', type: 'request', label: 'SMTP :587' },
        { from: 'mta_out', to: 'mta_in', type: 'request', label: 'SMTP :25 (SPF+DKIM+DMARC PASS)' },
        { from: 'mta_in', to: 'inbox', type: 'response', label: 'IMAP :993 → OTP vào Inbox trong 2s!' },
      ],
      metrics: { 'Gửi thư': 'SMTP (587 / 25)', 'Nhận/Đồng bộ': 'IMAP (993 TLS)' },
    },
  ],
  theory: {
    intro:
      'Gửi email từ code backend nhìn tưởng chỉ mất 5 dòng `nodemailer.sendMail()`, nhưng để email OTP, hóa đơn hay xác nhận đơn hàng **vào thẳng hộp thư chính (Inbox)** của hàng triệu người dùng Gmail/Yahoo thay vì bị chặn Spam lại là một bài toán hạ tầng DNS và mật mã học cực kỳ chặt chẽ.',
    beginnerAnalogy: {
      headline: 'Gửi Email giống gửi thư qua Bưu điện Quốc tế — và SPF, DKIM, DMARC là "3 lớp kiểm định chống thư giả mạo ngân hàng"!',
      story:
        '- **SMTP + Bản ghi MX**: Bạn viết thư ở nhà (`shop.vn`), mang ra bưu cục gửi gần nhà (**SMTP cổng 587**). Bưu cục gửi tra danh bạ (**DNS MX**) xem địa chỉ bưu cục nhận của Gmail ở đâu rồi dùng xe thư chuyên dụng chở sang đó (**SMTP cổng 25**).\n- **IMAP**: Khách hàng cầm chìa khóa mở hòm thư điện tử xem trên cả điện thoại lẫn máy tính, đánh dấu đã đọc ở máy này thì máy kia cũng cập nhật theo.\n- **Còn 3 lá chắn chống kẻ lừa đảo ghi giả tên "Ngân hàng VCB" lên phong bì?**\n  - **SPF (Giấy phép xe bưu chính)**: Bưu cục nhận kiểm tra biển số xe chở thư tới — có nằm trong danh sách các hãng xe chính thức mà VCB công bố không?\n  - **DKIM (Dấu sáp niêm phong mật mã)**: Bên trong phong bì có dấu sáp đóng bằng con dấu bí mật của riêng VCB — bóc ra kiểm tra bằng bản mẫu công khai thấy nguyên vẹn, không ai đánh tráo nội dung!\n  - **DMARC (Lệnh xử lý của giám đốc VCB)**: VCB dặn sẵn Gmail: *"Nếu thư nào đề tên người gửi là VCB mà sai biển số xe lẫn mất dấu sáp thì XÉ BỎ NGAY (`p=reject`) và gửi báo cáo lại cho tôi mỗi ngày!"*',
      mapping: [
        { realLife: 'Tra danh bạ tìm đúng bưu cục nhận thư của khách', techConcept: 'Bản ghi DNS `MX` (Mail Exchanger)', meaning: 'Cho máy chủ gửi biết địa chỉ server nào chịu trách nhiệm nhận mail cho domain đích.' },
        { realLife: 'Danh sách biển số xe chở thư hợp lệ của công ty', techConcept: 'SPF (`v=spf1 ...`)', meaning: 'Bản ghi DNS TXT liệt kê IP/dịch vụ được ủy quyền gửi mail cho tên miền.' },
        { realLife: 'Dấu sáp niêm phong mật mã chống giả mạo & sửa nội dung', techConcept: 'DKIM (Private/Public Key RSA/Ed25519)', meaning: 'Chữ ký số đính trong header email, xác minh bằng Public Key trên DNS.' },
        { realLife: 'Quy định khớp tên người gửi & lệnh chặn thẳng thư giả', techConcept: 'DMARC (`p=none / quarantine / reject`)', meaning: 'Kiểm tra Alignment với `From:` và quyết định cho qua, đẩy Spam hay từ chối hẳn.' },
      ],
    },
    sections: [
      {
        heading: 'Bảng tổng hợp các giao thức & cổng mạng Email (Nhớ chính xác 100%)',
        paragraphs: ['Rất nhiều lập trình viên nhầm lẫn giữa cổng 25, 465, 587 khi cấu hình backend gửi mail — bảng sau làm rõ công dụng từng cổng:'],
        table: {
          headers: ['Giao thức', 'Cổng chuẩn', 'Chiều hoạt động', 'Công dụng thực tế'],
          rows: [
            ['**SMTP Submission**', '`587` (STARTTLS) hoặc `465` (SMTPS)', 'Backend App → Mail Provider (SES/SendGrid)', '**Dùng trong code Backend** (có xác thực user/pass hoặc API key)'],
            ['**SMTP Relay**', '`25`', 'Mail Server gửi ↔ Mail Server nhận', 'Giao tiếp giữa các hệ thống mail toàn cầu (nhiều Cloud VPS khóa cổng 25 mặc định để chống spam!)'],
            ['**IMAP (IMAPS)**', '`993` (TLS)', 'Email Client ↔ Hộp thư trên Server', 'Đọc & đồng bộ 2 chiều thư mục, trạng thái đã đọc trên nhiều thiết bị'],
            ['**POP3 (POP3S)**', '`995` (TLS)', 'Email Client ← Hộp thư trên Server', 'Chuẩn cũ: tải thư về 1 máy tính duy nhất (ít dùng ngày nay)'],
          ],
        },
      },
      {
        heading: 'Bộ 4 bản ghi DNS chuẩn Production cho hệ thống gửi Email OTP (`shop.vn`)',
        paragraphs: [
          'Kể từ tháng 2/2024, cả **Google (Gmail)** và **Yahoo** bắt buộc mọi hệ thống gửi email khối lượng lớn đều phải đạt chuẩn SPF + DKIM + DMARC nếu không muốn bị trả lỗi `550 5.7.26`:',
        ],
        code: {
          language: 'dns',
          caption: 'Cấu hình DNS Zone chuẩn giúp email OTP vào thẳng Inbox 99.9%',
          content: `; 1. Bản ghi MX (nếu shop.vn nhận thư bằng Google Workspace)
shop.vn.                  IN  MX   1  smtp.google.com.

; 2. Bản ghi SPF (chỉ cho phép Google Workspace & AWS SES gửi thay mặt shop.vn)
shop.vn.                  IN  TXT  "v=spf1 include:_spf.google.com include:amazonses.com ~all"

; 3. Bản ghi DKIM (Public Key tương ứng với selector "s2026" dùng ký số email)
s2026._domainkey.shop.vn. IN  TXT  "v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8A..."

; 4. Bản ghi DMARC (Từ chối thư giả mạo & gửi báo cáo tổng hợp hằng ngày về rua)
_dmarc.shop.vn.           IN  TXT  "v=DMARC1; p=reject; rua=mailto:dmarc-reports@shop.vn; pct=100"`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Lỗi vượt giới hạn 10 lần tra cứu DNS của SPF (PermError)!',
        scenario: 'Công ty tích hợp quá nhiều dịch vụ (Google Workspace + Mailchimp + Zendesk + HubSpot + SendGrid + Salesforce) vào chung 1 dòng SPF: `include:a include:b include:c ...`.',
        impact: 'Theo chuẩn **RFC 7208**, SPF giới hạn cứng **tối đa 10 lần DNS lookup** (tính cả đệ quy lồng bên trong mỗi `include:`). Vượt sang lần thứ 11, Gmail trả về `SPF PermError` — tương đương **SPF FAIL** và ném sạch mail vào Spam!',
        mitigation: 'Tách subdomain gửi thư theo mục đích (`mail.shop.vn` cho OTP/Giao dịch, `news.shop.vn` cho Marketing) để vừa không vượt giới hạn 10 lookup vừa cô lập uy tín tên miền (Domain Reputation)!',
      },
      {
        title: 'Bật ngay `DMARC p=reject` khi chưa rà soát hết dịch vụ đang gửi mail!',
        scenario: 'Kỹ sư mới nghe nói `p=reject` rất an toàn liền đổi ngay `_dmarc` từ chưa có gì sang `p=reject` trên production.',
        impact: 'Một hệ thống kế toán cũ của công ty vẫn đang gửi hóa đơn tự động nhưng chưa cấu hình DKIM/SPF → lập tức 100% hóa đơn gửi cho khách hàng bị Gmail xóa sổ không dấu vết!',
        mitigation: 'Triển khai DMARC theo **lộ trình 3 bước an toàn**: (1) Bật `p=none; rua=...` theo dõi báo cáo 2–4 tuần để phát hiện mọi nguồn gửi hợp lệ còn sót → (2) Nâng lên `p=quarantine; pct=25 → 100` → (3) Khi 100% nguồn thật đã PASS mới khóa `p=reject`!',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Tự cài Postfix gửi mail trên VPS vs dùng dịch vụ Transactional Email (AWS SES / Postmark / Resend)',
        junior: 'Tự cài Postfix trên VPS giá rẻ $5 rồi gửi thẳng email OTP cho khách — IP VPS đó từng bị người thuê trước gửi spam nên nằm sẵn trong danh sách đen (Blacklist), 90% email rớt vào Spam!',
        senior: 'Dùng **Transactional Email Service** chuyên nghiệp (AWS SES, Postmark, Resend, SendGrid) có uy tín IP sạch, tự quản lý Bounce/Complaint webhook, DKIM dễ xoay khóa và **tách riêng subdomain** cho OTP (`auth.shop.vn`) với Marketing (`promo.shop.vn`).',
      },
      {
        topic: 'Dùng chung 1 tên miền gốc cho cả Email OTP và Email Quảng cáo',
        junior: 'Dùng chung `no-reply@shop.vn` gửi cả mã OTP lẫn chiến dịch spam 200.000 thư quảng cáo giảm giá.',
        senior: 'Nếu 1% khách bấm nút "Báo cáo Spam" vào thư quảng cáo, uy tín của cả tên miền tụt dốc kéo theo **email OTP cũng rơi vào Spam**! Luôn tách hẳn subdomain (và IP pool) riêng biệt giữa **Transactional Email** và **Marketing Email**.',
      },
    ],
    myths: [
      {
        myth: 'Chỉ cần cài SPF là đủ chống giả mạo email 100%.',
        truth:
          'KHÔNG! SPF chỉ kiểm tra địa chỉ kỹ thuật `Envelope From` (Return-Path) ẩn bên dưới, hoàn toàn **không kiểm tra địa chỉ `Header From:`** mà người dùng nhìn thấy trong Gmail! Kẻ tấn công vẫn có thể qua mặt SPF bằng domain riêng của chúng rồi điền giả `Header From: admin@shop.vn` — chỉ có **DMARC Alignment** (đi kèm SPF/DKIM) mới bịt được lỗ hổng này!',
      },
    ],
    references: [
      { label: 'RFC 7208 — Sender Policy Framework (SPF)', url: 'https://datatracker.ietf.org/doc/html/rfc7208' },
      { label: 'RFC 7489 — Domain-based Message Authentication, Reporting, and Conformance (DMARC)', url: 'https://datatracker.ietf.org/doc/html/rfc7489' },
      { label: 'Google Support — Email Sender Guidelines (SPF, DKIM, DMARC)', url: 'https://support.google.com/a/answer/81126' },
    ],
  },
  realWorld: [
    {
      app: 'Ngân hàng Việt Nam (Vietcombank / Techcombank) & Shopee',
      tag: 'DMARC p=reject & BIMI',
      title: 'Chặn đứng hàng triệu email giả mạo thương hiệu ngân hàng và hiển thị Logo chính chủ trong Gmail',
      story:
        'Các ngân hàng và sàn TMĐT lớn là mục tiêu hàng đầu của tội phạm giả mạo email (Phishing) nhằm đánh cắp mật khẩu. Bằng cách siết chặt `SPF + DKIM + DMARC p=reject`, bất kỳ máy chủ lạ nào cố gửi thư mạo danh `@vietcombank.com.vn` đều bị Gmail từ chối ngay tại cổng SMTP. Hơn thế, khi đã đạt `DMARC p=reject`, thương hiệu còn kích hoạt được chuẩn **BIMI** để hiển thị logo kèm dấu tích xanh xác thực ngay bên cạnh tên người gửi trong hộp thư khách hàng!',
      takeaway: 'SPF + DKIM + DMARC không chỉ giúp email thật vào Inbox mà còn là hàng rào bảo vệ khách hàng khỏi lừa đảo giả mạo thương hiệu.',
    },
  ],
  lab: {
    summary: 'Tự tay tra cứu trực tiếp bản ghi `MX`, `SPF` và `DMARC` của các tên miền lớn ngay trong Terminal để kiểm chứng cách thế giới thật cấu hình bảo mật email.',
    tools: ['Terminal', 'nslookup / dig', 'Gmail ("Show original")'],
    steps: [
      {
        title: 'Tra cứu bản ghi MX và SPF của một tên miền thực tế',
        instruction: 'Chạy 2 lệnh sau để xem máy chủ nhận thư (`MX`) và danh sách máy chủ được phép gửi (`TXT` chứa `v=spf1`) của `github.com`.',
        command: 'nslookup -type=MX github.com && nslookup -type=TXT github.com',
        expectedOutput: 'MX preference = 1, mail exchanger = aspmx.l.google.com\n"v=spf1 ip4:... include:_netblocks.google.com ... ~all"',
      },
      {
        title: 'Kiểm tra chính sách DMARC (`_dmarc.<domain>`) của một thương hiệu lớn',
        instruction: 'Tra bản ghi `TXT` tại subdomain `_dmarc.paypal.com` để xem mức bảo vệ `p=reject` nghiêm ngặt nhất.',
        command: 'nslookup -type=TXT _dmarc.paypal.com',
        expectedOutput: '"v=DMARC1; p=reject; rua=mailto:..."',
        tip: 'Mở bất kỳ email nào trong Gmail → bấm dấu 3 chấm góc phải → **"Hiển thị thư gốc" (Show original)** để thấy ngay bảng kết quả `SPF: PASS`, `DKIM: PASS`, `DMARC: PASS`!',
      },
    ],
    reflectionQuestions: [
      'Trong bản ghi SPF, sự khác nhau giữa dấu ngã `~all` (SoftFail) và dấu trừ `-all` (HardFail) ở cuối chuỗi là gì?',
      'Vì sao khi bạn tự động chuyển tiếp (Auto-Forward) một email từ hòm thư công ty sang Gmail cá nhân, kiểm tra **SPF** thường bị `FAIL` nhưng **DKIM** vẫn `PASS`?',
    ],
  },
  quiz: [
    {
      id: 'm8-04-q1',
      kind: 'single',
      prompt: 'Khi máy chủ gửi email của `shop.vn` muốn chuyển thư tới địa chỉ `an@gmail.com`, nó phải tra loại bản ghi DNS nào của `gmail.com` đầu tiên?',
      options: ['Bản ghi CNAME', 'Bản ghi MX (Mail Exchanger)', 'Bản ghi AAAA', 'Bản ghi PTR'],
      correctIndex: 1,
      explanation: 'Bản ghi `MX` chỉ định tên máy chủ chịu trách nhiệm nhận email (kèm độ ưu tiên priority) cho tên miền đích.',
    },
    {
      id: 'm8-04-q2',
      kind: 'single',
      prompt: 'Cổng mạng nào là chuẩn khuyến nghị để ứng dụng Backend kết nối gửi email sang dịch vụ SMTP (như AWS SES / SendGrid) có xác thực và mã hóa STARTTLS?',
      options: ['Cổng 80', 'Cổng 587 (hoặc 465 cho SMTPS)', 'Cổng 110 (POP3)', 'Cổng 3306'],
      correctIndex: 1,
      explanation: 'Cổng `587` là cổng SMTP Submission chuẩn (hỗ trợ STARTTLS) và `465` là SMTPS; còn cổng `25` dùng để các Mail Server truyền thư cho nhau và thường bị các nhà cung cấp Cloud chặn ra ngoài.',
    },
    {
      id: 'm8-04-q3',
      kind: 'incident',
      context: 'Một startup vừa triển khai gửi email OTP qua AWS SES nhưng 80% email gửi tới khách dùng Gmail đều rơi vào mục Spam hoặc bị báo lỗi `550 5.7.26 Unauthenticated email`. Kiểm tra DNS thấy tên miền mới chỉ có bản ghi `A` trỏ về web server, chưa có bản ghi xác thực email nào.',
      prompt: 'Cần cấu hình bổ sung bộ 3 bản ghi DNS nào để email OTP vào thẳng Inbox một cách tin cậy?',
      options: [
        'Cài thêm 3 bản ghi CNAME trỏ về localhost',
        'Cấu hình đầy đủ **SPF** (ủy quyền IP gửi), **DKIM** (chữ ký số tên miền) và **DMARC** (khớp domain `From:` & chính sách xử lý)',
        'Đổi giao thức gửi từ SMTP sang POP3',
        'Tắt HTTPS trên website chính',
      ],
      correctIndex: 1,
      explanation: 'Gmail/Yahoo yêu cầu đồng bộ cả 3 lớp xác thực DNS (SPF + DKIM + DMARC) để chứng minh email không phải giả mạo trước khi cho vào hộp thư chính.',
    },
    {
      id: 'm8-04-q4',
      kind: 'single',
      prompt: 'Cơ chế nào giúp máy chủ nhận kiểm chứng được rằng nội dung email **không bị kẻ trung gian sửa đổi** trên đường truyền (kể cả sau khi bị chuyển tiếp Forward)?',
      options: [
        'SPF (kiểm tra IP gửi)',
        'DKIM (chữ ký số mật mã ký bằng Private Key và kiểm chứng bằng Public Key trên DNS)',
        'POP3',
        'Bản ghi MX',
      ],
      correctIndex: 1,
      explanation: 'DKIM băm và ký mật mã lên nội dung + header thư; bất kỳ chỉnh sửa nào làm sai mã băm khiến chữ ký DKIM lập tức thất bại.',
    },
    {
      id: 'm8-04-q5',
      kind: 'single',
      prompt: 'Sự khác biệt quan trọng nhất giữa **IMAP** và **POP3** khi người dùng đọc email trên cả điện thoại lẫn laptop là gì?',
      options: [
        'IMAP dùng để gửi thư, POP3 dùng để nhận thư',
        'IMAP giữ thư trên server và đồng bộ 2 chiều (đã đọc, thư mục, đã gửi) trên mọi thiết bị; POP3 mặc định tải thư về lưu cục bộ 1 máy',
        'POP3 bảo mật hơn IMAP gấp 10 lần',
        'IMAP không hỗ trợ tệp đính kèm',
      ],
      correctIndex: 1,
      explanation: 'IMAP (cổng 993 TLS) được thiết kế cho thời đại đa thiết bị, luôn giữ trạng thái hộp thư đồng bộ nhất quán giữa server và tất cả điện thoại/máy tính.',
    },
  ],
  interview: [
    {
      question: 'Tại sao một hệ thống đã có **SPF PASS** nhưng vẫn có thể bị lừa đảo giả mạo địa chỉ `From:` nếu thiếu **DMARC**?',
      answer:
        'Trong giao thức SMTP có hai địa chỉ người gửi khác nhau: `MAIL FROM` (Envelope From / Return-Path — ẩn khỏi mắt người dùng) và `Header From:` (thứ hiển thị to rõ trong Gmail). SPF chỉ xác thực `Envelope From`! Kẻ tấn công dùng domain thật của chúng (`hacker.xyz`) ở `Envelope From` để qua mặt SPF PASS, nhưng lại ghi `Header From: support@vietcombank.com.vn`. **DMARC** khắc phục lỗ hổng này bằng cơ chế **Identifier Alignment**: ép tên miền ở `Header From:` phải khớp với tên miền đã PASS SPF hoặc DKIM!',
    },
    {
      question: 'Tại sao các nhà cung cấp Cloud (AWS EC2, DigitalOcean, GCP) thường khóa mặc định chiều ra (Outbound) của cổng `25` trên VPS mới tạo?',
      answer:
        'Để ngăn chặn các botnet hoặc tài khoản dùng thử lạm dụng VPS gửi hàng triệu email spam trực tiếp ra Internet (làm hỏng uy tín cả dải IP của nhà cung cấp Cloud). Khi cần gửi email từ ứng dụng trên VPS, lập trình viên được khuyến khích dùng cổng `587`/`465` hoặc HTTPS API kết nối qua nhà cung cấp dịch vụ email chuyên dụng (SES, Postmark, Resend).',
    },
  ],
  deliverable: {
    title: 'Thiết kế hạ tầng gửi Email chuẩn Production cho sàn TMĐT `fastbuy.vn` (OTP + Marketing)',
    brief: `Sàn \`fastbuy.vn\` cần gửi 2 loại email:
- Email giao dịch quan trọng (mã OTP, hóa đơn) qua AWS SES
- Email bản tin khuyến mãi hàng tuần qua Mailchimp
Hãy thiết kế:
1) Chiến lược phân tách tên miền / subdomain (để Marketing không kéo tụt uy tín của OTP)
2) Các bản ghi DNS (\`SPF\`, \`DKIM\`, \`DMARC\`) cụ thể cho subdomain gửi OTP
3) Lộ trình 3 giai đoạn nâng chính sách DMARC an toàn không làm rớt mail thật.`,
    rubric: [
      '35% Tách rõ 2 subdomain độc lập (VD: `mail.fastbuy.vn` cho OTP/SES và `promo.fastbuy.vn` cho Marketing/Mailchimp)',
      '35% Viết đúng cú pháp 3 bản ghi DNS `SPF`, `DKIM` (`_domainkey`) và `DMARC` (`_dmarc`) kèm `rua` báo cáo',
      '30% Trình bày đủ lộ trình DMARC 3 bước: `p=none` (giám sát) → `p=quarantine` (tăng dần `pct`) → `p=reject`',
    ],
    sampleSolution: `- **1) Tách tên miền cô lập uy tín (Domain Reputation Isolation):**\n  - Email OTP / Hóa đơn: \`no-reply@mail.fastbuy.vn\` (gửi qua AWS SES)\n  - Email Khuyến mãi: \`deals@promo.fastbuy.vn\` (gửi qua Mailchimp)\n  - Nhờ đó, nếu khách đánh dấu spam thư khuyến mãi ở \`promo.fastbuy.vn\`, uy tín của \`mail.fastbuy.vn\` gửi mã OTP vẫn sạch sẽ 100%!\n- **2) Bộ bản ghi DNS cho \`mail.fastbuy.vn\`:**\n  - \`TXT mail.fastbuy.vn\`: \`"v=spf1 include:amazonses.com -all"\`\n  - \`CNAME <token>._domainkey.mail.fastbuy.vn\`: trỏ tới bản ghi DKIM Public Key do AWS SES cấp (tự xoay khóa)\n  - \`TXT _dmarc.mail.fastbuy.vn\`: \`"v=DMARC1; p=reject; adkim=s; aspf=s; rua=mailto:dmarc@fastbuy.vn"\`\n- **3) Lộ trình triển khai DMARC an toàn:** Bắt đầu với \`p=none\` trong 2–4 tuần để thu báo cáo XML (\`rua\`) xác nhận 100% luồng gửi hợp lệ đều PASS → chuyển sang \`p=quarantine; pct=20 → 100\` trong 2 tuần → cuối cùng siết chặt \`p=reject; pct=100\`.`,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Nếu công ty có những tên miền phụ hoặc tên miền mua giữ chỗ KHÔNG HỀ DÙNG để gửi bất kỳ email nào (VD: `static-cdn.fastbuy.vn`), có cần cấu hình SPF/DMARC cho chúng không?',
      expectedPoints: 'CÓ, rất nên làm! Nếu bỏ trống, kẻ tấn công có thể lợi dụng chính tên miền đó để gửi thư phishing mạo danh thương hiệu. Hãy cấu hình bản ghi "cấm gửi hoàn toàn": `SPF: "v=spf1 -all"` và `DMARC: "v=DMARC1; p=reject;"` để chặn tuyệt đối mọi email xuất phát từ tên miền đó.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Làm thế nào để Backend tự động phát hiện khi gửi mail tới các địa chỉ email "ma" không tồn tại (Hard Bounce) nhằm bảo vệ uy tín gửi thư (tránh bị AWS SES khóa tài khoản)?',
      expectedPoints: 'Đăng ký **Webhook / SNS Notification** lắng nghe sự kiện `Bounce` (đặc biệt Hard Bounce 5xx) và `Complaint` (khách bấm Report Spam) từ nhà cung cấp email (SES/SendGrid). Ngay khi nhận Hard Bounce hoặc Complaint, lưu địa chỉ đó vào bảng **Suppression List** để hệ thống tự động không bao giờ gửi lặp lại nữa (giữ Bounce Rate < 2% và Complaint Rate < 0.1%).',
    },
  ],
};
