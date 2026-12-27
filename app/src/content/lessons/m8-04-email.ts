import type { Lesson } from '../../types';

export const m8_04_email: Lesson = {
  slug: 'm8-04-email',
  module: 8,
  order: 4,
  code: '8.4',
  title: 'Email hoạt động thế nào (SMTP, SPF, DKIM, DMARC)',
  subtitle:
    'Hiểu trọn luồng gửi thư SMTP (cổng 587/465/25), bản ghi MX, nhận thư IMAP/POP3 và thiết lập đúng 3 lá chắn chống giả mạo SPF, DKIM, DMARC để email OTP & hóa đơn không rơi vào Spam.',
  minutes: 22,
  level: 'intermediate',
  practicalGoal: {
    goal: 'Sau bài này, bạn tự thiết kế được hạ tầng gửi email OTP/giao dịch vào thẳng Inbox (tỷ lệ > 99%), tự viết chuẩn 4 bản ghi DNS (MX, SPF, DKIM, DMARC) và đọc tiêu đề thư gốc để chẩn đoán chính xác vì sao email bị rơi vào Spam hay bị Gmail từ chối (`550 5.7.26`).',
    applications: [
      {
        situation: 'Ra mắt tính năng gửi mã OTP đăng ký / đặt lại mật khẩu cho ứng dụng web/mobile mới',
        howYouUseIt:
          'Chọn dịch vụ Transactional Email (AWS SES, Resend, Postmark), tách subdomain riêng (`auth.shop.vn`), cấu hình cổng `587` (STARTTLS) hoặc HTTPS API kèm trọn bộ SPF + DKIM + DMARC để mã OTP về Inbox trong 1–3 giây.',
      },
      {
        situation: 'Khách hàng phản ánh không nhận được hóa đơn hoặc Gmail trả lỗi `550 5.7.26 Unauthenticated email`',
        howYouUseIt:
          'Mở "Hiển thị thư gốc" (Show original) trong Gmail và chạy `nslookup -type=TXT` trên PowerShell để kiểm tra xem SPF có vượt quá 10 lần DNS lookup hay chữ ký DKIM bị lệch tên miền `Header From:` không.',
      },
      {
        situation: 'Bảo vệ thương hiệu công ty khỏi kẻ xấu gửi email lừa đảo (Phishing) mạo danh bộ phận CSKH/Ngân hàng',
        howYouUseIt:
          'Triển khai DMARC theo lộ trình an toàn 3 giai đoạn (`p=none` → `p=quarantine` → `p=reject`), gom báo cáo `rua` hằng ngày và khóa cả các tên miền không dùng gửi mail bằng `v=spf1 -all`.',
      },
    ],
    usedBy: ['Backend Developer', 'DevOps / SRE', 'Security Engineer', 'QA / Product Engineer'],
  },
  outcomes: [
    'Mô tả trọn vẹn đường đi của một email từ Backend App → Máy chủ gửi SMTP (`587`) → Tra DNS `MX` → Máy chủ nhận (`25`) → Hộp thư khách (`IMAP 993`)',
    'Phân biệt chính xác vai trò từng cổng mạng email (`587`, `465`, `25`, `993`, `995`) và lý do Cloud VPS thường chặn cổng `25`',
    'Giải thích cơ chế phối hợp và cấu hình chuẩn 3 lá chắn chống giả mạo trên DNS: **SPF**, **DKIM** và **DMARC** (cùng khái niệm **Alignment**)',
    'Chẩn đoán nhanh các sự cố thực tế: lỗi `550 5.7.26`, vượt giới hạn 10 DNS lookup của SPF (`PermError`), tự động chuyển tiếp làm gãy SPF và cách cô lập uy tín tên miền OTP vs Marketing',
  ],
  nodes: [
    { id: 'app', kind: 'server', label: 'Backend App (shop.vn)', sublabel: 'Tạo email OTP / Hóa đơn', x: 115, y: 230 },
    { id: 'mta_out', kind: 'server', label: 'SMTP gửi (SES/Resend)', sublabel: 'Cổng 587 · Ký DKIM', x: 350, y: 230 },
    { id: 'dns', kind: 'dns', label: 'DNS (MX/SPF/DKIM/DMARC)', sublabel: 'Danh bạ & Khóa công khai', x: 590, y: 95 },
    { id: 'mta_in', kind: 'server', label: 'Mail nhận (Gmail MX)', sublabel: 'Cổng 25 · Soi 3 lá chắn', x: 640, y: 230 },
    { id: 'inbox', kind: 'phone', label: 'Hộp thư Khách (IMAP)', sublabel: 'Cổng 993 · Vào Inbox sạch!', x: 870, y: 230 },
    { id: 'spoof', kind: 'attacker', label: 'Kẻ giả mạo (Phishing)', sublabel: 'Bịa From: otp@shop.vn', x: 350, y: 370 },
    { id: 'spam', kind: 'queue', label: 'Spam / Từ chối (550)', sublabel: 'Cách ly hoặc chặn thẳng', x: 870, y: 370 },
  ],
  edges: [
    { from: 'app', to: 'mta_out', label: 'SMTP :587 (STARTTLS)' },
    { from: 'mta_out', to: 'dns', label: '1. Tra MX gmail.com', dashed: true },
    { from: 'mta_out', to: 'mta_in', label: '2. SMTP :25 + DKIM Sig' },
    { from: 'mta_in', to: 'dns', label: '3. Soi SPF/DKIM/DMARC', dashed: true },
    { from: 'mta_in', to: 'inbox', label: 'IMAP :993 (TLS)' },
    { from: 'mta_in', to: 'spam', label: 'Lỗi xác thực → Spam/550', dashed: true },
    { from: 'spoof', to: 'mta_in', label: 'Giả mạo → Bị DMARC chặn!', dashed: true },
  ],
  steps: [
    {
      title: 'Khởi nguồn vấn đề: Giao thức SMTP năm 1982 vốn KHÔNG kiểm tra ai là người gửi thật!',
      shortTitle: 'SMTP 1982',
      phase: 'problem',
      body: 'Khi giao thức gửi thư **SMTP** ra đời năm 1982, Internet chỉ có vài trường đại học quen biết nhau nên ai cũng tin tưởng nhau tuyệt đối. Vì thế, SMTP cho phép BẤT KỲ máy chủ nào tự ghi dòng `From: support@vietcombank.com.vn` lên phong bì và gửi thư lừa đảo mà giao thức gốc không hề ngăn cản!',
      callouts: [
        {
          kind: 'myth',
          title: 'Sự thật bất ngờ về địa chỉ From:',
          text: 'Trên một lá thư email có tới 2 địa chỉ người gửi: `MAIL FROM` (ẩn bên dưới cho máy chủ đọc) và `Header From:` (hiển thị to rõ trong Gmail). SMTP gốc không hề kiểm chứng xem hai địa chỉ này có thuộc về máy gửi thật hay không!',
        },
      ],
      visibleNodes: ['spoof', 'mta_in', 'inbox'],
      highlight: ['spoof', 'mta_in'],
      packets: [
        { from: 'spoof', to: 'mta_in', type: 'error', label: 'From: otp@shop.vn (Giả mạo!)' },
        { from: 'mta_in', to: 'inbox', type: 'error', label: 'Nếu không kiểm tra → Thư lừa đảo lọt vào Inbox!' },
      ],
      metrics: { 'Năm ra đời SMTP': '1982 (RFC 821)', 'Xác thực gốc': 'Không có!' },
    },
    {
      title: 'Hậu quả ngày nay: Email OTP chính chủ bị ném vào Spam hoặc từ chối thẳng (`550 5.7.26`)',
      shortTitle: 'OTP vào Spam',
      phase: 'problem',
      body: 'Để bảo vệ hàng tỷ người dùng khỏi nạn lừa đảo, từ tháng 2/2024 **Gmail** và **Yahoo** siết chặt kiểm duyệt: nếu tên miền `shop.vn` gửi email OTP mà chưa công bố các bản ghi xác thực DNS, máy chủ nhận không phân biệt được bạn với kẻ giả mạo nên đẩy thẳng thư vào **Spam** hoặc trả lỗi **`550 5.7.26`**!',
      visibleNodes: ['app', 'mta_in', 'spam'],
      highlight: ['mta_in', 'spam'],
      packets: [
        { from: 'app', to: 'mta_in', type: 'request', label: 'Gửi thẳng từ VPS (thiếu xác thực)' },
        { from: 'mta_in', to: 'spam', type: 'error', label: '550 5.7.26 / Rơi vào mục Spam!' },
      ],
      metrics: { 'Tỷ lệ thất lạc OTP': 'Có thể lên tới 80%', 'Lỗi kinh điển': '550 5.7.26 Unauthenticated' },
    },
    {
      title: 'Bước 1 của luồng chuẩn: Backend nộp thư qua cổng `587` (STARTTLS) sang dịch vụ gửi chuyên nghiệp',
      shortTitle: 'Cổng 587',
      phase: 'setup',
      body: 'Thay vì tự cài phần mềm gửi mail trên VPS giá rẻ (dễ bị dính IP đen), Backend của `shop.vn` kết nối tới dịch vụ gửi thư chuyên nghiệp (AWS SES, Resend, Postmark, SendGrid) qua cổng **`587` (SMTP Submission + mã hóa STARTTLS)** hoặc gọi HTTPS API. Tại đây ứng dụng phải đăng nhập bằng SMTP Credential / API Key hợp lệ.',
      callouts: [
        {
          kind: 'key',
          title: 'Ghi nhớ cổng nộp thư cho lập trình viên',
          text: 'Trong code Backend (Nodemailer, Spring Mail, Laravel), luôn cấu hình cổng `587` (STARTTLS) hoặc `465` (SMTPS) — KHÔNG kết nối thẳng cổng `25` vì hầu hết nhà cung cấp Cloud (AWS, GCP, DigitalOcean) đều chặn chiều ra cổng `25` mặc định!',
        },
      ],
      visibleNodes: ['app', 'mta_out'],
      highlight: ['app', 'mta_out'],
      packets: [
        { from: 'app', to: 'mta_out', type: 'request', label: 'SMTP :587 (Auth + STARTTLS)' },
        { from: 'mta_out', to: 'app', type: 'response', label: '250 OK: Queued as msg_981' },
      ],
      metrics: { 'Cổng App → Provider': '587 (STARTTLS) / 465', 'Xác thực': 'Bắt buộc User/Pass hoặc API Key' },
    },
    {
      title: 'Bước 2: Máy chủ gửi (MTA) tra bản ghi DNS `MX` để tìm đúng bưu cục nhận của `gmail.com`',
      shortTitle: 'Tra DNS MX',
      phase: 'setup',
      body: 'Khi cần giao thư tới `an@gmail.com`, máy chủ gửi (MTA) không biết IP của hộp thư Google nằm đâu. Nó hỏi **DNS** loại bản ghi **`MX` (Mail Exchanger)** của tên miền `gmail.com`, nhận về tên máy chủ đích (ưu tiên số nhỏ nhất trước, ví dụ `gmail-smtp-in.l.google.com`), rồi mở kết nối **SMTP cổng `25`** (bưu cục ↔ bưu cục) để đẩy thư sang.',
      visibleNodes: ['app', 'mta_out', 'dns', 'mta_in'],
      highlight: ['mta_out', 'dns', 'mta_in'],
      packets: [
        { from: 'mta_out', to: 'dns', type: 'dns', label: 'MX gmail.com?' },
        { from: 'dns', to: 'mta_out', type: 'response', label: 'Priority 5: gmail-smtp-in.l.google.com' },
        { from: 'mta_out', to: 'mta_in', type: 'request', label: 'SMTP :25 (STARTTLS cơ hội)' },
      ],
      metrics: { 'Bản ghi tìm bưu cục': 'DNS MX (Priority nhỏ ưu tiên)', 'Cổng Server ↔ Server': 'TCP 25' },
    },
    {
      title: 'Lá chắn #1 — SPF (Sender Policy Framework): Danh sách IP được phép gửi thay mặt `shop.vn`',
      shortTitle: 'Lá chắn SPF',
      phase: 'solution',
      body: 'Chủ tên miền `shop.vn` đăng 1 bản ghi DNS **`TXT`** công khai: `"v=spf1 include:amazonses.com ~all"`, tuyên bố *"Chỉ dải IP của AWS SES mới được quyền gửi thư nhân danh `shop.vn`!"*. Khi thư bay tới, Gmail so IP máy gửi với danh sách này: đúng IP của SES → **SPF PASS**; còn IP máy lạ của kẻ giả mạo → **SPF FAIL**!',
      callouts: [
        {
          kind: 'changed',
          title: 'Giới hạn sống còn của SPF: Tối đa 10 lần DNS Lookup!',
          text: 'Mỗi cụm `include:` có thể kéo theo nhiều truy vấn DNS con. Nếu tổng số truy vấn vượt quá **10**, chuẩn RFC 7208 buộc trả về `SPF PermError` (tương đương FAIL) khiến email chính chủ rớt Spam!',
        },
      ],
      visibleNodes: ['mta_out', 'dns', 'mta_in', 'spoof'],
      highlight: ['dns', 'mta_in'],
      packets: [
        { from: 'mta_in', to: 'dns', type: 'dns', label: 'TXT shop.vn (v=spf1)?' },
        { from: 'dns', to: 'mta_in', type: 'response', label: 'Chỉ cho phép IP amazonses.com!' },
        { from: 'spoof', to: 'mta_in', type: 'error', label: 'IP lạ 185.x.x.x → SPF FAIL!' },
      ],
      metrics: { 'SPF kiểm tra': 'IP nguồn vs Return-Path', 'Giới hạn RFC 7208': '≤ 10 DNS lookups' },
    },
    {
      title: 'Tại sao CHỈ CÓ SPF vẫn chưa đủ an toàn? Hai điểm yếu kinh điển của SPF!',
      shortTitle: 'Lỗ hổng SPF',
      phase: 'solution',
      body: 'SPF có 2 lỗ hổng lớn: (1) Nếu nhân viên cài **Tự động chuyển tiếp (Auto-Forward)** thư từ công ty sang Gmail cá nhân, IP chuyển tiếp lúc này là máy chủ công ty chứ không còn là AWS SES nữa → **SPF bị gãy (FAIL)** dù thư thật 100%! (2) Kẻ xấu có thể dùng domain thật của chúng ở `MAIL FROM` để vượt qua SPF PASS, nhưng vẫn điền giả `Header From: otp@shop.vn` cho người dùng thấy!',
      visibleNodes: ['spoof', 'mta_in', 'dns'],
      highlight: ['spoof', 'mta_in'],
      packets: [
        { from: 'spoof', to: 'mta_in', type: 'error', label: 'MAIL FROM: a@hacker.xyz (SPF PASS!) + Header From: otp@shop.vn' },
      ],
      metrics: { 'Gãy khi Forward?': 'CÓ (vì đổi IP gửi)', 'Bảo vệ Header From?': 'KHÔNG (cần DMARC!)' },
    },
    {
      title: 'Lá chắn #2 — DKIM: Niêm phong chữ ký số mật mã chống sửa trộm nội dung!',
      shortTitle: 'Chữ ký DKIM',
      phase: 'solution',
      body: 'Trước khi gửi, máy chủ của `shop.vn` dùng **Private Key** bí mật băm và ký số lên tiêu đề + nội dung email, gắn vào header `DKIM-Signature` (kèm tên selector như `s=s2026`). Gmail tra **Public Key** tại bản ghi DNS `s2026._domainkey.shop.vn` để kiểm chứng: nếu khớp, chứng tỏ thư **đích thực do `shop.vn` ký** và **không bị ai sửa dù chỉ 1 dấu phẩy** — kể cả khi đã bị Forward qua 3 máy chủ trung gian!',
      callouts: [
        {
          kind: 'good',
          title: 'Siêu năng lực của DKIM so với SPF',
          text: 'Vì chữ ký số đi dính chặt bên trong nội dung lá thư chứ không phụ thuộc vào IP máy gửi, **DKIM vẫn PASS nguyên vẹn** ngay cả khi người nhận cài Auto-Forward email!',
        },
      ],
      visibleNodes: ['mta_out', 'dns', 'mta_in'],
      highlight: ['mta_out', 'dns', 'mta_in'],
      packets: [
        { from: 'mta_out', to: 'mta_in', type: 'event', label: 'Đính header DKIM-Signature (Private Key)' },
        { from: 'mta_in', to: 'dns', type: 'dns', label: 'TXT s2026._domainkey.shop.vn?' },
        { from: 'dns', to: 'mta_in', type: 'response', label: 'Public Key RSA/Ed25519 → DKIM PASS!' },
      ],
      metrics: { 'DKIM bảo vệ': 'Nguồn gốc + Toàn vẹn nội dung', 'Sống sót khi Forward': 'CÓ!' },
    },
    {
      title: 'Lá chắn #3 — DMARC: Ép khớp tên miền hiển thị (`Alignment`) & ra lệnh chặn thẳng thư giả!',
      shortTitle: 'Luật DMARC',
      phase: 'solution',
      body: '**DMARC** (công bố tại `_dmarc.shop.vn`) kết nối SPF và DKIM lại với nhau qua 2 nhiệm vụ sống còn: (1) **Alignment**: bắt buộc tên miền đã PASS SPF hoặc DKIM phải **trùng khớp** với tên miền ở `Header From:` mà khách hàng nhìn thấy; (2) **Policy**: ra lệnh rõ cho Gmail xử lý thư lỗi — `p=none` (chỉ ghi báo cáo `rua`), `p=quarantine` (ném vào Spam) hoặc **`p=reject`** (từ chối thẳng tay trước khi vào hộp thư)!',
      callouts: [
        {
          kind: 'key',
          title: 'Nguyên tắc PASS của DMARC rất thực tế',
          text: 'Chỉ cần **(SPF PASS + Aligned) HOẶC (DKIM PASS + Aligned)** là đạt DMARC PASS! Nhờ phép HOẶC này, khi email bị Forward làm gãy SPF thì chữ ký DKIM vẫn cứu lá thư vào Inbox an toàn.',
        },
      ],
      visibleNodes: ['mta_out', 'dns', 'mta_in', 'spoof', 'inbox', 'spam'],
      highlight: ['dns', 'mta_in'],
      packets: [
        { from: 'mta_in', to: 'dns', type: 'dns', label: 'TXT _dmarc.shop.vn → p=reject!' },
        { from: 'spoof', to: 'mta_in', type: 'lost', label: 'Sai Alignment → DMARC FAIL!' },
        { from: 'mta_in', to: 'spam', type: 'error', label: 'REJECT ngay cửa (550)!' },
        { from: 'mta_in', to: 'inbox', type: 'response', label: 'Thư thật PASS Alignment → Inbox!' },
      ],
      metrics: { 'Điều kiện PASS': '(SPF+Align) OR (DKIM+Align)', 'Mức bảo vệ cao nhất': 'p=reject + rua report' },
    },
    {
      title: 'Bước cuối: Khách hàng đọc mã OTP trên điện thoại & laptop qua giao thức `IMAP` (`993`)',
      shortTitle: 'Đọc qua IMAP',
      phase: 'recap',
      body: 'Toàn bộ quá trình trên dùng **SMTP** để **ĐẨY thư đi**. Khi thư đã yên vị trong hộp thư Google của khách, ứng dụng Gmail trên iPhone, Android và máy tính dùng giao thức **IMAP (cổng `993` có mã hóa TLS)** để **ĐỌC & đồng bộ 2 chiều** trạng thái Đã đọc/Thư mục/Xóa thư trên mọi thiết bị cùng lúc — khắc phục hoàn toàn hạn chế tải về 1 máy của chuẩn **POP3** đời cũ!',
      callouts: [
        {
          kind: 'good',
          title: 'Trọn vẹn hành trình Email Production',
          text: 'App → SMTP `:587` → Tra `MX` → SMTP `:25` → Kiểm `SPF + DKIM + DMARC` → Lưu hộp thư → Khách đọc qua `IMAP :993` trong vòng 1–3 giây!',
        },
      ],
      visibleNodes: ['app', 'mta_out', 'dns', 'mta_in', 'inbox'],
      highlight: ['inbox'],
      packets: [
        { from: 'app', to: 'mta_out', type: 'request', label: 'SMTP :587 (STARTTLS)' },
        { from: 'mta_out', to: 'mta_in', type: 'request', label: 'SMTP :25 (SPF+DKIM+DMARC PASS)' },
        { from: 'mta_in', to: 'inbox', type: 'response', label: 'IMAP :993 → OTP vào Inbox trong 2s!' },
      ],
      metrics: { 'Giao thức Gửi': 'SMTP (587 / 465 / 25)', 'Giao thức Đọc': 'IMAP (993 TLS)' },
    },
  ],
  theory: {
    intro:
      'Gửi một email từ backend tưởng chỉ cần 5 dòng code, nhưng để hàng triệu email OTP, hóa đơn điện tử hay xác nhận đặt hàng **vào thẳng hộp thư chính (Inbox)** của Gmail/Yahoo thay vì rơi vào Spam lại là bài toán kết hợp chặt chẽ giữa giao thức mạng (SMTP/IMAP), hệ thống tên miền (DNS) và mật mã học khóa bất đối xứng.',
    beginnerAnalogy: {
      headline:
        'Gửi Email giống gửi thư qua Bưu điện Quốc tế — còn SPF, DKIM, DMARC là "3 chốt kiểm định chống thư giả mạo ngân hàng"!',
      story:
        '- **SMTP cổng `587` & Bản ghi `MX`**: Bạn viết thư ở công ty (`shop.vn`) rồi mang ra bưu cục gửi gần nhà (**SMTP `587`** có xuất trình thẻ nhân viên). Bưu cục gửi mở danh bạ quốc tế (**DNS `MX`**) xem bưu cục nhận của Gmail ở đâu, rồi dùng xe thư liên tỉnh chở sang đó (**SMTP `25`**).\n- **IMAP cổng `993`**: Khách hàng mở hòm thư điện tử xem đồng bộ trên cả điện thoại lẫn laptop — đánh dấu "Đã đọc" ở máy này thì máy kia tự động cập nhật ngay lập tức.\n- **Còn làm sao bưu cục Gmail phát hiện kẻ lừa đảo ghi giả tên "Ngân hàng Vietcombank" lên phong bì?**\n  - **SPF (Danh sách biển số xe chính chủ)**: Bưu cục nhận soi biển số xe chở thư vừa tới cửa xem có nằm trong danh sách các hãng xe mà Vietcombank đăng ký công khai hay không.\n  - **DKIM (Dấu sáp niêm phong bí mật)**: Bên trong phong bì có dấu sáp đóng bằng con dấu mật mã chỉ mình Vietcombank giữ; bưu cục nhận lấy bản mẫu công khai trên DNS để đối chiếu — chắc chắn thư thật và chưa bị ai rọc ra sửa số tài khoản!\n  - **DMARC (Lệnh xử lý của Giám đốc)**: Vietcombank gửi quy định rõ cho mọi bưu cục trên thế giới: *"Tên in trên đầu lá thư phải khớp với biển số xe hoặc dấu sáp của tôi; nếu sai thì XÉ BỎ NGAY (`p=reject`) và cuối ngày gửi thống kê cho tôi biết ai đang giả mạo!"*',
      mapping: [
        {
          realLife: 'Quầy nộp thư có xuất trình thẻ nhân viên công ty',
          techConcept: 'SMTP Submission (`587` STARTTLS / `465` SMTPS)',
          meaning: 'Cổng chuẩn để Backend App xác thực và đẩy thư sang dịch vụ gửi email chuyên nghiệp.',
        },
        {
          realLife: 'Tra danh bạ tìm đúng địa chỉ bưu cục nhận của khách',
          techConcept: 'Bản ghi DNS `MX` (Mail Exchanger)',
          meaning: 'Chỉ định tên máy chủ nhận mail kèm độ ưu tiên (số priority nhỏ hơn được thử trước).',
        },
        {
          realLife: 'Danh sách biển số xe chở thư hợp lệ của ngân hàng',
          techConcept: 'SPF (`v=spf1 ...`)',
          meaning: 'Bản ghi DNS TXT liệt kê IP/nhà cung cấp được ủy quyền gửi mail nhân danh tên miền.',
        },
        {
          realLife: 'Dấu sáp niêm phong mật mã chống sửa trộm nội dung',
          techConcept: 'DKIM (`selector._domainkey`)',
          meaning: 'Chữ ký số ký bằng Private Key, xác minh bằng Public Key trên DNS, sống sót khi Forward.',
        },
        {
          realLife: 'Luật khớp tên người gửi + lệnh chặn thẳng & báo cáo hằng ngày',
          techConcept: 'DMARC (`_dmarc`, `p=none/quarantine/reject`)',
          meaning: 'Kiểm tra Alignment với `Header From:`, quyết định xử lý thư lỗi và gửi báo cáo `rua`.',
        },
      ],
    },
    sections: [
      {
        heading: '1. Kiến trúc gửi–nhận Email & Bảng cổng mạng chuẩn (Nhớ chính xác 100%)',
        paragraphs: [
          'Một hệ thống email hoàn chỉnh gồm 3 vai trò: **MUA** (Mail User Agent — ứng dụng Gmail/Outlook hoặc code Backend), **MTA** (Mail Transfer Agent — máy chủ trung chuyển SMTP như AWS SES, Postfix, Gmail MX) và **MDA/Mailstore** (kho lưu hộp thư để khách đọc qua IMAP). Điểm quan trọng nhất người mới hay nhầm là: **SMTP chỉ dùng để GỬI (đẩy thư đi)**, hoàn toàn không dùng để tải thư về đọc!',
          'Rất nhiều lập trình viên cấu hình nhầm cổng `25` trong code Backend rồi bối rối khi thấy lỗi `Connection timed out` trên AWS EC2 hoặc DigitalOcean. Lý do là các nhà cung cấp Cloud khóa chiều ra cổng `25` theo mặc định để ngăn botnet gửi spam — ứng dụng Backend phải luôn dùng cổng **`587`** hoặc **`465`** (hoặc HTTPS API).',
        ],
        table: {
          headers: ['Giao thức', 'Cổng chuẩn', 'Chiều hoạt động', 'Vai trò & Lưu ý Production'],
          rows: [
            [
              '**SMTP Submission**',
              '`587` (STARTTLS) / `465` (SMTPS)',
              'Backend App → Mail Provider (SES, Resend, SendGrid)',
              '**Dùng trong code Backend**; bắt buộc xác thực tài khoản/API Key và mã hóa TLS.',
            ],
            [
              '**SMTP Relay**',
              '`25`',
              'MTA gửi ↔ MTA nhận (giữa các tổ chức)',
              'Chuyển thư liên mạng sau khi tra bản ghi `MX`. Bị hầu hết Cloud VPS chặn chiều ra mặc định!',
            ],
            [
              '**IMAP (IMAPS)**',
              '`993` (TLS)',
              'Ứng dụng Mail ↔ Hộp thư trên Server',
              'Đọc & đồng bộ 2 chiều trạng thái Đã đọc, Gắn sao, Thư mục trên nhiều thiết bị cùng lúc.',
            ],
            [
              '**POP3 (POP3S)**',
              '`995` (TLS)',
              'Ứng dụng Mail ← Hộp thư trên Server',
              'Chuẩn đời cũ: tải thư về lưu cục bộ 1 máy (mặc định có thể xóa trên server), ít dùng hiện nay.',
            ],
          ],
        },
      },
      {
        heading: '2. Bên trong cuộc hội thoại SMTP & Sự khác biệt giữa `Envelope From` và `Header From`',
        paragraphs: [
          'SMTP là giao thức văn bản dễ đọc (gần giống HTTP/1.1): máy gửi và máy nhận trao đổi lần lượt bằng các lệnh `EHLO`, `STARTTLS`, `MAIL FROM`, `RCPT TO`, `DATA`. Chính tại đây xuất hiện bí mật khiến nhiều kỹ sư Junior bối rối suốt nhiều năm: một lá thư có **2 địa chỉ người gửi hoàn toàn tách biệt**!',
          '**`MAIL FROM` (Envelope From / Return-Path)** nằm trên "vỏ phong bì" để máy chủ gửi/nhận trao đổi kỹ thuật (ví dụ nơi nhận thông báo thư bị trả lại — Bounce). Còn **`From:` bên trong khối `DATA` (Header From)** mới là địa chỉ hiển thị to rõ cho người dùng đọc trong Gmail. Nếu thiếu DMARC, kẻ tấn công có thể dùng domain của chúng ở `MAIL FROM` nhưng điền giả tên ngân hàng ở `Header From:`!',
        ],
        code: {
          language: 'text',
          caption: 'Phiên trao đổi SMTP thực tế trên dây mạng (S = Server nhận, C = Client/MTA gửi)',
          content: `S: 220 gmail-smtp-in.l.google.com ESMTP ready
C: EHLO mail.shop.vn
S: 250-STARTTLS
S: 250 OK
C: STARTTLS                         <-- Nâng cấp kênh truyền lên mã hóa TLS
S: 220 2.0.0 Ready to start TLS
... (TLS Handshake hoàn tất — toàn bộ nội dung sau đây được mã hóa) ...
C: MAIL FROM:<bounce@mail.shop.vn>  <-- Envelope From (SPF kiểm tra tên miền NÀY!)
S: 250 2.1.0 OK
C: RCPT TO:<an.nguyen@gmail.com>
S: 250 2.1.5 OK
C: DATA
S: 354 Go ahead
C: DKIM-Signature: v=1; a=rsa-sha256; d=mail.shop.vn; s=s2026;
     h=from:to:subject:date; bh=8f9a...; b=Q3xK9p...   <-- Chữ ký số DKIM
C: From: "Shop VN" <otp@mail.shop.vn>                  <-- Header From (DMARC đối chiếu khớp!)
C: To: an.nguyen@gmail.com
C: Subject: Ma OTP dang nhap cua ban la 482910
C:
C: Ma xac thuc cua ban co hieu luc trong 3 phut: 482910
C: .
S: 250 2.0.0 OK — Email da duoc tiep nhan!`,
        },
      },
      {
        heading: '3. So sánh chi tiết bộ 3 lá chắn xác thực: SPF vs DKIM vs DMARC',
        paragraphs: [
          'Tại sao không gộp thành 1 chuẩn duy nhất mà phải dùng tới 3 bản ghi DNS khác nhau? Vì mỗi chuẩn ra đời để vá đúng điểm yếu của chuẩn trước theo chiều dài lịch sử Internet: **SPF** khóa danh sách IP gửi, **DKIM** niêm phong nội dung bằng mật mã để sống sót qua Forward, còn **DMARC** đóng vai trò "nhạc trưởng chính sách" buộc tên miền hiển thị `Header From:` phải khớp (Alignment) và quyết định cách xử lý thư giả mạo.',
        ],
        table: {
          headers: ['Tiêu chí', 'SPF (RFC 7208)', 'DKIM (RFC 6376)', 'DMARC (RFC 7489)'],
          rows: [
            ['Bản ghi DNS', '`TXT` tại tên miền gửi (`mail.shop.vn`)', '`TXT` hoặc `CNAME` tại `<selector>._domainkey.<domain>`', '`TXT` tại `_dmarc.<domain>`'],
            ['Xác minh điều gì?', 'IP máy chủ gửi có được tên miền ủy quyền không', 'Chữ ký số bằng Private/Public Key và tính toàn vẹn nội dung', 'Sự trùng khớp (**Alignment**) với `Header From:` + hành động xử lý'],
            ['Phạm vi kiểm tra', '`Envelope From` (Return-Path)', 'Domain trong thẻ `d=` của `DKIM-Signature`', 'Khớp `Header From:` với SPF domain HOẶC DKIM `d=` domain'],
            ['Sống sót khi Auto-Forward?', '**KHÔNG** (IP trung gian thay đổi → dễ FAIL)', '**CÓ** (chữ ký đi theo nội dung thư)', '**CÓ** (vì chỉ cần DKIM PASS + Aligned là đủ)'],
            ['Cạm bẫy phổ biến', 'Vượt giới hạn **10 DNS lookups** → `PermError`', 'Quên xoay khóa (Key Rotation) hoặc nội dung bị sửa chữ ký cuối thư', 'Đặt ngay `p=reject` khi chưa rà soát hết dịch vụ kế toán/CSKH cũ'],
          ],
        },
      },
      {
        heading: '4. Bộ 4 bản ghi DNS chuẩn Production & Lộ trình nâng DMARC an toàn',
        paragraphs: [
          'Từ tháng 2/2024, Google (Gmail) và Yahoo áp dụng bộ quy tắc bắt buộc với hệ thống gửi số lượng lớn (> 5.000 thư/ngày): phải có cả **SPF + DKIM + DMARC**, tỷ lệ người dùng bấm báo cáo Spam phải dưới **0.3%** (khuyến nghị < **0.1%**), và email quảng cáo bắt buộc hỗ trợ **One-Click Unsubscribe** (`List-Unsubscribe-Post`). Nếu vi phạm, máy chủ nhận sẽ trả thẳng mã lỗi `550 5.7.26`.',
          'Để không vô tình chặn mất email hóa đơn thật của chính công ty, kỹ sư Senior KHÔNG BAO GIỜ nhảy thẳng lên `p=reject` ngay ngày đầu tiên mà luôn đi theo **lộ trình 3 giai đoạn**: (1) `p=none; rua=...` trong 2–4 tuần để đọc báo cáo XML và tìm ra mọi hệ thống đang gửi mail nhân danh công ty → (2) `p=quarantine; pct=20 → 100` để cách ly dần thư lỗi vào Spam → (3) khi 100% luồng chính chủ đã PASS SPF/DKIM Alignment mới khóa cứng `p=reject; pct=100`.',
        ],
        code: {
          language: 'dns',
          caption: 'Cấu hình DNS Zone chuẩn Production cho subdomain gửi OTP (mail.shop.vn)',
          content: `; 1. MX — Chỉ định máy chủ nhận thư (nếu domain gốc nhận mail bằng Google Workspace)
shop.vn.                        IN  MX     1  smtp.google.com.

; 2. SPF — Chỉ ủy quyền duy nhất AWS SES cho subdomain gửi OTP (chặn tuyệt đối IP khác: -all)
mail.shop.vn.                   IN  TXT    "v=spf1 include:amazonses.com -all"

; 3. DKIM — Trỏ CNAME tới cặp khóa do AWS SES quản lý & tự động xoay vòng định kỳ
abc123._domainkey.mail.shop.vn. IN  CNAME  abc123.dkim.amazonses.com.

; 4. DMARC — Yêu cầu Alignment nghiêm ngặt (adkim=s; aspf=s), từ chối thư giả & gửi báo cáo rua
_dmarc.mail.shop.vn.            IN  TXT    "v=DMARC1; p=reject; adkim=s; aspf=s; rua=mailto:dmarc@shop.vn; pct=100"

; 5. Phòng thủ cho subdomain KHÔNG BAO GIỜ gửi mail (ví dụ CDN ảnh tĩnh)
cdn.shop.vn.                    IN  TXT    "v=spf1 -all"
_dmarc.cdn.shop.vn.             IN  TXT    "v=DMARC1; p=reject;"`,
        },
      },
      {
        heading: '5. Bảo vệ Uy tín Tên miền (Deliverability): Cô lập OTP vs Marketing & Suppression List',
        paragraphs: [
          'Cấu hình đúng 3 bản ghi DNS mới chỉ là "vé thông hành" — để email luôn vào Inbox 99.9%, bạn phải giữ gìn **Domain Reputation & IP Reputation**. Sai lầm chết người phổ biến nhất ở các startup là dùng chung một tên miền `shop.vn` cho cả **Email Giao dịch (OTP, hóa đơn)** lẫn **Email Quảng cáo (Sale 11/11 gửi 500.000 người)**.',
          'Chỉ cần 0.5% khách hàng khó chịu bấm nút "Báo cáo Spam" vào thư quảng cáo, điểm uy tín của cả tên miền `shop.vn` sẽ sụt giảm nghiêm trọng — kéo theo email OTP đăng nhập cũng bị Gmail ném sang Spam!',
          'Ngoài ra, hệ thống Backend bắt buộc phải đăng ký **Webhook / SNS** lắng nghe sự kiện **Hard Bounce** (địa chỉ email không tồn tại, mã `550 5.1.1`) và **Complaint** (khách báo spam) để đưa ngay vào bảng **Suppression List** — không bao giờ gửi lặp lại vào các địa chỉ chết đó (AWS SES sẽ tạm khóa tài khoản nếu Bounce Rate vượt 5% hoặc Complaint Rate vượt 0.1%!).',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Lỗi vượt giới hạn 10 lần tra cứu DNS của SPF (`PermError`)!',
        scenario:
          'Công ty liên tục nối thêm các SaaS mới vào chung 1 bản ghi SPF của domain gốc: `v=spf1 include:_spf.google.com include:servers.mcsv.net include:mail.zendesk.com include:spf.protection.outlook.com include:_spf.salesforce.com ~all`.',
        impact:
          'Theo **RFC 7208**, mỗi `include:` lại đệ quy gọi thêm nhiều truy vấn DNS con. Khi tổng số truy vấn vượt sang lần thứ **11**, Gmail trả về `SPF PermError` — tương đương **SPF FAIL** và lập tức đẩy hàng loạt email công ty vào Spam!',
        mitigation:
          'Tách subdomain theo từng chức năng (`auth.shop.vn` cho OTP, `support.shop.vn` cho CSKH, `promo.shop.vn` cho Marketing) để mỗi subdomain chỉ cần 1–2 `include:`, đồng thời giữ uy tín độc lập.',
      },
      {
        title: 'Bật ngay `DMARC p=reject` mà chưa rà soát hết dịch vụ nội bộ',
        scenario:
          'Kỹ sư thấy cảnh báo bảo mật liền bật thẳng `_dmarc.shop.vn` sang `p=reject` trong một buổi chiều mà không theo dõi báo cáo trước.',
        impact:
          'Phần mềm xuất hóa đơn điện tử của phòng Kế toán đang gửi qua máy chủ SMTP riêng chưa cấu hình DKIM/SPF → lập tức 100% hóa đơn gửi cho khách hàng doanh nghiệp bị Gmail xóa sổ âm thầm!',
        mitigation:
          'Luôn chạy `p=none; rua=mailto:dmarc@shop.vn` ít nhất 2–4 tuần, dùng công cụ đọc báo cáo DMARC (như Cloudflare DMARC Management / Postmark DMARC Digests) xác minh 100% nguồn gửi hợp lệ đều PASS trước khi lên `p=quarantine` rồi `p=reject`.',
      },
      {
        title: 'Khách cài Auto-Forward hoặc dùng Mailing List làm gãy SPF và DKIM',
        scenario:
          'Khách hàng đăng ký bằng email công ty `an@company.vn` nhưng lại cài quy tắc tự động chuyển tiếp (Auto-Forward) mọi thư sang `an@gmail.com`.',
        impact:
          'Khi máy chủ `company.vn` chuyển tiếp sang Gmail, IP gửi đã đổi nên **SPF FAIL**; nếu máy chủ trung gian còn tự chèn thêm dòng chữ ký *"Cảnh báo thư bên ngoài"* vào thân thư thì cả **DKIM cũng có thể FAIL**!',
        mitigation:
          'Luôn ký **DKIM** đầy đủ (vì DKIM sống sót qua Auto-Forward chuẩn khi không sửa nội dung) và chọn nhà cung cấp email hỗ trợ chuẩn **ARC (Authenticated Received Chain)** giúp máy chủ trung gian đóng dấu xác nhận kết quả xác thực ban đầu.',
      },
      {
        title: 'Tự dựng Postfix trên VPS Cloud mới thuê — gặp cổng 25 bị chặn hoặc IP nằm Blacklist',
        scenario:
          'Lập trình viên tiết kiệm chi phí bằng cách tự cài Postfix trên một VPS $5 để gửi email OTP trực tiếp ra Internet qua cổng `25`.',
        impact:
          'Kết nối ra cổng `25` bị Cloud chặn timeout; hoặc nếu mở được thì dải IP VPS đó từng bị người thuê trước gửi spam nên nằm sẵn trong danh sách đen (Spamhaus), 95% email OTP rớt Spam hoặc bị từ chối!',
        mitigation:
          'Không tự vận hành MTA gửi mail công cộng trên VPS phổ thông. Hãy dùng Transactional Email Provider (AWS SES, Resend, Postmark) có sẵn IP sạch, rDNS (PTR) chuẩn và bảng quản lý Bounce/Complaint.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Hạ tầng gửi Email OTP trong dự án thực tế',
        junior: 'Tự cài Postfix trên VPS giá rẻ hoặc lấy tài khoản Gmail cá nhân cấu hình SMTP để gửi OTP cho ứng dụng web.',
        senior:
          'Dùng **Transactional Email Service** chuyên dụng (AWS SES / Postmark / Resend) qua cổng `587` hoặc HTTPS API, cài sẵn webhook bắt Bounce/Complaint vào Suppression List và giám sát tỷ lệ vào Inbox.',
      },
      {
        topic: 'Chiến lược đặt tên miền gửi cho OTP và Marketing',
        junior: 'Dùng chung 1 địa chỉ `no-reply@shop.vn` để gửi cả mã OTP đăng nhập lẫn chiến dịch 200.000 email khuyến mãi cuối tuần.',
        senior:
          'Cô lập triệt để bằng subdomain (và IP pool) riêng: `otp@auth.shop.vn` (Transactional) tách khỏi `deals@promo.shop.vn` (Marketing) để 1 chiến dịch quảng cáo không bao giờ làm sập luồng đăng nhập OTP.',
      },
      {
        topic: 'Cách triển khai DMARC trên hệ thống đang chạy thật',
        junior: 'Copy đại dòng `v=DMARC1; p=reject` dán thẳng lên DNS mà không có `rua` và không kiểm tra hệ thống gửi mail của các phòng ban khác.',
        senior:
          'Đi theo lộ trình chuẩn **Monitor (`p=none` + `rua`) → Quarantine (`pct` tăng dần) → Reject (`p=reject`)**, đồng thời khóa luôn các tên miền không gửi mail bằng `v=spf1 -all` và `p=reject`.',
      },
      {
        topic: 'Chẩn đoán lỗi email không tới hộp thư khách hàng',
        junior: 'Đoán mò "chắc do mạng lag" hoặc gửi lại liên tục làm tăng Bounce Rate khiến tài khoản gửi mail bị khóa.',
        senior:
          'Mở **"Show original" (Hiển thị thư gốc)** để kiểm tra từng dòng `Authentication-Results` (`spf`, `dkim`, `dmarc`), kiểm tra giới hạn 10 lookup của SPF bằng `nslookup` và xem log webhook mã lỗi SMTP (`4xx` tạm thời vs `5xx` vĩnh viễn).',
      },
    ],
    myths: [
      {
        myth: 'Chỉ cần cấu hình xong bản ghi SPF là đã chống giả mạo email 100%.',
        truth:
          'SAI! SPF chỉ kiểm tra tên miền ẩn `Envelope From` (Return-Path), hoàn toàn **không kiểm tra `Header From:`** hiển thị trước mắt người dùng! Kẻ tấn công vẫn có thể qua mặt SPF bằng domain riêng của chúng rồi điền giả `Header From: support@shop.vn` — chỉ có **DMARC Alignment** mới bịt được lỗ hổng này.',
      },
      {
        myth: 'Dùng giao thức SMTP có thể vừa gửi vừa nhận email giống như HTTP Request/Response.',
        truth:
          'KHÔNG! **SMTP** là giao thức một chiều chỉ dùng để **ĐẨY thư đi** (Push). Để ứng dụng trên điện thoại/laptop **đọc và đồng bộ hộp thư**, bắt buộc phải dùng giao thức khác là **IMAP** (`993`) hoặc **POP3** (`995`).',
      },
      {
        myth: 'Ký DKIM giúp mã hóa bí mật nội dung email để không ai trên đường truyền đọc trộm được.',
        truth:
          'NHẦM LẪN! DKIM là **chữ ký số** để xác minh nguồn gốc và tính toàn vẹn (chống sửa đổi), chứ **KHÔNG mã hóa** nội dung thư. Việc mã hóa đường truyền chống nghe lén được đảm nhiệm bởi **TLS (`STARTTLS` / `SMTPS`)** (hoặc mã hóa đầu cuối PGP/S/MIME).',
      },
      {
        myth: 'Thêm dấu `~all` hay `-all` cuối bản ghi SPF là tự động xóa sổ mọi email giả mạo.',
        truth:
          'Chưa chắc! Bản ghi SPF chỉ đưa ra khuyến nghị (`~all` SoftFail, `-all` HardFail), còn quyết định cuối cùng phụ thuộc vào bộ lọc máy chủ nhận và chính sách **DMARC** (`p=quarantine` hay `p=reject`) kết hợp với độ khớp tên miền hiển thị.',
      },
    ],
    references: [
      { label: 'RFC 5321 — Simple Mail Transfer Protocol (SMTP)', url: 'https://datatracker.ietf.org/doc/html/rfc5321' },
      { label: 'RFC 7208 — Sender Policy Framework (SPF)', url: 'https://datatracker.ietf.org/doc/html/rfc7208' },
      { label: 'RFC 7489 — Domain-based Message Authentication, Reporting, and Conformance (DMARC)', url: 'https://datatracker.ietf.org/doc/html/rfc7489' },
      { label: 'Google Workspace — Email Sender Guidelines (SPF, DKIM, DMARC)', url: 'https://support.google.com/a/answer/81126' },
    ],
  },
  realWorld: [
    {
      app: 'Ngân hàng Việt Nam (Vietcombank / Techcombank) & BIMI',
      tag: 'DMARC p=reject & Logo xác thực',
      title: 'Chặn đứng hàng triệu email giả mạo thương hiệu ngân hàng và bật dấu tích xanh trong Gmail',
      story:
        'Các ngân hàng lớn tại Việt Nam luôn là mục tiêu hàng đầu của các chiến dịch Phishing gửi thư giả mạo "Thông báo khóa tài khoản" để đánh cắp mật khẩu và mã OTP. Bằng cách áp dụng đồng bộ **SPF + DKIM + DMARC `p=reject`** trên toàn bộ tên miền chính lẫn tên miền phụ, mọi email mạo danh gửi từ máy chủ lạ đều bị Gmail/Outlook loại bỏ ngay tại cổng SMTP `25` trước khi chạm tới hộp thư khách. Hơn nữa, khi đạt chuẩn `DMARC p=reject` kèm chứng chỉ VMC, thương hiệu còn kích hoạt được chuẩn **BIMI** để hiển thị logo chính chủ và dấu tích xanh xác thực ngay bên cạnh tên người gửi!',
      takeaway:
        'Bộ ba SPF + DKIM + DMARC không chỉ là kỹ thuật giúp vào Inbox mà còn là lá chắn bảo vệ trực tiếp tài sản của khách hàng khỏi tội phạm giả mạo.',
    },
    {
      app: 'Shopee / Tiki / Lazada (TMĐT Việt Nam)',
      tag: 'Cô lập Subdomain & Luật Gmail 2024',
      title: 'Tách riêng luồng Email OTP/Đơn hàng khỏi chiến dịch Sale 11/11 để đáp ứng chuẩn Gmail/Yahoo',
      story:
        'Mỗi dịp Mega Sale 11/11 hay 12/12, các sàn TMĐT gửi hàng chục triệu email thông báo đơn hàng lẫn email khuyến mãi. Nếu dồn chung một tên miền gửi, chỉ cần lượng khách bấm "Báo cáo Spam" vào thư quảng cáo vượt ngưỡng **0.3%** theo luật mới của Google/Yahoo (áp dụng từ 2/2024), toàn bộ hệ thống sẽ bị siết tốc độ (throttling) khiến mã OTP đăng nhập về trễ hàng chục phút. Các sàn lớn giải quyết bằng cách tách hẳn subdomain + IP pool độc lập cho Transactional Email (OTP, xác nhận đơn, hóa đơn) và Marketing Email (kèm header One-Click Unsubscribe chuẩn RFC 8058).',
      takeaway:
        'Không bao giờ đặt uy tín của luồng email sống còn (OTP/Thanh toán) chung thuyền với luồng email quảng cáo!',
    },
    {
      app: 'Stripe / AWS SES (Hạ tầng Transactional Email toàn cầu)',
      tag: 'Bounce Webhook & DKIM Rotation',
      title: 'Giữ tỷ lệ vào Inbox > 99.5% nhờ tự động khóa địa chỉ email chết và xoay vòng khóa DKIM',
      story:
        'Khi người dùng gõ nhầm địa chỉ đăng ký (ví dụ `an@gmial.com`), máy chủ gửi sẽ nhận phản hồi lỗi vĩnh viễn **Hard Bounce (`550 5.1.1`)**. Nếu hệ thống vẫn vô tư gửi tiếp hóa đơn hằng tháng vào hàng chục nghìn địa chỉ "ma" như vậy, các bộ lọc chống spam quốc tế sẽ gắn cờ spammer ngay lập tức. Các nền tảng như Stripe và hệ thống chạy trên AWS SES bắt sự kiện Bounce/Complaint qua Webhook/SNS theo thời gian thực để tự động đưa vào **Suppression List**, giữ Bounce Rate dưới 1% và tự động xoay cặp khóa **DKIM** định kỳ qua bản ghi `CNAME` mà không hề gián đoạn gửi thư.',
      takeaway:
        'Vận hành email chuyên nghiệp là một vòng khép kín: Gửi đi → Lắng nghe Bounce/Complaint Webhook → Tự động chặn gửi lại địa chỉ hỏng.',
    },
  ],
  lab: {
    summary:
      'Tự tay dùng PowerShell trên Windows tra cứu trực tiếp 4 bản ghi DNS thực chiến (**MX**, **SPF**, **DMARC** và truy vấn DoH qua `curl.exe`) của các ông lớn như Google, GitHub, PayPal, rồi tự kiểm tra bảng xác thực thật ngay trong hộp thư Gmail của bạn.',
    tools: ['Windows PowerShell', 'nslookup', 'curl.exe', 'Gmail ("Hiển thị thư gốc")'],
    steps: [
      {
        title: 'Bước 1: Tra bản ghi MX để xem địa chỉ "bưu cục nhận thư" của Gmail',
        instruction:
          'Mở Windows PowerShell và chạy lệnh `nslookup -type=MX gmail.com` để xem danh sách máy chủ nhận thư của Google cùng chỉ số ưu tiên (`MX preference` — số càng nhỏ càng được ưu tiên gửi trước).',
        command: 'nslookup -type=MX gmail.com',
        expectedOutput:
          'gmail.com       MX preference = 5, mail exchanger = gmail-smtp-in.l.google.com\ngmail.com       MX preference = 10, mail exchanger = alt1.gmail-smtp-in.l.google.com\ngmail.com       MX preference = 20, mail exchanger = alt2.gmail-smtp-in.l.google.com',
        tip: 'Khi máy chủ `preference = 5` bận hoặc gặp sự cố, máy gửi sẽ tự động chuyển sang thử lần lượt `alt1` (`10`), `alt2` (`20`)!',
      },
      {
        title: 'Bước 2: Soi bản ghi SPF (`TXT`) của GitHub để xem ai được phép gửi thư nhân danh `github.com`',
        instruction:
          'Chạy lệnh sau trên PowerShell để đọc toàn bộ bản ghi `TXT` của `github.com` và tìm dòng bắt đầu bằng `v=spf1`.',
        command: 'nslookup -type=TXT github.com',
        expectedOutput:
          'github.com      text =\n        "v=spf1 ip4:192.30.252.0/22 include:_netblocks.google.com include:spf.protection.outlook.com include:mail.zendesk.com ~all"',
        tip: 'Thử đếm số từ khóa `include:` trong dòng SPF trên — bạn sẽ thấy các công ty lớn luôn phải canh chừng rất kỹ giới hạn tối đa 10 lần DNS lookup!',
      },
      {
        title: 'Bước 3: Kiểm tra chính sách DMARC nghiêm ngặt (`p=reject`) của PayPal',
        instruction:
          'Bản ghi DMARC luôn nằm ở subdomain cố định `_dmarc.<tên-miền>`. Chạy lệnh sau để xem cách PayPal ra lệnh chặn tuyệt đối thư giả mạo thương hiệu.',
        command: 'nslookup -type=TXT _dmarc.paypal.com',
        expectedOutput:
          '_dmarc.paypal.com       text =\n        "v=DMARC1; p=reject; rua=mailto:d@rua.agari.com; dk=1; ri=3600"',
        tip: 'Thấy `p=reject` và `rua=mailto:...` chưa? Bất kỳ kẻ nào giả mạo `@paypal.com` đều bị chặn thẳng tay và báo cáo gửi về địa chỉ `rua`!',
      },
      {
        title: 'Bước 4: Dùng `curl.exe` hỏi Google DNS-over-HTTPS để kiểm tra DMARC ở định dạng JSON',
        instruction:
          'Trên Windows PowerShell, dùng `curl.exe` (luôn có đuôi `.exe`) gọi API DNS-over-HTTPS công khai của Google để lấy nhanh bản ghi DMARC của `github.com` dưới dạng JSON dễ tích hợp vào script giám sát tự động.',
        command: 'curl.exe -s "https://dns.google/resolve?name=_dmarc.github.com&type=TXT"',
        expectedOutput:
          '{"Status":0,"Answer":[{"name":"_dmarc.github.com.","type":16,"TTL":3600,"data":"\\"v=DMARC1; p=reject; pct=100; rua=mailto:dmarc@github.com\\""}]}',
        tip: 'Xong bước này, hãy mở bất kỳ email thật nào trong Gmail của bạn → bấm dấu 3 chấm góc phải → **"Hiển thị thư gốc" (Show original)** để tự mắt thấy 3 dòng xanh `SPF: PASS`, `DKIM: PASS`, `DMARC: PASS`!',
      },
    ],
    reflectionQuestions: [
      'Trong bản ghi SPF, sự khác nhau giữa dấu ngã `~all` (SoftFail) và dấu trừ `-all` (HardFail) ở cuối chuỗi là gì? Khi nào nên dùng `~all` và khi nào nên siết `-all`?',
      'Vì sao khi bạn bật tính năng Tự động chuyển tiếp (Auto-Forward) email từ hòm thư công ty sang Gmail cá nhân, kiểm tra **SPF** thường bị `FAIL` nhưng **DKIM** vẫn có thể `PASS`?',
      'Nếu mở "Show original" trong Gmail thấy `SPF: PASS` nhưng `DMARC: FAIL`, nguyên nhân có khả năng cao nhất là gì?',
      'Tại sao một công ty nên tách `auth.company.vn` (gửi OTP) ra khỏi `news.company.vn` (gửi bản tin khuyến mãi) thay vì dùng chung `company.vn`?',
    ],
  },
  quiz: [
    {
      id: 'm8-04-q1',
      kind: 'single',
      prompt: 'Khi máy chủ gửi email của `shop.vn` cần chuyển thư tới `an@gmail.com`, nó phải tra loại bản ghi DNS nào của `gmail.com` đầu tiên?',
      options: [
        'Bản ghi CNAME (Canonical Name)',
        'Bản ghi PTR (Reverse DNS Lookup)',
        'Bản ghi MX (Mail Exchanger)',
        'Bản ghi AAAA (Địa chỉ IPv6 gốc)',
      ],
      correctIndex: 2,
      explanation:
        'Bản ghi `MX` chỉ định tên máy chủ chịu trách nhiệm nhận email (kèm số ưu tiên priority nhỏ nhất trước) cho tên miền đích. Các bản ghi `AAAA`/`CNAME`/`PTR` không chỉ định máy chủ nhận thư.',
    },
    {
      id: 'm8-04-q2',
      kind: 'single',
      prompt: 'Cổng mạng chuẩn khuyến nghị để ứng dụng Backend kết nối gửi email sang dịch vụ SMTP (AWS SES, Resend, SendGrid) có xác thực và mã hóa là cổng nào?',
      options: [
        'Cổng `25` (SMTP Relay mặc định dùng để ứng dụng đẩy thư trực tiếp)',
        'Cổng `993` (IMAPS mã hóa TLS dành cho ứng dụng đồng bộ và gửi thư)',
        'Cổng `995` (POP3S có xác thực mật khẩu ứng dụng qua kênh bảo mật)',
        'Cổng `587` (SMTP Submission + STARTTLS) hoặc `465` (SMTPS)',
      ],
      correctIndex: 3,
      explanation:
        'Cổng `587` (STARTTLS) và `465` (SMTPS) là chuẩn Submission cho ứng dụng gửi thư đi; cổng `25` dùng cho Server ↔ Server relay (thường bị Cloud VPS chặn), còn cổng `993` là IMAP để đọc thư.',
    },
    {
      id: 'm8-04-q3',
      kind: 'incident',
      context:
        'Một startup vừa bật tính năng gửi mã OTP qua AWS SES nhưng 85% email gửi tới khách dùng Gmail đều bị từ chối với lỗi `550 5.7.26 Unauthenticated email` hoặc rơi vào mục Spam. Kiểm tra DNS của tên miền mới chỉ thấy 1 bản ghi `A` trỏ về web server.',
      prompt: 'Cần cấu hình bổ sung bộ 3 bản ghi DNS nào để email OTP vào thẳng Inbox tin cậy theo yêu cầu của Gmail/Yahoo?',
      options: [
        'Cấu hình bộ 3 bản ghi `SPF`, `DKIM` (`_domainkey`) và `DMARC` (`_dmarc`) khớp domain gửi',
        'Bổ sung thêm bản ghi `MX` trỏ thẳng về máy chủ Web Server và đổi cổng kết nối gửi thư từ `587` sang cổng `25`',
        'Thêm bản ghi `CAA` và gia hạn chứng chỉ HTTPS Let\'s Encrypt cho tên miền chính để Gmail tin cậy nội dung thư',
        'Tạo thêm bản ghi `PTR` trên DNS công khai và chuyển giao thức gửi thư từ SMTP sang IMAP cổng `993`',
      ],
      correctIndex: 0,
      explanation:
        'Gmail và Yahoo yêu cầu email xác thực đầy đủ qua bộ ba SPF + DKIM + DMARC để chứng minh nguồn gửi chính chủ trước khi cho phép vào hộp thư chính.',
    },
    {
      id: 'm8-04-q4',
      kind: 'incident',
      context:
        'Đội Marketing vừa thêm 2 công cụ mới (HubSpot và Salesforce) vào bản ghi SPF của tên miền chính `shop.vn`, nâng tổng số `include:` lên 7 dịch vụ khác nhau. Ngay chiều hôm đó, khách hàng báo không nhận được email xác nhận đơn hàng — kiểm tra header thư thấy báo lỗi `spf=permerror`.',
      prompt: 'Nguyên nhân gốc rễ của sự cố `spf=permerror` này là gì và cách khắc phục bền vững nhất?',
      options: [
        'Bản ghi SPF chỉ cho phép khai báo tối đa 3 từ khóa `include:` và bắt buộc thay đổi hậu tố cuối từ `~all` sang `+all`',
        'Hai bản ghi `TXT` chứa SPF bị trùng lặp trên cùng tên miền gốc nên máy chủ nhận từ chối kiểm tra chữ ký số DKIM',
        'Tổng số DNS lookup đệ quy của SPF vượt trần 10 lookups (RFC 7208) → tách dịch vụ sang subdomain riêng',
        'Thời gian sống TTL của bản ghi SPF vượt quá 3600 giây khiến máy chủ Gmail không kịp cập nhật danh sách IP mới',
      ],
      correctIndex: 2,
      explanation:
        'Chuẩn SPF (RFC 7208) giới hạn cứng tối đa 10 lần DNS lookup (tính cả các `include:` lồng bên trong). Vượt quá 10 sẽ sinh `PermError` (coi như FAIL). Giải pháp chuẩn là tách subdomain riêng theo từng mục đích gửi.',
    },
    {
      id: 'm8-04-q5',
      kind: 'single',
      prompt: 'Cơ chế nào giúp máy chủ nhận kiểm chứng rằng nội dung email **không bị kẻ trung gian chỉnh sửa** trên đường truyền và vẫn sống sót khi email bị tự động chuyển tiếp (Auto-Forward)?',
      options: [
        '**SPF** — đối chiếu địa chỉ IP máy chủ gửi cuối cùng với danh sách ủy quyền trên bản ghi DNS `TXT`',
        '**DKIM** — chữ ký số mật mã ký bằng Private Key và xác minh bằng Public Key trên DNS',
        '**STARTTLS** — thiết lập kênh mã hóa đường truyền cố định xuyên suốt qua mọi máy chủ trung gian',
        '**Bản ghi MX** — xác thực thứ tự ưu tiên máy chủ nhận và đảm bảo toàn vẹn tiêu đề thư',
      ],
      correctIndex: 1,
      explanation:
        'DKIM băm và ký mật mã trực tiếp lên tiêu đề + nội dung lá thư; mọi chỉnh sửa làm lệch mã băm sẽ khiến chữ ký FAIL ngay, trong khi chữ ký vẫn PASS khi thư được Forward nguyên vẹn dù IP máy chuyển tiếp thay đổi.',
    },
    {
      id: 'm8-04-q6',
      kind: 'single',
      prompt: 'Sự khác biệt cốt lõi nhất giữa **IMAP (`993`)** và **POP3 (`995`)** khi người dùng đọc email trên cả điện thoại lẫn laptop là gì?',
      options: [
        'IMAP là giao thức dùng để gửi thư đi có xác thực bảo mật, còn POP3 chỉ dùng để kéo thư mới về ứng dụng đọc thư',
        'POP3 hỗ trợ đồng bộ 2 chiều thư mục và trạng thái đã đọc theo thời gian thực, còn IMAP chỉ tải bản sao văn bản',
        'POP3 bắt buộc dùng mã hóa TLS 1.3 trên cổng `995`, còn IMAP chỉ hỗ trợ truyền dữ liệu thuần không mã hóa',
        'IMAP giữ thư trên server và đồng bộ 2 chiều trạng thái mọi thiết bị; POP3 mặc định tải về lưu cục bộ',
      ],
      correctIndex: 3,
      explanation:
        'Cả IMAP và POP3 đều là giao thức nhận/đọc thư (không phải gửi thư). IMAP được thiết kế cho thời đại đa thiết bị, đồng bộ trạng thái hộp thư nhất quán giữa server và tất cả thiết bị.',
    },
  ],
  interview: [
    {
      question: 'Tại sao một email đã đạt `SPF: PASS` nhưng vẫn có thể là thư lừa đảo giả mạo địa chỉ người gửi nếu thiếu **DMARC**?',
      answer:
        'Trong SMTP tồn tại 2 địa chỉ người gửi khác nhau: `MAIL FROM` (**Envelope From / Return-Path** — ẩn khỏi mắt người dùng) và **`Header From:`** (hiển thị to rõ trong Gmail). SPF chỉ kiểm tra `Envelope From`! Kẻ tấn công đăng ký tên miền riêng (`attacker.xyz`), cấu hình SPF chuẩn cho `attacker.xyz` để gửi với `MAIL FROM: a@attacker.xyz` (đạt `SPF: PASS`), nhưng trong phần `DATA` lại điền `Header From: support@vietcombank.com.vn`. **DMARC** vá triệt để lỗ hổng này nhờ quy tắc **Identifier Alignment**: buộc tên miền ở `Header From:` phải trùng khớp với tên miền đã PASS SPF hoặc DKIM!',
    },
    {
      question: 'Tại sao các nhà cung cấp Cloud (AWS EC2, DigitalOcean, GCP) đều khóa mặc định chiều ra (Outbound) của cổng `25` trên VPS mới tạo?',
      answer:
        'Vì cổng `25` là cổng SMTP Relay chuyển thư thẳng tới máy chủ nhận toàn cầu. Nếu mở mặc định, kẻ xấu có thể tạo hàng nghìn VPS dùng thử hoặc chiếm quyền máy chủ để xả hàng triệu thư rác, khiến cả dải IP của nhà cung cấp Cloud bị đưa vào danh sách đen (Spamhaus). Vì vậy ứng dụng trên VPS được khuyến khích kết nối qua cổng `587`/`465` hoặc HTTPS API tới dịch vụ Transactional Email chuyên dụng (AWS SES, Postmark, Resend).',
    },
    {
      question: 'Công ty bạn đang muốn nâng chính sách DMARC từ chưa có gì lên `p=reject` mà tuyệt đối không làm rớt bất kỳ email thật nào của các phòng ban. Bạn sẽ lên kế hoạch triển khai thế nào?',
      answer:
        'Triển khai an toàn theo 3 giai đoạn: **(1) Giám sát (`p=none; rua=mailto:...`)** trong 2–4 tuần để thu thập báo cáo XML hằng ngày, phát hiện toàn bộ các nguồn gửi mail hợp lệ (App Backend, Google Workspace, phần mềm Kế toán, CSKH) và bổ sung đầy đủ SPF + DKIM Alignment cho từng nguồn; **(2) Cách ly dần (`p=quarantine; pct=20 → 50 → 100`)** trong 1–2 tuần và theo dõi xem có báo cáo phàn nàn hay nguồn sót nào không; **(3) Siết chặt (`p=reject; pct=100`)** khi 100% lưu lượng chính chủ đã PASS, đồng thời tiếp tục theo dõi báo cáo `rua` định kỳ.',
    },
  ],
  deliverable: {
    title: 'Thiết kế hạ tầng gửi Email chuẩn Production cho sàn TMĐT `fastbuy.vn` (OTP + Marketing)',
    brief: `Sàn \`fastbuy.vn\` sắp ra mắt và cần gửi 2 nhóm email khác nhau:
- Nhóm 1 (Sống còn): Mã OTP đăng nhập, hóa đơn thanh toán, xác nhận đơn hàng — gửi qua AWS SES.
- Nhóm 2 (Tiếp thị): Bản tin khuyến mãi Flash Sale hằng tuần gửi tới 300.000 khách — gửi qua Mailchimp.
Hãy lập tài liệu thiết kế gồm 4 phần:
1) Chiến lược phân tách tên miền / subdomain để chiến dịch quảng cáo không bao giờ làm hỏng uy tín của luồng OTP.
2) Bộ bản ghi DNS cụ thể (\`SPF\`, \`DKIM\`, \`DMARC\`) cho subdomain gửi OTP kèm khóa chặn tên miền không dùng gửi mail (\`static.fastbuy.vn\`).
3) Lộ trình 3 giai đoạn nâng chính sách DMARC an toàn không làm mất hóa đơn thật.
4) Cơ chế xử lý Bounce/Complaint tự động để bảo vệ tài khoản AWS SES không bị khóa.`,
    rubric: [
      '30% Tách rõ 2 subdomain độc lập (VD: `auth.fastbuy.vn` cho OTP/SES và `promo.fastbuy.vn` cho Marketing/Mailchimp) và giải thích lý do cô lập uy tín + tránh vượt 10 SPF lookup',
      '30% Viết đúng cú pháp 3 bản ghi DNS `SPF`, `DKIM` (`_domainkey`), `DMARC` (`_dmarc` kèm `rua`) và bản ghi cấm gửi cho `static.fastbuy.vn` (`v=spf1 -all`)',
      '20% Trình bày đủ lộ trình DMARC 3 bước: `p=none` (2–4 tuần đọc báo cáo) → `p=quarantine` (tăng dần `pct`) → `p=reject`',
      '20% Thiết kế đúng luồng bắt Webhook/SNS cho Hard Bounce & Spam Complaint đưa vào bảng Suppression List (giữ Bounce < 2%, Complaint < 0.1%)',
    ],
    sampleSolution: `- **1) Chiến lược tách tên miền cô lập uy tín (Domain Reputation Isolation):**
  - Luồng Transactional (OTP / Hóa đơn): gửi từ \`no-reply@auth.fastbuy.vn\` qua **AWS SES** (cổng \`587\` STARTTLS hoặc HTTPS API).
  - Luồng Marketing (Flash Sale): gửi từ \`deals@promo.fastbuy.vn\` qua **Mailchimp** (bắt buộc kèm header One-Click Unsubscribe).
  - Lợi ích kép: (a) Nếu khách báo spam thư quảng cáo ở \`promo.fastbuy.vn\`, uy tín của \`auth.fastbuy.vn\` vẫn sạch 100% giúp OTP vào Inbox trong 2 giây; (b) Mỗi subdomain chỉ cần 1 \`include:\`, không bao giờ chạm giới hạn 10 DNS lookup của SPF!
- **2) Bộ bản ghi DNS cho \`auth.fastbuy.vn\` và tên miền không gửi mail \`static.fastbuy.vn\`:**
  - \`TXT auth.fastbuy.vn\`: \`"v=spf1 include:amazonses.com -all"\`
  - \`CNAME <token>._domainkey.auth.fastbuy.vn\`: trỏ tới bản ghi DKIM do AWS SES cấp (hỗ trợ tự xoay khóa định kỳ)
  - \`TXT _dmarc.auth.fastbuy.vn\`: \`"v=DMARC1; p=reject; adkim=s; aspf=s; rua=mailto:dmarc@fastbuy.vn; pct=100"\`
  - Khóa cứng tên miền không gửi mail: \`TXT static.fastbuy.vn\` = \`"v=spf1 -all"\` và \`TXT _dmarc.static.fastbuy.vn\` = \`"v=DMARC1; p=reject;"\`
- **3) Lộ trình triển khai DMARC 3 giai đoạn an toàn:**
  - Tuần 1–4: \`p=none; rua=mailto:dmarc@fastbuy.vn\` — thu thập và kiểm tra báo cáo XML, đảm bảo 100% luồng gửi hợp lệ PASS SPF/DKIM Alignment.
  - Tuần 5–6: \`p=quarantine; pct=25 → 100\` — cách ly dần thư lỗi vào Spam, theo dõi kênh CSKH xem có sót dịch vụ cũ nào không.
  - Từ tuần 7: \`p=reject; pct=100\` — chặn triệt để 100% email giả mạo thương hiệu.
- **4) Vận hành Bounce & Complaint Webhook:**
  - Gắn **AWS SNS → Webhook Backend** lắng nghe mọi sự kiện \`Bounce\` (Hard Bounce 5xx) và \`Complaint\` (Report Spam).
  - Tự động ghi địa chỉ vi phạm vào bảng \`email_suppression_list\` và kiểm tra bảng này trước mọi lệnh gửi để giữ Bounce Rate < 2% và Complaint Rate < 0.1%.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question:
        'Tại sao trong bảng `email_outbox` của Backend, chúng ta nên gọi gửi email bất đồng bộ qua Message Queue thay vì gọi thẳng hàm `sendMail()` đồng bộ ngay trong API Đăng ký tài khoản?',
      expectedPoints:
        'Kết nối SMTP/API gửi email qua mạng ngoài thường tốn 300ms–2s (và có thể timeout khi nhà cung cấp email chập chờn). Nếu gọi đồng bộ trong API đăng ký, người dùng sẽ bị quay vòng chờ lâu hoặc bị lỗi đăng ký oan khi dịch vụ email lag. Đẩy việc gửi mail qua **Transactional Outbox + Message Queue** giúp API phản hồi dưới 50ms, tự động Retry với Exponential Backoff khi gặp lỗi `4xx` tạm thời và không làm mất mã OTP/hóa đơn.',
    },
    {
      role: 'Security Lead',
      question:
        'Công ty có 5 tên miền phụ mua giữ chỗ hoặc chỉ dùng chứa ảnh tĩnh (`static-cdn.fastbuy.vn`) và KHÔNG BAO GIỜ dùng gửi email. Có cần cấu hình SPF và DMARC cho chúng không?',
      expectedPoints:
        'CÓ, cực kỳ cần thiết! Nếu bỏ trống SPF/DMARC, kẻ tấn công có thể lợi dụng chính các tên miền phụ đó để gửi email lừa đảo mạo danh thương hiệu (`alert@static-cdn.fastbuy.vn`) qua mặt bộ lọc dễ dàng hơn. Chuẩn bảo mật là cấu hình bản ghi "cấm gửi tuyệt đối": `SPF: "v=spf1 -all"` và `DMARC: "v=DMARC1; p=reject;"`.',
    },
    {
      role: 'SRE / Vận hành',
      question:
        'Làm thế nào để hệ thống tự động phát hiện khi gửi mail tới các địa chỉ "ma" không tồn tại (Hard Bounce) hoặc khách bấm Report Spam, nhằm bảo vệ uy tín IP/Domain và tránh bị AWS SES khóa tài khoản?',
      expectedPoints:
        'Đăng ký **Webhook / SNS Notification** nhận phản hồi thời gian thực từ nhà cung cấp email (SES/Resend/SendGrid) cho 2 loại sự kiện: **Hard Bounce (`5xx` — hộp thư không tồn tại)** và **Complaint (khách báo Spam)**. Ngay khi nhận được, lưu email đó vào **Suppression List** để không bao giờ gửi lặp lại; đồng thời đặt cảnh báo (Alert) ngay nếu Bounce Rate > 2% hoặc Complaint Rate > 0.08% (dưới ngưỡng đỏ 0.1% của Gmail/SES).',
    },
  ],
};
