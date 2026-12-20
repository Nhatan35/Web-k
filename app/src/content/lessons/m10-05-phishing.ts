import type { Lesson } from '../../types';

export const m10_05_phishing: Lesson = {
  slug: 'm10-05-phishing',
  module: 10,
  order: 5,
  code: '10.5',
  title: 'Lừa đảo Phishing & Giả mạo tên miền',
  subtitle: 'Giải mã chiêu trò Typosquatting, Homograph Attack (Punycode `xn--`), kỹ năng đọc đúng tên miền gốc trong URL giả mạo ngân hàng và phòng thủ tận gốc bằng DMARC + Passkey/WebAuthn.',
  minutes: 15,
  level: 'beginner',
  outcomes: [
    'Đọc chính xác 100% **tên miền gốc (Registrable Domain)** trong mọi URL đánh lừa phức tạp (subdomain giả, ký tự `@`, đường dẫn giả)',
    'Nhận diện các kỹ thuật giả mạo tinh vi: Typosquatting, IDN Homograph Attack (ký tự Cyrillic giống chữ Latin — Punycode `xn--`) và AiTM Proxy',
    'Hiểu cách tổ chức bảo vệ email thương hiệu chống giả mạo bằng bộ ba DNS: **SPF, DKIM và DMARC**',
    'Giải thích vì sao **Passkey / WebAuthn (FIDO2)** là công nghệ duy nhất hiện nay chống Phishing gần như tuyệt đối nhờ ràng buộc tên miền mật mã (Origin Binding)',
  ],
  nodes: [
    { id: 'attacker', kind: 'attacker', label: 'Kẻ lừa đảo', sublabel: 'Gửi SMS/Email giả mạo', x: 140, y: 120 },
    { id: 'user', kind: 'phone', label: 'Nạn nhân', sublabel: 'Bấm link bank.vn.evil.xyz', x: 140, y: 330 },
    { id: 'fake', kind: 'attacker', label: 'Web giả mạo (HTTPS!)', sublabel: 'bank.vn.evil.xyz (có khóa xanh!)', x: 520, y: 230 },
    { id: 'real', kind: 'server', label: 'Ngân hàng thật', sublabel: 'vietcombank.com.vn', x: 840, y: 230 },
  ],
  edges: [
    { from: 'attacker', to: 'user', label: 'SMS/Email: Tài khoản sắp bị khóa!', dashed: true },
    { from: 'user', to: 'fake', label: 'Nhập mật khẩu + OTP' },
    { from: 'fake', to: 'real', label: 'AiTM: Đẩy ngay OTP sang Bank thật!', dashed: true },
  ],
  steps: [
    {
      title: 'Cái bẫy tâm lý: SMS/Email báo "Tài khoản bị khóa sau 15 phút — xác minh ngay!"',
      shortTitle: 'Bẫy khẩn cấp',
      phase: 'problem',
      body: 'Kẻ lừa đảo gửi tin nhắn tạo cảm giác hoảng loạn kèm đường link cực kỳ giống thật: `https://vietcombank.com.vn.xacminh-baomat.xyz/login` (hoặc dùng chữ `а` tiếng Nga trông y hệt chữ `a` tiếng Anh — **Homograph Attack**!).',
      visibleNodes: ['attacker', 'user'],
      highlight: ['attacker', 'user'],
      packets: [
        { from: 'attacker', to: 'user', type: 'error', label: 'Link: vietcombank.com.vn.xacminh-baomat.xyz' },
      ],
      metrics: { 'Kỹ thuật': 'Subdomain giả + Gây hoảng loạn' },
    },
    {
      title: 'Cạm bẫy "Biểu tượng ổ khóa HTTPS" — Trang lừa đảo CŨNG CÓ HTTPS!',
      shortTitle: 'Ổ khóa giả tạo',
      phase: 'problem',
      body: 'Rất nhiều người thấy có `https://` và ổ khóa trình duyệt nên tin là trang chính chủ! Sự thật: kẻ lừa đảo đăng ký miễn phí chứng chỉ Let\'s Encrypt cho `xacminh-baomat.xyz` chỉ trong **30 giây**! Ổ khóa chỉ xác nhận kết nối tới `xacminh-baomat.xyz` được mã hóa, KHÔNG hề chứng nhận đó là ngân hàng thật!',
      visibleNodes: ['user', 'fake'],
      highlight: ['fake'],
      packets: [
        { from: 'user', to: 'fake', type: 'request', label: 'Mở trang giống hệt giao diện ngân hàng' },
        { from: 'fake', to: 'user', type: 'error', label: 'HTTPS xanh rờn — nhưng chủ là evil.xyz!' },
      ],
      metrics: { 'Chi phí làm HTTPS giả': '0 đồng (Let\'s Encrypt)', 'Mật khẩu + OTP': 'Rơi thẳng vào tay hacker' },
    },
    {
      title: 'Chiêu cao cấp (AiTM): Kể cả SMS OTP cũng bị đánh cắp theo thời gian thực!',
      shortTitle: 'Vượt SMS OTP',
      phase: 'problem',
      body: 'Web giả đóng vai **Reverse Proxy ở giữa (Adversary-in-the-Middle)**: ngay giây nạn nhân gõ mật khẩu và mã SMS OTP vào trang giả, máy chủ hacker chuyển thẳng sang ngân hàng thật trong 0.5 giây và **cướp luôn Session Cookie hợp lệ**!',
      visibleNodes: ['user', 'fake', 'real'],
      highlight: ['fake', 'real'],
      packets: [
        { from: 'user', to: 'fake', type: 'error', label: 'Gửi Mật khẩu + SMS OTP 849201' },
        { from: 'fake', to: 'real', type: 'error', label: 'Chuyển tiếp ngay sang ngân hàng thật!' },
        { from: 'real', to: 'fake', type: 'error', label: 'Set-Cookie phiên thật → Hacker chiếm tài khoản!' },
      ],
      metrics: { 'SMS OTP chặn được AiTM?': 'KHÔNG!', 'Thiệt hại': 'Mất sạch tiền dù có 2FA SMS' },
    },
    {
      title: 'Kỹ năng sống còn: Đọc tên miền từ dấu `/` ĐẦU TIÊN ngược sang trái!',
      shortTitle: 'Đọc đúng URL',
      phase: 'solution',
      body: 'Để đọc đúng chủ sở hữu URL `https://vietcombank.com.vn.xacminh-baomat.xyz/login`: tìm dấu `/` đầu tiên sau `https://` → nhìn ngay phần đứng trước nó là **`xacminh-baomat.xyz`**! Phần `vietcombank.com.vn.` phía trước chỉ là tên phụ (subdomain) do kẻ sở hữu `xacminh-baomat.xyz` tự đặt miễn phí!',
      visibleNodes: ['user', 'fake', 'real'],
      highlight: ['user', 'real'],
      packets: [
        { from: 'user', to: 'real', type: 'response', label: 'Chỉ gõ trực tiếp vietcombank.com.vn / mở App thật' },
      ],
      metrics: { 'Tên miền thật của link bẫy': 'xacminh-baomat.xyz', 'Trình duyệt hiện Punycode': 'xn--...' },
    },
    {
      title: 'Phòng thủ tổ chức & Tương lai chống Phishing: DMARC + Passkey (WebAuthn)',
      shortTitle: 'DMARC+Passkey',
      phase: 'solution',
      body: '(1) Doanh nghiệp cấu hình **SPF + DKIM + DMARC (`p=reject`)** trên DNS để Gmail/Outlook tự động tiêu hủy email giả mạo tên miền công ty. (2) Chuyển sang **Passkey / WebAuthn (FIDO2)**: trình duyệt khóa chặt mật mã vào **Origin thật (`vietcombank.com.vn`)** — trên trang giả `xacminh-baomat.xyz`, Passkey **từ chối ký hoàn toàn**, chặn đứng cả tấn công AiTM!',
      visibleNodes: ['user', 'fake', 'real'],
      highlight: ['user', 'real'],
      packets: [
        { from: 'user', to: 'fake', type: 'lost', label: 'Passkey: Sai Origin → TỪ CHỐI ĐĂNG NHẬP!' },
        { from: 'user', to: 'real', type: 'response', label: 'Passkey khớp Origin thật → An toàn 100%!' },
      ],
      metrics: { 'Chống giả Email': 'SPF + DKIM + DMARC', 'Chống Phishing tuyệt đối': 'Passkey (WebAuthn)' },
    },
    {
      title: 'Tóm tắt: Con người dễ bị lừa, hãy để Mật mã học (Passkey) & DNS bảo vệ!',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Đừng bao giờ tin vào hình ảnh ổ khóa hay SMS OTP đơn thuần. Hãy luyện thói quen đọc đúng **tên miền gốc**, bật **DMARC** cho email doanh nghiệp, và triển khai **Passkey / WebAuthn** để biến Phishing thành bất khả thi!',
      visibleNodes: ['user', 'real'],
      highlight: ['user', 'real'],
      packets: [
        { from: 'user', to: 'real', type: 'response', label: 'Origin-bound Passkey + DMARC p=reject' },
      ],
      metrics: { 'Tỷ lệ bị lừa với Passkey': '≈ 0%' },
    },
  ],
  theory: {
    intro:
      'Con người luôn là mắt xích dễ bị khai thác nhất trong an ninh mạng. Hiểu đúng cấu trúc tên miền URL, cơ chế Punycode/Homograph và kiến trúc phòng thủ bằng DMARC + Passkey giúp bảo vệ cả bản thân lẫn hàng triệu khách hàng của hệ thống bạn xây dựng.',
    beginnerAnalogy: {
      headline: 'Subdomain giả giống như biển hiệu "NGÂN HÀNG VIETCOMBANK (chi nhánh quán phở Tí)" — tên chủ thật luôn nằm ở cuối!',
      story:
        '- Trong địa chỉ nhà Việt Nam, đơn vị lớn nhất nằm ở cuối (`Số 5, ngõ 10, quận Cầu Giấy, Hà Nội`). Tên miền Internet cũng đọc theo thứ tự **từ PHẢI sang TRÁI**!\n- Khi kẻ lừa đảo mua tên miền rẻ tiền `evil.xyz`, hắn có toàn quyền tạo vô số phòng con đứng phía trước như `vietcombank.com.vn.evil.xyz` hay `login.momo.vn.evil.xyz`.\n- Còn **Passkey (WebAuthn)** giống như chiếc chìa khóa thông minh gắn chip GPS: dù kẻ lừa đảo có xây một tòa nhà giống hệt ngân hàng 100% ở một mảnh đất khác (`evil.xyz`), chiếc chìa khóa kiểm tra tọa độ đất thấy sai địa chỉ thật nên **nhất quyết không chịu vặn mở cửa**!',
      mapping: [
        { realLife: 'Chủ sở hữu mảnh đất (đứng sát bên trái dấu `/` đầu tiên)', techConcept: 'Registrable Domain (eTLD+1)', meaning: 'Phần quyết định AI thực sự làm chủ website (ví dụ `evil.xyz`, `vietcombank.com.vn`).' },
        { realLife: 'Chữ giả nhìn bằng mắt thường giống hệt chữ thật', techConcept: 'IDN Homograph (`xn--` Punycode)', meaning: 'Dùng ký tự bảng chữ cái khác (như `а` Cyrillic) giả dạng chữ Latin (`a`).' },
        { realLife: 'Kiểm tra dấu mộc bưu điện chống thư giả danh công ty', techConcept: 'SPF + DKIM + DMARC', meaning: '3 bản ghi DNS xác thực máy chủ gửi email và chỉ thị hộp thư từ chối email giả mạo.' },
        { realLife: 'Chìa khóa chỉ mở khi đúng tọa độ tòa nhà thật', techConcept: 'Passkey / WebAuthn (Origin Binding)', meaning: 'Trình duyệt chỉ ký thách thức xác thực cho đúng tên miền gốc đã đăng ký, chống cả AiTM.' },
      ],
    },
    sections: [
      {
        heading: 'Giải phẫu 4 chiêu trò giả mạo URL kinh điển',
        paragraphs: [
          'Hãy luyện phản xạ "mổ xẻ URL" để không bao giờ bị đánh lừa dù chỉ trong 1 giây mất cảnh giác:',
        ],
        table: {
          headers: ['Chiêu trò', 'Ví dụ URL giả mạo', 'Chủ sở hữu THẬT sự', 'Cách nhận diện nhanh'],
          rows: [
            ['**Subdomain giả**', '`https://vietcombank.com.vn.auth-check.xyz/login`', '`auth-check.xyz`', 'Tìm dấu `/` đầu tiên sau `https://`, lùi sang trái đúng phần tên miền cuối cùng!'],
            ['**Typosquatting**', '`https://vietcornbank.com.vn` (`r`+`n` giống `m`!) hoặc `g00gle.com`', '`vietcornbank.com.vn`', 'Đọc từng chữ cái, tránh bấm link trong SMS/Email — tự mở Bookmark/App chính thức.'],
            ['**Homograph (IDN)**', '`https://аррӏе.com` (ký tự Cyrillic → Punycode `xn--80ak6aa92e.com`)', '`xn--80ak6aa92e.com`', 'Trình duyệt hiện đại tự đổi tên miền trộn bảng chữ cái sang dạng `xn--...` để cảnh báo!'],
            ['**Chiêu ký tự `@` (Userinfo)**', '`https://vietcombank.com.vn@evil.xyz/login`', '`evil.xyz`!', 'Theo chuẩn RFC 3986, mọi thứ đứng TRƯỚC dấu `@` chỉ là `username` bị trình duyệt bỏ qua; máy chủ thật nằm SAU dấu `@`!'],
          ],
        },
      },
      {
        heading: 'Bộ ba bản ghi DNS chống giả mạo Email thương hiệu: SPF + DKIM + DMARC',
        paragraphs: [
          'Nếu bạn xây dựng một doanh nghiệp/ứng dụng có gửi email cho khách hàng, bắt buộc phải cấu hình đủ 3 bản ghi TXT trên DNS của tên miền:',
        ],
        code: {
          language: 'text',
          caption: 'Cấu hình DNS chuẩn bảo vệ tên miền shop.vn chống kẻ xấu giả mạo gửi email',
          content: `# 1. SPF (Sender Policy Framework): Danh sách IP/dịch vụ được phép gửi mail nhân danh shop.vn
shop.vn.               TXT "v=spf1 include:_spf.google.com include:amazonses.com -all"

# 2. DKIM (DomainKeys Identified Mail): Chữ ký số công khai đảm bảo email không bị sửa trên đường đi
s1._domainkey.shop.vn. TXT "v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8A..."

# 3. DMARC: Chính sách xử lý khi email KHÔNG đạt SPF/DKIM (reject = tiêu hủy thẳng tay!)
_dmarc.shop.vn.        TXT "v=DMARC1; p=reject; rua=mailto:dmarc-reports@shop.vn; pct=100"`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Trò lừa "Tin nhắn SMS Brandname giả" bằng trạm phát sóng BTS giả (IMSI Catcher)',
        scenario: 'Kẻ lừa đảo chở trạm phát sóng di động giả chạy quanh khu dân cư, chèn tin nhắn giả mạo xuất hiện NẰM CHUNG LUỒNG (cùng khung hội thoại) với tin nhắn thật của ngân hàng!',
        impact: 'Nạn nhân thấy tin nhắn nằm ngay dưới lịch sử biến động số dư thật của ngân hàng nên tin sái cổ và bấm vào link Phishing!',
        mitigation: 'Các ngân hàng Việt Nam hiện đã **ngừng gửi đường link đăng nhập qua SMS** và chuyển thông báo biến động sang **OTT bên trong ứng dụng ngân hàng**; khách hàng tuyệt đối không bấm link trong SMS kể cả nằm chung luồng Brandname!',
      },
      {
        title: 'Triển khai `DMARC p=reject` ngay lập tức khi chưa kiểm kê đủ dịch vụ gửi mail',
        scenario: 'Admin đặt ngay `p=reject` nhưng quên mất bộ phận Marketing đang dùng Mailchimp và bộ phận Kế toán đang dùng phần mềm xuất hóa đơn điện tử gửi mail bằng tên miền công ty.',
        impact: 'Toàn bộ hóa đơn điện tử và email xác nhận đơn hàng của công ty bị Gmail/Yahoo chặn xóa mất sạch!',
        mitigation: 'Triển khai DMARC theo 3 giai đoạn: `p=none` (chỉ thu báo cáo `rua` để kiểm kê mọi hệ thống gửi mail hợp lệ) → `p=quarantine` (đưa vào Spam) → cuối cùng mới bật **`p=reject`**.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Thiết kế xác thực 2 yếu tố (2FA) chống Phishing cho tài khoản Admin/Nhân viên',
        junior: 'Bật SMS OTP hoặc Google Authenticator (TOTP 6 số) rồi nghĩ nhân viên sẽ không bao giờ bị lừa Phishing.',
        senior: 'Biết rõ cả SMS OTP lẫn TOTP 6 số đều bị vượt qua dễ dàng bởi **AiTM Phishing Proxy** → bắt buộc dùng **Passkey / FIDO2 Hardware Key (YubiKey)** (Phishing-resistant MFA) cho toàn bộ tài khoản Admin và hệ thống hạ tầng!',
      },
    ],
    myths: [
      {
        myth: 'Website có biểu tượng ổ khóa màu xanh/xám (`https://`) nghĩa là website chính chủ, an toàn không phải lừa đảo.',
        truth: 'Sai hoàn toàn! Hơn **80% website Phishing hiện nay đều có HTTPS** vì chứng chỉ DV TLS (Let\'s Encrypt) hoàn toàn miễn phí và cấp tự động cho bất kỳ ai sở hữu một tên miền giả mạo mới mua với giá 20.000đ. HTTPS chỉ mã hóa đường truyền, KHÔNG xác nhận sự lương thiện của chủ website!',
      },
    ],
    references: [
      { label: 'RFC 7489 — DMARC (Domain-based Message Authentication, Reporting, and Conformance)', url: 'https://datatracker.ietf.org/doc/html/rfc7489' },
      { label: 'W3C WebAuthn / Passkeys — Phishing-Resistant Authentication', url: 'https://www.w3.org/TR/webauthn-2/' },
    ],
  },
  realWorld: [
    {
      app: 'Google (85.000+ nhân viên) & Các ngân hàng số Việt Nam',
      tag: 'Passkey / FIDO2',
      title: 'Từ hàng trăm vụ bị lừa Phishing mỗi năm về con số 0 tròn trĩnh nhờ FIDO2 Security Keys',
      story:
        'Trước năm 2017, dù nhân viên Google rất am hiểu công nghệ và dùng TOTP 2FA, họ vẫn thỉnh thoảng bị dính các chiến dịch Phishing tinh vi. Kể từ khi Google bắt buộc toàn bộ 85.000+ nhân viên chuyển sang khóa bảo mật **FIDO2 / WebAuthn**, **số tài khoản nhân viên bị chiếm đoạt qua Phishing giảm xuống đúng 0 vụ**! Ngày nay công nghệ này đã phổ cập thành **Passkey** ngay trên Face ID / Vân tay điện thoại iPhone & Android.',
      takeaway: 'Chỉ có xác thực gắn chặt mật mã với tên miền (WebAuthn / Passkey) mới chống được Phishing một cách căn cơ.',
    },
  ],
  lab: {
    summary: 'Thực hành phân tích URL lừa đảo bằng Node.js `new URL()` (thấy rõ cách trình duyệt chuyển Homograph sang Punycode `xn--`) và tra cứu bản ghi DMARC thật của một tên miền lớn.',
    tools: ['Terminal', 'Node.js', 'nslookup / dig'],
    steps: [
      {
        title: 'Kiểm chứng cách bộ phân tích URL chuẩn giải mã chiêu `@` và Homograph Punycode',
        instruction: 'Chạy đoạn script Node.js sau để xem thực chất trình duyệt sẽ kết nối tới host nào.',
        command: 'node -e "[\'https://vietcombank.com.vn.evil.xyz/login\',\'https://vietcombank.com.vn@evil.xyz/login\',\'https://аррӏе.com\'].forEach(u=>console.log(u,\'==> HOST THAT:\',new URL(u).hostname));"',
        expectedOutput: 'URL 1 & 2 đều ra host thật thuộc `evil.xyz`; URL 3 dùng chữ Cyrillic tự lộ nguyên hình Punycode `xn--80ak6aa92e.com`!',
      },
      {
        title: 'Tra cứu bản ghi DMARC của một tên miền thật bằng `nslookup`',
        instruction: 'Chạy lệnh dưới đây để xem chính sách chống giả mạo email mà Google/GitHub đang áp dụng.',
        command: 'nslookup -type=txt _dmarc.github.com',
        expectedOutput: 'Hiện chuỗi `"v=DMARC1; p=reject; ..."` — mọi email giả danh github.com đều bị hộp thư tiêu hủy ngay!',
      },
    ],
    reflectionQuestions: [
      'Tại sao kể cả khi người dùng gõ tay 6 số TOTP từ app Google Authenticator, kẻ tấn công dùng AiTM Proxy vẫn chiếm được tài khoản, trong khi với Passkey thì lại thất bại?',
      'Nếu bạn quản trị tên miền cho một startup chưa gửi email marketing nào, bạn nên đặt bản ghi SPF và DMARC như thế nào để kẻ xấu không mượn danh công ty đi lừa đảo?',
    ],
  },
  quiz: [
    {
      id: 'm10-05-q1',
      kind: 'single',
      prompt: 'Trong đường dẫn `https://momo.vn.nhan-qua-tet.xyz/claim`, tên miền gốc thực sự sở hữu trang web này là gì?',
      options: ['momo.vn', 'nhan-qua-tet.xyz', 'claim', 'vn.nhan-qua-tet.xyz'],
      correctIndex: 1,
      explanation: 'Tìm dấu `/` đầu tiên sau `https://` và đọc ngược sang trái: phần registrable domain là `nhan-qua-tet.xyz`. Cụm `momo.vn.` chỉ là subdomain do kẻ lừa đảo tự đặt.',
    },
    {
      id: 'm10-05-q2',
      kind: 'single',
      prompt: 'Khi trình duyệt truy cập URL `https://vietcombank.com.vn@khuyenmai.xyz/login`, nó sẽ thực sự kết nối tới máy chủ nào?',
      options: [
        'vietcombank.com.vn',
        'khuyenmai.xyz (vì phần đứng trước dấu `@` chỉ là thông tin userinfo)',
        'Cả hai máy chủ cùng lúc',
        'Trình duyệt tự động chặn không thể phân tích',
      ],
      correctIndex: 1,
      explanation: 'Theo cấu trúc URL chuẩn `scheme://userinfo@host/path`, máy chủ thật sự nằm ngay sau ký tự `@` là `khuyenmai.xyz`.',
    },
    {
      id: 'm10-05-q3',
      kind: 'incident',
      context: 'Một nhân viên kế toán thấy email yêu cầu đăng nhập vào cổng ngân hàng. Cô cẩn thận kiểm tra thấy trên thanh địa chỉ có biểu tượng **ổ khóa HTTPS** nên yên tâm nhập mật khẩu và mã SMS OTP. 2 phút sau tài khoản công ty bị chuyển sạch tiền!',
      prompt: 'Nhận định nào sau đây giải thích ĐÚNG NHẤT lý do thất bại bảo mật?',
      options: [
        'Do giao thức HTTPS bị bẻ khóa toán học',
        'Ổ khóa HTTPS chỉ xác nhận đường truyền tới trang giả được mã hóa (hacker lấy chứng chỉ Let\'s Encrypt miễn phí trong 30s), còn SMS OTP đã bị trang giả (AiTM Proxy) chuyển tiếp ngay sang ngân hàng thật',
        'Do trình duyệt quên bật nén Brotli',
        'Do nhân viên dùng mạng Wi-Fi 5GHz thay vì 2.4GHz',
      ],
      correctIndex: 1,
      explanation: 'HTTPS không đồng nghĩa với "trang chính chủ", và SMS OTP không có ràng buộc tên miền (origin binding) nên bị AiTM Proxy vượt qua dễ dàng.',
    },
    {
      id: 'm10-05-q4',
      kind: 'single',
      prompt: 'Hiện tượng tên miền trên thanh địa chỉ bỗng hiển thị tiền tố `xn--...` (ví dụ `xn--80ak6aa92e.com`) là dấu hiệu của điều gì?',
      options: [
        'Website đang chạy trên giao thức HTTP/3 siêu tốc',
        'Mã hóa Punycode của một tên miền quốc tế (IDN) chứa ký tự không phải ASCII — thường bị lợi dụng trong tấn công giả mạo chữ giống nhau (Homograph Attack)',
        'Tên miền chính thức của các ngân hàng nhà nước',
        'Lỗi hết hạn chứng chỉ TLS',
      ],
      correctIndex: 1,
      explanation: 'Punycode (`xn--`) là cách DNS biểu diễn ký tự Unicode; trình duyệt cố tình hiển thị dạng `xn--` khi phát hiện nghi vấn Homograph để cảnh báo người dùng.',
    },
    {
      id: 'm10-05-q5',
      kind: 'single',
      prompt: 'Tại sao **Passkey / WebAuthn (FIDO2)** có thể chặn đứng cả những cuộc tấn công Phishing tinh vi nhất (AiTM Proxy)?',
      options: [
        'Vì Passkey gửi mã OTP dài 20 chữ số qua SMS',
        'Vì Passkey khóa chặt mật mã vào **Origin thật** (Origin Binding) do trình duyệt xác minh — khi đứng trên trang giả mạo khác tên miền, thiết bị từ chối tạo chữ ký xác thực',
        'Vì Passkey tự động chặn mọi email lạ trong Gmail',
        'Vì Passkey không cần kết nối Internet',
      ],
      correctIndex: 1,
      explanation: 'Trình duyệt tự lấy Origin thật trên thanh địa chỉ đưa vào phép ký mật mã WebAuthn, nên dù giao diện giả giống thật 100%, Passkey cũng tuyệt đối không phản hồi cho tên miền giả.',
    },
  ],
  interview: [
    {
      question: 'Phân biệt ngắn gọn vai trò của **SPF**, **DKIM** và **DMARC** trong bảo vệ email tên miền doanh nghiệp?',
      answer:
        '**SPF** công bố danh sách địa chỉ IP/máy chủ nào được phép gửi email cho tên miền; **DKIM** gắn chữ ký mật mã vào nội dung/header email để chứng minh email không bị sửa đổi và đúng từ tổ chức ký; còn **DMARC** là chính sách gắn kết 2 cơ chế trên (yêu cầu khớp domain ở trường `From:` — Alignment) và ra lệnh cho máy chủ nhận biết phải làm gì (`none`, `quarantine`, `reject`) khi email không hợp lệ, đồng thời gửi báo cáo ngược về cho chủ tên miền.',
    },
  ],
  deliverable: {
    title: 'Kế hoạch bảo vệ thương hiệu & khách hàng chống Phishing cho một ví điện tử',
    brief: `Bạn là Security Engineer của một ví điện tử dùng tên miền \`vpay.vn\`. Gần đây xuất hiện nhiều website giả dạng \`vpay.vn.qua-tang.xyz\` và email giả mạo \`support@vpay.vn\`.
Hãy đề xuất kế hoạch 3 mũi nhọn:
1) Ngăn chặn giả mạo Email bằng DNS (viết mẫu 3 bản ghi SPF, DKIM, DMARC và lộ trình triển khai).
2) Chống đánh cắp phiên qua AiTM Phishing cho khách hàng và nhân viên nội bộ (chọn cơ chế xác thực nào?).
3) Cảnh báo & giám sát sớm các tên miền giả mạo mới đăng ký (Certificate Transparency Logs).`,
    rubric: [
      '35% Cấu hình đúng bộ 3 SPF, DKIM và lộ trình DMARC (`p=none` → `quarantine` → `reject`)',
      '35% Đề xuất chuyển sang Passkey/WebAuthn (origin-bound) cho nhân viên & giao dịch nhạy cảm thay vì chỉ phụ thuộc SMS OTP',
      '30% Nêu được giải pháp giám sát chủ động (Certificate Transparency logs phát hiện chứng chỉ TLS mới cấp cho tên miền gần giống `vpay`) và quy tắc không gửi link đăng nhập qua SMS',
    ],
    sampleSolution: `- **1) Bảo vệ Email (DNS):** Cấu hình SPF liệt kê đúng mail server hợp lệ (\`-all\`), bật ký DKIM 2048-bit, triển khai DMARC theo 3 bước: \`p=none\` (2 tuần đọc báo cáo \`rua\`) → \`p=quarantine\` → \`p=reject\`.\n- **2) Xác thực chống Phishing:** Triển khai bắt buộc **Passkey / FIDO2** (có Origin Binding) cho 100% tài khoản nhân viên/Admin và hỗ trợ Passkey + xác thực sinh trắc học trong app cho khách hàng.\n- **3) Giám sát & Quy trình:** Theo dõi **Certificate Transparency (CT) Logs** (như crt.sh / Certstream) để phát hiện ngay trong vài phút khi kẻ xấu vừa xin chứng chỉ TLS cho tên miền chứa chữ \`vpay\`, đồng thời công bố chính sách **không bao giờ gửi link đăng nhập qua SMS** để giáo dục khách hàng.`,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Nếu công ty bạn có một tên miền phụ chỉ dùng làm thương hiệu/redirect (ví dụ `vpay-promo.vn`) và KHÔNG BAO GIỜ gửi email từ tên miền đó, có cần cấu hình SPF và DMARC cho nó không?',
      expectedPoints: 'CỰC KỲ CẦN! Kẻ lừa đảo rất thích lợi dụng các tên miền phụ không gửi mail (parked domains) chưa đặt SPF/DMARC để giả mạo gửi email lừa đảo! Phải đặt ngay bộ khóa cứng: SPF `v=spf1 -all` (cấm mọi IP gửi mail) và DMARC `v=DMARC1; p=reject;`.',
    },
    {
      role: 'Tech Lead',
      question: 'Vì sao việc theo dõi **Certificate Transparency (CT) Logs** lại giúp phát hiện nhanh website Phishing giả mạo thương hiệu của bạn?',
      expectedPoints: 'Vì trình duyệt Chrome/Safari bắt buộc mọi chứng chỉ TLS hợp lệ phải được ghi công khai vào sổ cái Certificate Transparency. Do kẻ lừa đảo ngày nay hầu như luôn xin chứng chỉ HTTPS cho tên miền giả (`vpay-login.xyz`), hệ thống giám sát CT Logs của ta có thể báo động ngay khi tên miền giả vừa ra đời — thậm chí trước khi kẻ xấu kịp gửi 1 tin nhắn lừa đảo nào!',
    },
  ],
};
