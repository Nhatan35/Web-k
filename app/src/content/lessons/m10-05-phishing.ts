import type { Lesson } from '../../types';

export const m10_05_phishing: Lesson = {
  slug: 'm10-05-phishing',
  module: 10,
  order: 5,
  code: '10.5',
  title: 'Lừa đảo Phishing & Giả mạo tên miền',
  subtitle: 'Giải mã chiêu trò Typosquatting, Homograph Attack (Punycode xn--), Evilginx AiTM vượt SMS OTP, bẫy phân tích URL gây SSRF (169.254.169.254) và phòng thủ tận gốc bằng DMARC + Passkey/WebAuthn.',
  minutes: 22,
  level: 'beginner',
  simulator: 'security-headers',
  practicalGoal: {
    goal: 'Đọc chuẩn 100% chủ sở hữu thật của mọi URL đánh lừa (kể cả ký tự `@`, Punycode, subdomain giả), cấu hình bộ ba DNS SPF/DKIM/DMARC chống giả mạo email doanh nghiệp, chặn lỗ hổng URL Parser / SSRF và thiết kế đăng nhập chống Phishing bằng Passkey (WebAuthn).',
    applications: [
      {
        situation: 'Nhận SMS/Email mạo danh ngân hàng, ví điện tử, cơ quan thuế hoặc đối tác báo "tài khoản sắp bị khóa, bấm link xác minh ngay"',
        howYouUseIt: 'Áp dụng quy tắc đọc tên miền ngược từ dấu `/` đầu tiên sang trái, nhận diện ngay bẫy subdomain giả, ký tự `@` và ổ khóa HTTPS giả tạo để bảo vệ bản thân và hướng dẫn người thân.',
      },
      {
        situation: 'Khách hàng phàn nàn nhận được email lừa đảo gửi từ đúng địa chỉ `support@tencongty.vn` của công ty bạn',
        howYouUseIt: 'Cấu hình đầy đủ bộ ba bản ghi DNS **SPF + DKIM + DMARC** theo lộ trình `p=none` → `p=quarantine` → `p=reject` để Gmail/Outlook tự động tiêu hủy mọi email giả danh thương hiệu.',
      },
      {
        situation: 'Xây tính năng cho người dùng nhập URL (tải ảnh đại diện, đăng ký Webhook) hoặc nâng cấp xác thực 2FA cho nhân viên/Admin',
        howYouUseIt: 'Triển khai **Passkey / FIDO2** (có Origin Binding chống cả Evilginx AiTM Proxy) và dùng bộ phân tích URL chuẩn + chặn dải IP nội bộ (`169.254.169.254`, `127.0.0.1`, `10.0.0.0/8`) chống SSRF.',
      },
    ],
    usedBy: ['Backend Developer', 'Security Engineer', 'DevOps / SysAdmin', 'Mọi người dùng Internet'],
  },
  outcomes: [
    'Đọc chính xác 100% **tên miền gốc (Registrable Domain / eTLD+1)** trong mọi URL đánh lừa phức tạp (subdomain giả, Typosquatting, ký tự `@`, IDN Homograph `xn--`)',
    'Giải thích cơ chế tấn công **Evilginx AiTM Reverse Proxy** đánh cắp cả Mật khẩu, SMS OTP lẫn Session Cookie trong thời gian thực — và hiểu vì sao ổ khóa HTTPS KHÔNG chứng minh trang chính chủ',
    'Biết cách bảo vệ tên miền email doanh nghiệp bằng **SPF + DKIM + DMARC** và phòng thủ sai lệch phân tích URL (URL Parser Confusion / **SSRF** vào `169.254.169.254`)',
    'Giải thích được vì sao **Passkey / WebAuthn (FIDO2)** chống Phishing gần như tuyệt đối nhờ ràng buộc tên miền mật mã (**Origin Binding**)',
  ],
  nodes: [
    { id: 'attacker', kind: 'attacker', label: 'Kẻ lừa đảo', sublabel: 'Gửi SMS/Email giả mạo', x: 140, y: 105 },
    { id: 'user', kind: 'phone', label: 'Nạn nhân', sublabel: 'Bấm link bank.vn.evil.xyz', x: 140, y: 345 },
    { id: 'dns', kind: 'dns', label: 'DNS & CT Logs', sublabel: 'SPF / DKIM / DMARC', x: 500, y: 105 },
    { id: 'fake', kind: 'attacker', label: 'Evilginx AiTM Proxy', sublabel: 'bank.vn.evil.xyz (có HTTPS!)', x: 500, y: 345 },
    { id: 'real', kind: 'server', label: 'Ngân hàng thật', sublabel: 'vietcombank.com.vn', x: 850, y: 225 },
  ],
  edges: [
    { from: 'attacker', to: 'user', label: 'SMS/Email: Khóa tài khoản sau 15 phút!', dashed: true },
    { from: 'attacker', to: 'dns', label: 'Kiểm tra SPF/DKIM/DMARC', dashed: true },
    { from: 'user', to: 'fake', label: 'Nhập mật khẩu + SMS OTP' },
    { from: 'fake', to: 'real', label: 'AiTM: Đẩy ngay OTP sang Bank thật!', dashed: true },
    { from: 'user', to: 'real', label: 'Passkey khớp Origin thật' },
  ],
  steps: [
    {
      title: 'Cái bẫy tâm lý: Tin nhắn tạo hoảng loạn "Tài khoản sắp bị khóa sau 15 phút!"',
      shortTitle: 'Bẫy tâm lý',
      phase: 'problem',
      body: 'Hầu hết các vụ mất tiền không bắt đầu bằng việc bẻ khóa thuật toán mã hóa, mà bắt đầu từ một SMS, Zalo hoặc Email đánh thẳng vào sự vội vàng: *"Phát hiện giao dịch lạ 25.000.000đ — bấm ngay vào `https://vietcombank.com.vn.xacminh-nhanh.xyz/login` để hủy trong 5 phút!"*.',
      visibleNodes: ['attacker', 'user'],
      highlight: ['attacker', 'user'],
      packets: [
        { from: 'attacker', to: 'user', type: 'error', label: 'SMS giả: vietcombank.com.vn.xacminh-nhanh.xyz' },
      ],
      metrics: { 'Kỹ thuật': 'Social Engineering + Gây gấp gáp', 'Mục tiêu': 'Tắt tư duy kiểm chứng URL' },
    },
    {
      title: 'Chiêu hóa trang tên miền: Subdomain giả, Typosquatting & Homograph (`xn--`)',
      shortTitle: 'Hóa trang URL',
      phase: 'problem',
      body: 'Kẻ lừa đảo mua một tên miền giá 25.000đ như `xacminh-nhanh.xyz` rồi tạo subdomain y hệt tên ngân hàng đứng phía trước. Tinh vi hơn, chúng dùng **Typosquatting** (`vietcornbank.com.vn` — ghép `r`+`n` giống `m`) hoặc **Homograph Attack** (dùng chữ `а` tiếng Nga trông y hệt chữ `a` tiếng Anh — máy tính mã hóa thành Punycode `xn--...`).',
      callouts: [
        {
          kind: 'key',
          title: 'Bẫy ký tự @ ít người biết',
          text: 'Trong URL `https://vietcombank.com.vn@evil.xyz/login`, theo chuẩn RFC 3986 mọi thứ trước dấu `@` chỉ là `userinfo` (tên đăng nhập), còn máy chủ THẬT trình duyệt kết nối tới nằm SAU dấu `@` là `evil.xyz`!',
        },
      ],
      visibleNodes: ['attacker', 'user', 'fake'],
      highlight: ['fake'],
      packets: [
        { from: 'user', to: 'fake', type: 'request', label: 'Bấm link → Trình duyệt đi thẳng tới evil.xyz!' },
      ],
      metrics: { 'Tên miền thật': 'xacminh-nhanh.xyz', 'Mã Punycode': 'xn--80ak6aa92e.com' },
    },
    {
      title: 'Cạm bẫy "Ổ khóa HTTPS": Hơn 80% trang lừa đảo NGÀY NAY đều có HTTPS!',
      shortTitle: 'Ổ khóa giả',
      phase: 'problem',
      body: 'Nhiều người được dạy từ 10 năm trước rằng *"thấy `https://` có ổ khóa là an toàn"*. Thực tế ngày nay hoàn toàn ngược lại: kẻ lừa đảo xin miễn phí chứng chỉ **Let\'s Encrypt** cho tên miền giả `xacminh-nhanh.xyz` chỉ trong **30 giây**! Ổ khóa chỉ xác nhận kết nối tới `xacminh-nhanh.xyz` được mã hóa, KHÔNG hề chứng minh đó là ngân hàng thật!',
      callouts: [
        {
          kind: 'myth',
          title: 'Xóa bỏ lầm tưởng chết người',
          text: 'Ổ khóa HTTPS trên thanh địa chỉ chỉ có nghĩa là "đường ống nối tới tên miền đang hiện trên thanh địa chỉ được mã hóa" — nếu tên miền đó là của kẻ trộm thì bạn đang gửi mật khẩu cho kẻ trộm một cách… bảo mật!',
        },
      ],
      visibleNodes: ['user', 'fake'],
      highlight: ['fake'],
      packets: [
        { from: 'fake', to: 'user', type: 'error', label: 'TLS 1.3 hợp lệ — nhưng chủ là xacminh-nhanh.xyz!' },
      ],
      metrics: { 'Chi phí chứng chỉ HTTPS': '0 đồng (Let\'s Encrypt)', 'Trang Phishing có HTTPS': '> 80%' },
    },
    {
      title: 'Chiêu cao cấp — Evilginx AiTM: Đánh cắp cả Mật khẩu, SMS OTP lẫn Session Cookie!',
      shortTitle: 'Evilginx AiTM',
      phase: 'problem',
      body: 'Công cụ như **Evilginx** dựng trang giả làm **Reverse Proxy đứng giữa (Adversary-in-the-Middle)**. Ngay giây nạn nhân gõ mật khẩu và mã SMS OTP (hoặc 6 số Google Authenticator) vào `bank.vn.evil.xyz`, Evilginx chuyển tiếp ngay sang ngân hàng thật trong 0.5 giây → ngân hàng thật trả về **Session Cookie đăng nhập hợp lệ**, và Evilginx chép luôn Cookie đó cho hacker chiếm toàn quyền tài khoản!',
      visibleNodes: ['user', 'fake', 'real'],
      highlight: ['fake', 'real'],
      packets: [
        { from: 'user', to: 'fake', type: 'error', label: 'Nhập Pass + SMS OTP 849201' },
        { from: 'fake', to: 'real', type: 'error', label: 'Evilginx chuyển tiếp ngay sang Bank thật!' },
        { from: 'real', to: 'fake', type: 'error', label: 'Set-Cookie phiên thật → Hacker chiếm tài khoản!' },
      ],
      metrics: { 'SMS OTP chặn được AiTM?': 'KHÔNG!', 'TOTP 6 số chặn được?': 'KHÔNG!' },
    },
    {
      title: 'Kỹ năng 1 (Con người): Quy tắc 3 giây đọc đúng tên miền gốc trong mọi URL',
      shortTitle: 'Đọc đúng URL',
      phase: 'solution',
      body: 'Gặp bất kỳ URL dài ngoằng nào như `https://vietcombank.com.vn.xacminh-nhanh.xyz/login?next=vietcombank.com.vn`: (1) Tìm dấu `/` **ĐẦU TIÊN** sau `https://`, (2) Kiểm tra xem có dấu `@` trước dấu `/` không (nếu có, bỏ hết phần trước `@`), (3) Đọc ngược từ dấu `/` sang trái lấy đúng **tên miền gốc (eTLD+1)** → thấy ngay chủ thật là **`xacminh-nhanh.xyz`**!',
      visibleNodes: ['user', 'fake', 'real'],
      highlight: ['user', 'real'],
      packets: [
        { from: 'user', to: 'real', type: 'response', label: 'Bỏ qua link SMS → Tự mở App/Bookmark chính chủ!' },
      ],
      metrics: { 'Thứ tự đọc domain': 'Từ PHẢI sang TRÁI', 'Quy tắc vàng': 'Không bấm link đăng nhập từ SMS' },
    },
    {
      title: 'Kỹ năng 2 (Doanh nghiệp): Chặn email giả danh bằng bộ ba DNS SPF + DKIM + DMARC',
      shortTitle: 'SPF+DKIM+DMARC',
      phase: 'solution',
      body: 'Giao thức gửi email cổ điển (SMTP) vốn cho phép bất kỳ ai tự điền `From: support@bank.vn`. Để bịt lỗ hổng này, doanh nghiệp công bố 3 bản ghi TXT trên DNS: **SPF** liệt kê IP được phép gửi mail, **DKIM** gắn chữ ký số chống sửa nội dung, và **DMARC (`p=reject`)** ra lệnh cho Gmail/Outlook **tiêu hủy thẳng tay** mọi email giả mạo không khớp domain!',
      callouts: [
        {
          kind: 'good',
          title: 'Lộ trình bật DMARC không làm mất email thật',
          text: 'Luôn đi từ `p=none` (2–4 tuần thu báo cáo `rua` để kiểm kê đủ Mailchimp, hóa đơn điện tử...) → `p=quarantine` (đẩy vào Spam) → cuối cùng mới khóa cứng `p=reject`!',
        },
      ],
      visibleNodes: ['attacker', 'dns', 'user'],
      highlight: ['dns'],
      packets: [
        { from: 'attacker', to: 'dns', type: 'lost', label: 'Email giả support@bank.vn sai SPF/DKIM' },
        { from: 'dns', to: 'user', type: 'response', label: 'DMARC p=reject → Hộp thư tiêu hủy trước khi tới nạn nhân!' },
      ],
      metrics: { 'Xác thực IP': 'SPF', 'Chữ ký số': 'DKIM', 'Chính sách chặn': 'DMARC p=reject' },
    },
    {
      title: 'Kỹ năng 3 (Lập trình Backend): Đừng để URL lừa cả Server — Chống SSRF (`169.254.169.254`)!',
      shortTitle: 'Chống SSRF URL',
      phase: 'solution',
      body: 'Không chỉ mắt người bị lừa bởi URL — code Backend dùng Regex yếu kiểm tra URL do người dùng gửi lên (như tính năng tải ảnh từ link hay Webhook) cũng bị lừa y hệt! Hacker gửi `http://trusted.vn@169.254.169.254/latest/meta-data/` khiến Regex tưởng là `trusted.vn`, nhưng HTTP client thật lại gọi thẳng vào **AWS Metadata Service** nội bộ đánh cắp khóa IAM đám mây!',
      visibleNodes: ['attacker', 'real'],
      highlight: ['real'],
      packets: [
        { from: 'attacker', to: 'real', type: 'lost', label: 'URL @169.254.169.254 → Bị parser chuẩn & IP filter chặn!' },
      ],
      metrics: { 'Lỗ hổng': 'SSRF (OWASP Top 10)', 'IP Cloud nhạy cảm': '169.254.169.254' },
    },
    {
      title: 'Kỹ năng 4 (Vũ khí tối thượng): Passkey / WebAuthn (FIDO2) — Khắc tinh của Evilginx!',
      shortTitle: 'Passkey FIDO2',
      phase: 'solution',
      body: 'Tại sao **Passkey** (Face ID / Vân tay / YubiKey theo chuẩn WebAuthn) diệt gọn cả tấn công Evilginx AiTM? Vì khi đăng nhập, chính **trình duyệt tự lấy Origin thật trên thanh địa chỉ** đưa vào phép ký mật mã khóa công khai (**Origin Binding**). Khi nạn nhân lỡ mở `bank.vn.evil.xyz`, trình duyệt thấy Origin không khớp `vietcombank.com.vn` nên **từ chối ký hoàn toàn** — hacker không lấy được gì dù nạn nhân có mất cảnh giác!',
      callouts: [
        {
          kind: 'changed',
          title: 'Bước ngoặt của xác thực hiện đại',
          text: 'Mật khẩu + SMS OTP/TOTP trông cậy vào việc *con người không bấm nhầm link*. Passkey chuyển trách nhiệm kiểm tra tên miền sang *mật mã học bên trong trình duyệt* — tỷ lệ dính Phishing giảm xuống gần 0%!',
        },
      ],
      visibleNodes: ['user', 'fake', 'real'],
      highlight: ['user', 'real'],
      packets: [
        { from: 'user', to: 'fake', type: 'lost', label: 'Passkey: Sai Origin (evil.xyz ≠ bank.vn) → TỪ CHỐI KÝ!' },
        { from: 'user', to: 'real', type: 'response', label: 'Passkey khớp Origin thật → Đăng nhập an toàn 100%!' },
      ],
      metrics: { 'Chống Evilginx AiTM': 'Tuyệt đối (Origin Binding)', 'Google áp dụng': '0 vụ bị Phishing / 85k+ nhân viên' },
    },
    {
      title: 'Tóm tắt: Bảo vệ đa lớp từ Con người → DNS → Code Backend → Mật mã Passkey',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Đừng đặt cược an toàn vào biểu tượng ổ khóa hay SMS OTP. Hãy kết hợp 4 lớp phòng thủ: (1) Đọc đúng tên miền gốc từ phải sang trái, (2) Khóa email thương hiệu bằng SPF+DKIM+DMARC và theo dõi CT Logs, (3) Phân tích URL chuẩn & chặn IP nội bộ chống SSRF ở Backend, (4) Nâng cấp lên **Passkey / WebAuthn**!',
      visibleNodes: ['user', 'dns', 'real'],
      highlight: ['dns', 'real', 'user'],
      packets: [
        { from: 'user', to: 'real', type: 'response', label: 'DMARC p=reject + CT Monitoring + Passkey FIDO2' },
      ],
      metrics: { 'Tỷ lệ bị Phishing với Passkey': '≈ 0%', 'Phòng thủ toàn diện': '4 lớp đồng bộ' },
    },
  ],
  theory: {
    intro:
      'Trong an ninh mạng, con người và các bộ phân tích URL cẩu thả là hai mục tiêu dễ bị khai thác nhất. Hiểu tường tận cấu trúc tên miền URL, cơ chế tấn công Evilginx AiTM Proxy, sự tương đồng với lỗ hổng SSRF ở phía Backend, và cách phòng thủ bằng DNS (SPF/DKIM/DMARC) + mật mã học (Passkey/WebAuthn) sẽ giúp bạn xây dựng hệ thống miễn nhiễm trước phần lớn chiến dịch lừa đảo hiện đại.',
    beginnerAnalogy: {
      headline: 'Subdomain giả giống như biển hiệu "NGÂN HÀNG VIETCOMBANK (chi nhánh quán phở Tí)" — tên chủ thật luôn nằm ở cuối!',
      story:
        '- Trong địa chỉ nhà Việt Nam, đơn vị lớn nhất luôn nằm ở cuối (`Số 5, ngõ 10, quận Cầu Giấy, Hà Nội`). Tên miền Internet cũng đọc theo thứ tự **từ PHẢI sang TRÁI**!\n- Khi kẻ lừa đảo mua tên miền rẻ tiền `evil.xyz`, hắn có toàn quyền tự tạo hàng nghìn tên phụ phía trước như `vietcombank.com.vn.evil.xyz` hay `login.momo.vn.evil.xyz`.\n- **Ổ khóa HTTPS** chỉ giống như xe bọc thép chở phong bì: nếu địa chỉ ghi trên xe là nhà kẻ trộm (`evil.xyz`), xe bọc thép vẫn giao nguyên vẹn mật khẩu của bạn vào tay kẻ trộm!\n- **SPF/DKIM/DMARC** giống như hệ thống đóng dấu mộc bưu điện và danh bạ bưu cục chính thức giúp người nhận vứt thẳng thư giả mạo thương hiệu vào thùng rác.\n- Còn **Passkey (WebAuthn)** giống như chiếc chìa khóa thông minh gắn chip GPS: dù kẻ lừa đảo xây một tòa nhà ngân hàng giả giống hệt 100% ở một mảnh đất khác (`evil.xyz`), chìa khóa kiểm tra tọa độ đất thấy sai địa chỉ thật nên **nhất quyết không chịu vặn mở cửa**!',
      mapping: [
        { realLife: 'Chủ mảnh đất (nằm sát bên trái dấu `/` đầu tiên)', techConcept: 'Registrable Domain (`eTLD+1`)', meaning: 'Phần quyết định AI thực sự làm chủ website (ví dụ `evil.xyz` thay vì `vietcombank.com.vn`).' },
        { realLife: 'Chữ giả nhìn bằng mắt thường giống hệt chữ thật', techConcept: 'IDN Homograph (`xn--` Punycode)', meaning: 'Dùng ký tự bảng chữ cái khác (như `а` Cyrillic) giả dạng chữ Latin (`a`).' },
        { realLife: 'Nhân viên cò mồi đứng giữa chuyển lời ngay lập tức', techConcept: 'Evilginx AiTM Reverse Proxy', meaning: 'Đánh cắp cả mật khẩu, SMS/TOTP OTP và Session Cookie hợp lệ theo thời gian thực.' },
        { realLife: 'Con dấu bưu điện chống thư mạo danh công ty', techConcept: 'SPF + DKIM + DMARC (`p=reject`)', meaning: '3 bản ghi DNS xác thực nguồn gửi email và yêu cầu hộp thư tiêu hủy email giả.' },
        { realLife: 'Chìa khóa gắn chip GPS chỉ mở đúng tọa độ thật', techConcept: 'Passkey / WebAuthn (Origin Binding)', meaning: 'Trình duyệt chỉ ký thách thức xác thực cho đúng tên miền gốc đã đăng ký, diệt gọn AiTM.' },
      ],
    },
    sections: [
      {
        heading: '1. Giải phẫu 5 chiêu trò giả mạo URL & Đánh lừa bộ phân tích (Phishing + SSRF)',
        paragraphs: [
          'Cấu trúc chuẩn của một URL theo RFC 3986 là `scheme://userinfo@host:port/path?query#fragment`. Kẻ tấn công lợi dụng sự thiếu chú ý của mắt người (gây Phishing) hoặc lỗ hổng dùng Regex sơ sài của lập trình viên (gây SSRF) qua 5 chiêu trò sau:',
        ],
        table: {
          headers: ['Chiêu trò', 'Ví dụ URL đánh lừa', 'Máy chủ THẬT kết nối tới', 'Cách nhận diện & chặn'],
          rows: [
            ['**Subdomain giả**', '`https://vietcombank.com.vn.auth-check.xyz/login`', '`auth-check.xyz`', 'Tìm dấu `/` đầu tiên sau `https://`, đọc ngược sang trái lấy eTLD+1!'],
            ['**Typosquatting**', '`https://vietcornbank.com.vn` (`r`+`n` giống `m`)', '`vietcornbank.com.vn`', 'Không bấm link trong tin nhắn; tự mở Bookmark hoặc App chính thức.'],
            ['**IDN Homograph**', '`https://аррӏе.com` (chữ Cyrillic → `xn--80ak6aa92e.com`)', '`xn--80ak6aa92e.com`', 'Trình duyệt đổi tên miền trộn bảng chữ cái sang dạng `xn--...` để cảnh báo.'],
            ['**Ký tự `@` (Userinfo)**', '`https://vietcombank.com.vn@evil.xyz/login`', '`evil.xyz`', 'Mọi thứ đứng TRƯỚC dấu `@` là `username` bị bỏ qua; host thật nằm SAU `@`!'],
            ['**SSRF Parser Trick**', '`http://trusted.vn@169.254.169.254/latest/meta-data/`', '`169.254.169.254` (AWS IMDS)', 'Dùng `new URL()` chuẩn, cấm userinfo, resolve DNS rồi chặn dải IP private/link-local!'],
          ],
        },
      },
      {
        heading: '2. Cơ chế Evilginx AiTM: Tại sao SMS OTP & TOTP 6 số không còn đủ an toàn?',
        paragraphs: [
          'Trước đây, nhiều doanh nghiệp tin rằng bật xác thực 2 bước (2FA) bằng SMS OTP hoặc ứng dụng Google Authenticator (TOTP 6 số) là đã miễn nhiễm với Phishing. Điều đó chỉ đúng với các trang Phishing tĩnh thời cũ (chỉ lưu mật khẩu vào database rồi để đó).',
          'Ngày nay, các bộ công cụ mã nguồn mở như **Evilginx** vận hành như một **Reverse Proxy (Adversary-in-the-Middle)** theo thời gian thực: khi nạn nhân truy cập `login.company.vn.evil.xyz`, Evilginx tải trực tiếp giao diện thật từ `login.company.vn` trả về cho nạn nhân (sửa lại tên miền trong các link).',
          'Khi nạn nhân gõ Mật khẩu và mã OTP 6 số, Evilginx chuyển tiếp sang máy chủ thật trong tích tắc, đợi máy chủ thật trả về header `Set-Cookie: session=...` rồi **cướp trọn Cookie phiên đã vượt qua 2FA**. Kẻ tấn công nhập Cookie đó vào trình duyệt của mình là vào thẳng tài khoản mà không cần hỏi lại OTP nữa!',
        ],
      },
      {
        heading: '3. Phòng thủ Email thương hiệu (SPF + DKIM + DMARC) & Chống SSRF bằng Code thực chiến',
        paragraphs: [
          'Để bảo vệ tổ chức toàn diện ở cả mặt trận Email giả mạo lẫn mặt trận Backend xử lý URL từ người dùng, dưới đây là mẫu cấu hình DNS chuẩn cho tên miền `shop.vn` kết hợp hàm xác thực URL an toàn chặn SSRF vào dải IP nội bộ (`169.254.169.254`, `127.0.0.1`, `10.0.0.0/8`):',
        ],
        code: {
          language: 'text',
          caption: 'Bộ ba bản ghi DNS chống giả mạo Email (SPF/DKIM/DMARC) + Mã kiểm tra URL chống SSRF (Node.js)',
          content: `# ===== 1. BỘ BA BẢN GHI DNS CHỐNG GIẢ MẠO EMAIL (shop.vn) =====
# SPF: Chỉ cho phép Google Workspace và Amazon SES gửi mail nhân danh shop.vn (-all = từ chối mọi IP khác)
shop.vn.               TXT "v=spf1 include:_spf.google.com include:amazonses.com -all"

# DKIM: Khóa công khai dùng để Gmail/Outlook kiểm tra chữ ký số của từng email
s1._domainkey.shop.vn. TXT "v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8A..."

# DMARC: Yêu cầu khớp domain From (Alignment) và tiêu hủy (p=reject) nếu sai SPF/DKIM!
_dmarc.shop.vn.        TXT "v=DMARC1; p=reject; sp=reject; rua=mailto:dmarc@shop.vn; pct=100"

# Lưu ý: Tên miền phụ KHÔNG gửi mail (parked domain) vẫn PHẢI khóa cứng:
# promo.shop.vn.       TXT "v=spf1 -all"
# _dmarc.promo.shop.vn. TXT "v=DMARC1; p=reject;"

# ===== 2. BACKEND VALIDATION CHỐNG LỪA URL & SSRF (AWS 169.254.169.254) =====
# async function assertSafeExternalUrl(rawUrl) {
#   const u = new URL(rawUrl);                          // Dùng WHATWG URL parser chuẩn, KHÔNG dùng Regex!
#   if (u.protocol !== "https:") throw Error("Chi cho phep HTTPS");
#   if (u.username || u.password) throw Error("Cam ky tu @ userinfo");
#   const { address } = await dns.promises.lookup(u.hostname);
#   // Chặn Loopback (127.0.0.0/8), Private (10/172.16/192.168) và Cloud Metadata (169.254.169.254)
#   if (/^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.|::1|fc|fd)/.test(address)) {
#     throw Error("Chan SSRF vao IP noi bo / Cloud Metadata: " + address);
#   }
#   return { url: u.toString(), resolvedIp: address };
# }`,
        },
      },
      {
        heading: '4. Tại sao Passkey / WebAuthn (FIDO2) là "viên đạn bạc" chống Phishing?',
        paragraphs: [
          'Khác với mật khẩu hay mã OTP 6 số (là những chuỗi tĩnh con người có thể đọc to hoặc gõ nhầm sang trang giả), **Passkey (chuẩn W3C WebAuthn / FIDO2)** dựa trên mật mã khóa công khai (Public-Key Cryptography) gắn chặt với tên miền (**Origin Binding**).',
          'Khi bạn đăng ký Passkey tại `vietcombank.com.vn`, điện thoại/khóa YubiKey sinh một cặp khóa: **Public Key** lưu trên server ngân hàng, còn **Private Key** nằm chết trong chip bảo mật (Secure Enclave / TPM) của thiết bị. Lúc đăng nhập, trình duyệt tự động đóng gói `origin: "https://vietcombank.com.vn"` vào dữ liệu cần ký.',
          'Nếu bạn lỡ bấm vào trang giả `vietcombank.com.vn.evil.xyz`, trình duyệt thấy Origin trên thanh địa chỉ là `evil.xyz` → tìm trong kho không thấy khóa nào khớp với `evil.xyz` → **không hiện lời mời ký và từ chối đăng nhập ngay lập tức**! Dù hacker dùng Evilginx AiTM tinh vi cỡ nào cũng bất lực hoàn toàn.',
        ],
      },
      {
        heading: '5. Giám sát chủ động bằng Certificate Transparency (CT) Logs',
        paragraphs: [
          'Một bí quyết thực chiến của các đội Security tại ngân hàng và ví điện tử là theo dõi sổ cái công khai **Certificate Transparency (CT) Logs** (ví dụ qua `crt.sh` hoặc dịch vụ Certstream).',
          'Vì trình duyệt Chrome và Safari bắt buộc mọi chứng chỉ TLS hợp lệ phải được ghi công khai vào sổ cái CT trước khi tin cậy, nên ngay giây phút kẻ lừa đảo vừa xin chứng chỉ Let\'s Encrypt cho tên miền mới mua như `vpay-xacminh-2025.xyz`, hệ thống giám sát của doanh nghiệp sẽ phát hiện và báo động trong vài phút — kịp thời gửi yêu cầu gỡ bỏ (takedown) và chặn tên miền trên Google Safe Browsing trước khi kẻ xấu kịp phát tán SMS!',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Trò lừa "SMS Brandname giả" chèn chung luồng tin nhắn ngân hàng bằng trạm BTS giả',
        scenario: 'Kẻ lừa đảo chở thiết bị trạm phát sóng di động giả (IMSI Catcher / Fake BTS) đi quanh khu dân cư, ép điện thoại gần đó hạ xuống sóng 2G và bắn tin nhắn giả mạo mang đúng tên Brandname ngân hàng.',
        impact: 'Điện thoại gom tin nhắn giả NẰM CHUNG KHUNG HỘI THOẠI với lịch sử biến động số dư thật trước đó, khiến nạn nhân tin tuyệt đối và bấm ngay vào link Phishing!',
        mitigation: 'Các ngân hàng Việt Nam hiện đã cam kết **ngừng gửi đường link đăng nhập qua SMS** và chuyển thông báo sang **OTT trong ứng dụng ngân hàng**; người dùng tuyệt đối không bấm link trong SMS kể cả nằm chung luồng thật.',
      },
      {
        title: 'Triển khai `DMARC p=reject` nóng vội làm "chết sạch" hóa đơn điện tử & email đối tác',
        scenario: 'Admin đặt ngay `p=reject` mà không kiểm kê trước rằng phòng Kế toán dùng bên thứ 3 xuất hóa đơn điện tử và phòng Marketing dùng Mailchimp gửi mail mang địa chỉ `@company.vn`.',
        impact: 'Gmail/Outlook thấy IP của phần mềm hóa đơn không nằm trong SPF và thiếu chữ ký DKIM nên tiêu hủy toàn bộ hóa đơn gửi cho khách hàng!',
        mitigation: 'Triển khai DMARC đúng 3 pha: `p=none` kèm địa chỉ `rua` đọc báo cáo XML trong 2–4 tuần để bổ sung đủ nguồn gửi hợp lệ → `p=quarantine` → cuối cùng mới bật `p=reject`.',
      },
      {
        title: 'Bẫy SSRF qua Redirect 302 và DNS Rebinding đánh cắp AWS IAM Credentials (`169.254.169.254`)',
        scenario: 'Backend đã kiểm tra URL đầu vào là `https://attacker.xyz/avatar.jpg` (IP công cộng hợp lệ), nhưng cho phép thư viện HTTP tự động đi theo lệnh `302 Redirect` sang `http://169.254.169.254/latest/meta-data/iam/security-credentials/`.',
        impact: 'Máy chủ tự đọc khóa bí mật tạm thời của AWS EC2 rồi trả về ảnh/lỗi cho kẻ tấn công chiếm toàn bộ hạ tầng Cloud!',
        mitigation: 'Tắt auto-redirect (hoặc kiểm tra lại IP đích ở MỖI bước redirect), nâng cấp AWS EC2 lên **IMDSv2** (bắt buộc kèm PUT token header) và chặn dải IP nội bộ tại cả tầng code lẫn tầng firewall egress.',
      },
      {
        title: 'Email Forwarding làm hỏng SPF — tại sao bắt buộc phải cấu hình CẢ DKIM?',
        scenario: 'Khách hàng đặt tự động chuyển tiếp (forward) email từ `ten@congty-a.vn` sang Gmail cá nhân. Khi máy chủ `congty-a.vn` chuyển tiếp thư của `shop.vn` sang Gmail, địa chỉ IP gửi tới Gmail giờ là IP của `congty-a.vn` (không có trong SPF của `shop.vn`).',
        impact: 'Kiểm tra SPF bị FAIL! Nếu `shop.vn` chỉ cài SPF mà quên cài DKIM, chính sách `DMARC p=reject` sẽ khiến Gmail xóa oan email hợp lệ bị chuyển tiếp!',
        mitigation: 'Luôn cấu hình **song song cả SPF lẫn DKIM**: vì chữ ký số DKIM nằm trong nội dung/header email nên vẫn sống sót nguyên vẹn qua bước chuyển tiếp, giúp DMARC vẫn đạt chuẩn (PASS)!',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Thiết kế 2FA chống Phishing cho tài khoản Admin & nhân viên',
        junior: 'Bật SMS OTP hoặc ứng dụng TOTP 6 số (Google Authenticator) rồi yên tâm cho rằng nhân viên đã an toàn tuyệt đối trước Phishing.',
        senior: 'Biết rõ cả SMS OTP lẫn TOTP 6 số đều bị **Evilginx AiTM Proxy** vượt qua dễ dàng → bắt buộc dùng **Passkey / FIDO2 Hardware Key (YubiKey)** có Origin Binding cho toàn bộ Admin và hệ thống sản xuất.',
      },
      {
        topic: 'Kiểm tra URL do người dùng nhập ở Backend (Webhook / Avatar fetch)',
        junior: 'Dùng `url.startsWith("https://shop.vn")` hoặc Regex đơn giản → bị lừa ngay bởi `https://shop.vn.evil.xyz` hoặc `https://shop.vn@169.254.169.254`.',
        senior: 'Phân tích bằng bộ parser chuẩn (`new URL()`), đối chiếu chính xác `hostname`, cấm `userinfo`, phân giải DNS chặn dải IP nội bộ/metadata (`169.254.169.254`), tắt redirect mù và bật AWS IMDSv2.',
      },
      {
        topic: 'Bảo vệ các tên miền phụ không gửi email (parked / redirect domains)',
        junior: 'Nghĩ tên miền `khuyenmai-company.vn` chỉ dùng chuyển hướng web, không dùng gửi mail nên bỏ trống DNS không cài SPF/DMARC.',
        senior: 'Khóa cứng mọi tên miền không gửi mail bằng `v=spf1 -all` và `_dmarc` đặt `v=DMARC1; p=reject;` để kẻ lừa đảo không thể mượn tên miền phụ đó đi phát tán email giả.',
      },
      {
        topic: 'Phát hiện tên miền Phishing giả mạo thương hiệu',
        junior: 'Chờ khách hàng bị lừa mất tiền gọi lên tổng đài khiếu nại rồi mới biết có trang web giả tồn tại.',
        senior: 'Thiết lập giám sát tự động **Certificate Transparency (CT) Logs** phát hiện chứng chỉ TLS mới cấp chứa từ khóa thương hiệu ngay trong vài phút để chủ động báo cáo chặn sớm.',
      },
    ],
    myths: [
      {
        myth: 'Website có biểu tượng ổ khóa (`https://`) nghĩa là website chính chủ, uy tín, không phải lừa đảo.',
        truth: 'Sai hoàn toàn! Hơn **80% trang web Phishing hiện nay đều có HTTPS** vì chứng chỉ DV TLS (Let\'s Encrypt) cấp miễn phí tự động trong 30 giây cho bất kỳ ai mua tên miền giả. Ổ khóa chỉ xác nhận mã hóa đường truyền tới tên miền trên thanh địa chỉ, KHÔNG xác nhận sự lương thiện của chủ website!',
      },
      {
        myth: 'Bật xác thực 2 lớp bằng mã SMS OTP hoặc Google Authenticator (TOTP 6 số) là chống được 100% Phishing.',
        truth: 'Sai! Các công cụ **AiTM Reverse Proxy (Evilginx)** chuyển tiếp trực tiếp mật khẩu và mã OTP 6 số sang trang thật trong 0.5 giây để cướp Session Cookie. Chỉ có **Phishing-resistant MFA** (Passkey / WebAuthn / FIDO2) mới chống được AiTM nhờ Origin Binding.',
      },
      {
        myth: 'Tin nhắn hiển thị đúng tên ngân hàng (SMS Brandname) nằm chung luồng với tin nhắn báo số dư cũ thì chắc chắn là ngân hàng gửi.',
        truth: 'Sai! Tội phạm dùng **trạm phát sóng BTS giả (IMSI Catcher)** để chèn tin nhắn giả Brandname nằm chung khung hội thoại với tin thật. Luôn nhớ quy tắc: **không bao giờ bấm vào đường link đăng nhập trong SMS**!',
      },
      {
        myth: 'Kiểm tra `url.includes("vietcombank.com.vn")` trong code Backend là đủ chắc chắn URL thuộc về ngân hàng.',
        truth: 'Cực kỳ nguy hiểm! Cả `https://vietcombank.com.vn.evil.xyz`, `https://evil.xyz/?ref=vietcombank.com.vn` lẫn `https://vietcombank.com.vn@169.254.169.254` đều vượt qua `includes()` một cách dễ dàng! Bắt buộc phải parse bằng `new URL()` và so khớp chính xác `hostname`.',
      },
    ],
    references: [
      { label: 'RFC 7489 — DMARC (Domain-based Message Authentication, Reporting, and Conformance)', url: 'https://datatracker.ietf.org/doc/html/rfc7489' },
      { label: 'W3C WebAuthn / Passkeys — Phishing-Resistant Authentication', url: 'https://www.w3.org/TR/webauthn-2/' },
      { label: 'OWASP — Server-Side Request Forgery (SSRF) Prevention Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html' },
      { label: 'Certificate Transparency — Giám sát chứng chỉ TLS công khai (crt.sh)', url: 'https://crt.sh/' },
    ],
  },
  realWorld: [
    {
      app: 'Các ngân hàng tại Việt Nam & Cục An toàn Thông tin',
      tag: 'SMS Brandname giả & Tên miền lừa đảo',
      title: 'Chiến dịch mạo danh tên miền ngân hàng bằng BTS giả và bài học "Không gửi link qua SMS"',
      story:
        'Trong giai đoạn 2022–2024, hàng loạt chiến dịch lừa đảo tại Việt Nam sử dụng trạm BTS giả phát tán SMS Brandname chứa các đường link subdomain giả dạng như `vietcombank.com.vn.xac-thuc-smartotp.xyz` có sẵn ổ khóa HTTPS miễn phí. Nạn nhân nhập cả mật khẩu và mã OTP vào trang giả (hoạt động theo cơ chế AiTM) khiến kẻ xấu kích hoạt thiết bị mới và rút sạch tiền chỉ trong 2 phút. Đáp trả lại, hệ thống ngân hàng Việt Nam đã đồng loạt ngừng gửi link đăng nhập qua SMS, chuyển thông báo sang OTT trong app, kết hợp xác thực sinh trắc học khuôn mặt theo Quyết định 2345 cho giao dịch giá trị lớn.',
      takeaway: 'Cả người dùng lẫn đội ngũ thiết kế sản phẩm đều phải loại bỏ thói quen gửi link đăng nhập qua SMS và kiểm tra kỹ tên miền gốc từ phải sang trái.',
    },
    {
      app: 'Google (85.000+ nhân viên) & Cloudflare',
      tag: 'Passkey / FIDO2 vs Evilginx AiTM',
      title: 'Từ mục tiêu hàng đầu của Phishing về con số 0 tròn trĩnh nhờ khóa bảo mật FIDO2',
      story:
        'Trước năm 2017, dù nhân viên Google rất am hiểu công nghệ và bắt buộc dùng TOTP 6 số, họ vẫn đối mặt với các chiến dịch Phishing AiTM tinh vi nhắm vào tài khoản nội bộ. Sau khi Google bắt buộc toàn bộ hơn 85.000 nhân viên chuyển sang khóa phần cứng **FIDO2 / WebAuthn** (ràng buộc mật mã theo Origin), **số tài khoản nhân viên bị chiếm đoạt qua Phishing giảm xuống đúng 0 vụ**! Năm 2022, Cloudflare cũng hứng chịu một chiến dịch tấn công AiTM nhắm vào nhân viên qua SMS lừa đảo, và chính khóa FIDO2 đã khiến 100% kẻ tấn công tay trắng dù vài nhân viên lỡ bấm vào trang giả!',
      takeaway: 'Chỉ có xác thực gắn chặt mật mã với tên miền (Passkey / WebAuthn) mới biến Phishing AiTM thành bất khả thi.',
    },
    {
      app: 'Capital One (2019 — Sự cố Cloud SSRF kinh điển)',
      tag: 'SSRF & AWS Metadata 169.254.169.254',
      title: 'Bài học 100 triệu hồ sơ khách hàng bị đánh cắp vì lỗ hổng SSRF gọi tới `169.254.169.254`',
      story:
        'Trong một trong những sự cố bảo mật đám mây nổi tiếng nhất lịch sử, kẻ tấn công khai thác một lỗi cấu hình Reverse Proxy / WAF trên máy chủ AWS EC2 của Capital One để lừa máy chủ tự gửi yêu cầu HTTP nội bộ tới địa chỉ **`http://169.254.169.254/latest/meta-data/iam/security-credentials/`** (AWS Instance Metadata Service v1). Máy chủ vô tình trả về khóa tạm thời của tài khoản IAM có quyền đọc kho lưu trữ S3, dẫn đến rò rỉ hơn 100 triệu hồ sơ tín dụng. Ngay sau sự cố này, AWS ra mắt **IMDSv2** (yêu cầu lấy token bằng lệnh PUT có giới hạn hop TTL=1) và cộng đồng kỹ sư siết chặt quy tắc xác thực URL chống SSRF.',
      takeaway: 'Mọi tính năng cho phép server gọi tới URL từ bên ngoài đều phải parse URL chuẩn, cấm userinfo `@`, chặn dải IP nội bộ/metadata `169.254.169.254` và bật IMDSv2.',
    },
  ],
  lab: {
    summary: 'Thực hành trên Windows PowerShell: dùng bộ phân tích `new URL()` của Node.js để bóc trần URL lừa đảo (subdomain giả, ký tự `@`, Punycode Homograph `xn--`, SSRF `169.254.169.254`), tra cứu bản ghi SPF/DMARC thật bằng `nslookup` và kiểm tra chuyển hướng ẩn bằng `curl.exe`.',
    tools: ['Windows PowerShell', 'Node.js', 'nslookup', 'curl.exe'],
    steps: [
      {
        title: 'Bước 1: Dùng `new URL()` bóc trần 4 chiêu trò URL đánh lừa (Subdomain, `@`, Punycode, SSRF)',
        instruction: 'Chạy đoạn script Node.js sau trên PowerShell để xem thực chất trình duyệt và HTTP Client sẽ kết nối tới `hostname` nào của từng đường link.',
        command: 'node -e "[\'https://vietcombank.com.vn.evil.xyz/login\',\'https://vietcombank.com.vn@evil.xyz/login\',\'https://аррӏе.com\',\'http://trusted.vn@169.254.169.254/latest/meta-data/\'].forEach(u=>{const p=new URL(u); console.log(u,\'\\n  ==> HOST THAT:\',p.hostname,\'| USERINFO:\',p.username||\'(khong)\');});"',
        expectedOutput: 'https://vietcombank.com.vn.evil.xyz/login\n  ==> HOST THAT: vietcombank.com.vn.evil.xyz | USERINFO: (khong)\nhttps://vietcombank.com.vn@evil.xyz/login\n  ==> HOST THAT: evil.xyz | USERINFO: vietcombank.com.vn\nhttps://аррӏе.com\n  ==> HOST THAT: xn--80ak6aa92e.com | USERINFO: (khong)\nhttp://trusted.vn@169.254.169.254/latest/meta-data/\n  ==> HOST THAT: 169.254.169.254 | USERINFO: trusted.vn',
        tip: 'Quan sát dòng 3: tên miền nhìn y hệt `apple.com` nhưng làm từ chữ Cyrillic đã lộ nguyên hình Punycode `xn--80ak6aa92e.com`! Và dòng 4 cho thấy bẫy `@` dẫn thẳng vào AWS Metadata `169.254.169.254`!',
      },
      {
        title: 'Bước 2: Tra cứu bản ghi DMARC chống giả mạo Email của GitHub bằng `nslookup`',
        instruction: 'Chạy lệnh tra cứu bản ghi DNS TXT tại `_dmarc.github.com` để xem cách các tập đoàn lớn khóa email giả mạo.',
        command: 'nslookup -type=txt _dmarc.github.com',
        expectedOutput: 'Non-authoritative answer:\n_dmarc.github.com\ttext =\n\t"v=DMARC1; p=reject; pct=100; rua=mailto:dmarc@github.com"',
        tip: 'Chú ý `p=reject; pct=100` — nghĩa là 100% email giả danh `@github.com` không vượt qua SPF/DKIM đều bị Gmail/Outlook tiêu hủy ngay lập tức!',
      },
      {
        title: 'Bước 3: Tra cứu bản ghi SPF của `google.com` để thấy danh sách IP ủy quyền gửi mail',
        instruction: 'Chạy `nslookup -type=txt google.com` để xem cấu trúc bản ghi `v=spf1` thực tế ngoài đời.',
        command: 'nslookup -type=txt google.com | Select-String "v=spf1"',
        expectedOutput: '\t"v=spf1 include:_spf.google.com ~all"',
        tip: 'Dấu `-all` (Hard Fail) chặt hơn `~all` (Soft Fail) khi kết hợp với `DMARC p=reject`. Thử thay `google.com` bằng tên miền công ty hoặc ngân hàng bạn biết để kiểm tra!',
      },
      {
        title: 'Bước 4: Kiểm tra đích đến thật của link rút gọn mà KHÔNG bấm mở trình duyệt bằng `curl.exe -sI`',
        instruction: 'Khi gặp link rút gọn lạ (như `bit.ly/...`), bạn có thể soi header `Location` ở dòng lệnh mà không lo chạy JavaScript hay dính mã độc trình duyệt (lưu ý KHÔNG dùng cờ `-L` để không tự đi theo redirect).',
        command: 'curl.exe -sI https://github.com/login | Select-String -Pattern "HTTP/|location:|strict-transport"',
        expectedOutput: 'HTTP/1.1 200 OK\nstrict-transport-security: max-age=31536000; includeSubdomains; preload',
        tip: 'Nhờ kiểm tra bằng `curl.exe -sI` không kèm `-L`, nếu là link rút gọn chuyển hướng sang trang lừa đảo, bạn sẽ đọc được ngay địa chỉ đích trong dòng `Location:` một cách an toàn!',
      },
    ],
    reflectionQuestions: [
      'Tại sao ngay cả khi người dùng tự tay nhập đúng 6 số TOTP từ ứng dụng Google Authenticator, kẻ tấn công dùng Evilginx AiTM Proxy vẫn chiếm được tài khoản — trong khi với Passkey (WebAuthn) thì hoàn toàn thất bại?',
      'Nếu bạn quản trị tên miền phụ `promo-event.shop.vn` chỉ dùng chạy landing page và KHÔNG BAO GIỜ gửi email, bạn nên cấu hình bản ghi SPF và DMARC ra sao để kẻ xấu không mượn danh nó gửi email lừa đảo?',
      'Vì sao việc chỉ kiểm tra `url.startsWith("https://trusted.vn")` trong code Backend không đủ để chặn cả tấn công Phishing Redirect lẫn tấn công SSRF?',
      'Tại sao khi một công ty bật `DMARC p=reject`, họ bắt buộc phải cấu hình CẢ DKIM chứ không chỉ dựa vào mỗi SPF?',
    ],
  },
  quiz: [
    {
      id: 'm10-05-q1',
      kind: 'single',
      prompt: 'Trong đường dẫn `https://momo.vn.nhan-qua-tet.xyz/claim?from=momo.vn`, tên miền gốc (Registrable Domain) thực sự sở hữu trang web này là gì?',
      options: ['momo.vn', 'nhan-qua-tet.xyz', 'momo.vn.nhan-qua-tet.xyz', 'vn.nhan-qua-tet.xyz'],
      correctIndex: 1,
      explanation: 'Tìm dấu `/` đầu tiên sau `https://` và đọc ngược sang trái: phần eTLD+1 thực sự là `nhan-qua-tet.xyz`. Cụm `momo.vn.` đứng trước chỉ là subdomain do kẻ mua tên miền `nhan-qua-tet.xyz` tự đặt miễn phí.',
    },
    {
      id: 'm10-05-q2',
      kind: 'single',
      prompt: 'Khi trình duyệt hoặc HTTP client truy cập URL `https://vietcombank.com.vn@khuyenmai.xyz/login`, nó sẽ thực sự kết nối tới máy chủ nào?',
      options: [
        'vietcombank.com.vn (phần sau dấu `@` được hiểu là tham số định tuyến nội bộ)',
        'khuyenmai.xyz (phần trước `@` chỉ là userinfo)',
        'Cả hai máy chủ song song để trình duyệt đối chiếu chứng chỉ chéo nhau',
        'Trình duyệt từ chối phân giải ngay vì ký tự `@` luôn bị cấm trong URL',
      ],
      correctIndex: 1,
      explanation: 'Theo chuẩn RFC 3986 (`scheme://userinfo@host/path`), phần trước dấu `@` chỉ là `userinfo` (username), còn máy chủ đích thật sự nằm ngay sau ký tự `@` là `khuyenmai.xyz`.',
    },
    {
      id: 'm10-05-q3',
      kind: 'incident',
      context: 'Một kế toán công ty nhận email yêu cầu xác minh tài khoản ngân hàng. Cô thấy trên thanh địa chỉ có biểu tượng **ổ khóa HTTPS** nên tin tưởng nhập mật khẩu và mã SMS OTP 6 số. Chỉ 90 giây sau, tài khoản công ty bị chuyển sạch tiền sang tài khoản lạ!',
      prompt: 'Giải thích nào sau đây chính xác nhất về nguyên nhân thất bại bảo mật?',
      options: [
        'Thuật toán mã hóa TLS 1.3 trên mạng Wi-Fi công cộng đã bị bẻ khóa khiến gói tin chứa mật khẩu và mã SMS OTP bị giải mã giữa đường',
        'HTTPS chỉ chứng minh kết nối tới domain giả được mã hóa; Evilginx AiTM Proxy chuyển tiếp ngay mật khẩu + OTP sang ngân hàng thật',
        'Trang lừa đảo lợi dụng việc ngân hàng thiếu header `Referrer-Policy` để đọc trực tiếp tin nhắn SMS OTP ngay từ hộp thư đến của nạn nhân',
        'Chứng chỉ HTTPS miễn phí của Let\'s Encrypt có lỗ hổng xác thực phiên nên tự động chia sẻ Session Cookie giữa hai tên miền giống nhau',
      ],
      correctIndex: 1,
      explanation: 'HTTPS không chứng minh trang chính chủ, và SMS OTP (cũng như TOTP 6 số) không có Origin Binding nên bị Evilginx AiTM Proxy vượt qua dễ dàng theo thời gian thực.',
    },
    {
      id: 'm10-05-q4',
      kind: 'incident',
      context: 'Một dịch vụ Backend trên AWS EC2 có chức năng "Tải ảnh đại diện từ URL" chỉ kiểm tra bằng `url.includes("cdn.shop.vn")`. Kẻ tấn công gửi lên URL `http://cdn.shop.vn@169.254.169.254/latest/meta-data/iam/security-credentials/` và đọc được khóa truy cập đám mây AWS của công ty!',
      prompt: 'Đây là lỗ hổng gì và cách vá triệt để đúng chuẩn nhất là gì?',
      options: [
        'Lỗ hổng Open Redirect kết hợp Clickjacking — cần đặt `X-Frame-Options: DENY` và kiểm tra đầu URL bằng `startsWith("https://cdn.shop.vn")`',
        'SSRF qua bẫy `@` — cần parse bằng `new URL()`, cấm userinfo, lọc IP nội bộ/metadata (`169.254.169.254`) và bật IMDSv2',
        'Lỗ hổng DNS Cache Poisoning trong nội bộ AWS — cần đổi DNS Resolver của máy chủ EC2 sang `1.1.1.1` và bật tường lửa WAF ở cổng vào',
        'Lỗ hổng CORS Misconfiguration trên S3 — cần khóa chặt header `Access-Control-Allow-Origin` và xóa ký tự `@` khỏi chuỗi bằng Regex',
      ],
      correctIndex: 1,
      explanation: 'Chuỗi `cdn.shop.vn@169.254.169.254` lừa qua phép `includes()`, nhưng HTTP client lại kết nối tới IP AWS Metadata `169.254.169.254`. Phải dùng URL parser chuẩn, cấm `@`, lọc IP sau DNS lookup và bật IMDSv2.',
    },
    {
      id: 'm10-05-q5',
      kind: 'single',
      prompt: 'Hiện tượng tên miền trên thanh địa chỉ bỗng hiện tiền tố `xn--...` (ví dụ `xn--80ak6aa92e.com`) là dấu hiệu của điều gì?',
      options: [
        'Website đang bật chế độ nén tiêu đề HTTP/3 QUIC thử nghiệm nên trình duyệt hiển thị mã rút gọn thay cho tên miền đầy đủ',
        'Mã hóa Punycode của tên miền quốc tế (IDN) chứa ký tự ngoài ASCII — thường dùng trong tấn công Homograph',
        'Tên miền đang sử dụng chứng chỉ EV SSL mở rộng của các tổ chức tài chính nên được gắn mã định danh quốc tế phía trước',
        'Lỗi phân giải DNSSEC do chứng chỉ TLS của máy chủ sắp hết hạn khiến trình duyệt tạm chuyển tên miền sang dạng mã băm',
      ],
      correctIndex: 1,
      explanation: 'Punycode (`xn--`) là cách DNS biểu diễn ký tự Unicode. Trình duyệt cố tình hiển thị chuỗi `xn--...` khi phát hiện tên miền trộn bảng chữ cái đáng ngờ để cảnh báo người dùng tránh bẫy Homograph.',
    },
    {
      id: 'm10-05-q6',
      kind: 'single',
      prompt: 'Tại sao **Passkey / WebAuthn (FIDO2)** có thể chặn đứng cả tấn công **Evilginx AiTM Proxy** tinh vi nhất?',
      options: [
        'Passkey sử dụng mã OTP động dài 16 ký tự thay đổi mỗi 5 giây nên Evilginx AiTM Proxy không kịp chuyển tiếp về ngân hàng thật',
        'Passkey gắn chữ ký mật mã với Origin thật (Origin Binding) nên từ chối xác thực trên mọi tên miền giả',
        'Passkey tự động đối chiếu bản ghi SPF/DKIM và danh sách tên miền lừa đảo toàn cầu trước khi mở khung nhập mật khẩu',
        'Passkey truyền trực tiếp khóa bí mật từ thiết bị qua kết nối ngoài băng tần nên bỏ qua hoàn toàn trình duyệt và mạng Internet',
      ],
      correctIndex: 1,
      explanation: 'Trình duyệt tự lấy Origin thật trên thanh địa chỉ đưa vào phép ký mật mã WebAuthn, nên dù trang Evilginx có giống trang thật 100%, Passkey cũng tuyệt đối không phản hồi chữ ký cho tên miền giả.',
    },
  ],
  interview: [
    {
      question: 'Phân biệt chính xác vai trò của **SPF**, **DKIM** và **DMARC** trong bảo vệ email thương hiệu — và tại sao có SPF rồi vẫn cần DKIM?',
      answer:
        '**SPF** công bố danh sách địa chỉ IP/máy chủ được phép gửi email cho tên miền; **DKIM** gắn chữ ký số mật mã vào header/nội dung email để chứng minh thư đúng từ tổ chức ký và không bị sửa trên đường đi; **DMARC** buộc tên miền ở trường hiển thị `From:` phải khớp với tên miền vượt qua SPF hoặc DKIM (**Alignment**) và ra lệnh cho máy chủ nhận cách xử lý (`none`, `quarantine`, `reject`) kèm gửi báo cáo về `rua`. Bắt buộc phải có cả DKIM vì khi email bị người dùng tự động chuyển tiếp (Email Forwarding), IP người gửi thay đổi làm SPF bị FAIL — lúc đó chữ ký DKIM vẫn nguyên vẹn giúp email hợp lệ không bị xóa oan!',
    },
    {
      question: 'Nếu một doanh nghiệp đã bật 2FA bằng ứng dụng Google Authenticator (TOTP 6 số), làm sao kẻ tấn công vẫn chiếm được tài khoản qua Phishing và giải pháp kiến trúc triệt để là gì?',
      answer:
        'Kẻ tấn công dựng một **AiTM Reverse Proxy** (như **Evilginx**) trên tên miền giả có chứng chỉ HTTPS hợp lệ. Mọi thao tác nạn nhân nhập mật khẩu và mã TOTP 6 số đều được proxy đẩy tức thời sang máy chủ thật để cướp trọn **Session Cookie đã xác thực 2FA**. Giải pháp kiến trúc triệt để là chuyển sang **Phishing-resistant MFA** theo chuẩn **WebAuthn / FIDO2 (Passkey hoặc khóa phần cứng YubiKey)** có cơ chế **Origin Binding** khiến trình duyệt từ chối xác thực trên mọi tên miền giả, kết hợp giới hạn thời hạn phiên và phát hiện đăng nhập bất thường (Token Binding / IP-Device anomaly).',
    },
    {
      question: 'Làm thế nào để một tính năng cho phép người dùng nhập URL (ví dụ đăng ký Webhook) không bị khai thác **SSRF** đánh cắp AWS Metadata (`169.254.169.254`) kể cả khi kẻ tấn công dùng ký tự `@`, redirect 302 hay DNS Rebinding?',
      answer:
        'Áp dụng phòng thủ 4 lớp: (1) Parse URL bằng bộ phân tích chuẩn (`new URL()`), chỉ cho phép `https:`, từ chối mọi URL chứa `username/password` (`@`); (2) Tự phân giải DNS lấy IP đích rồi đối chiếu từ chối mọi dải IP nội bộ/loopback/link-local (`127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`, IPv6 `::1`/`fc00::/7`) và kết nối thẳng vào đúng IP vừa kiểm tra (chống **DNS Rebinding**); (3) Tắt tự động follow redirect (hoặc kiểm tra lại ở mọi bước redirect); (4) Ở tầng hạ tầng, bật **AWS IMDSv2** và chặn egress ra mạng nội bộ từ worker chạy Webhook.',
    },
  ],
  deliverable: {
    title: 'Kế hoạch phòng thủ Phishing & Giả mạo tên miền 4 mũi nhọn cho Ví điện tử',
    brief: 'Bạn là Security Engineer của ví điện tử vpay.vn (chạy trên AWS, có thêm tên miền phụ vpay-promo.vn chỉ làm trang giới thiệu không gửi mail và có API nhận Webhook URL từ đối tác). Gần đây xuất hiện website giả dạng vpay.vn.qua-tang.xyz và email giả mạo support@vpay.vn.\nHãy viết kế hoạch phòng thủ đầy đủ 4 phần:\n1) Cấu hình bản ghi DNS SPF, DKIM, DMARC cho cả vpay.vn lẫn vpay-promo.vn kèm lộ trình rollout an toàn.\n2) Nâng cấp xác thực chống Evilginx AiTM cho nhân viên Admin và khách hàng.\n3) Giám sát sớm tên miền giả mạo mới đăng ký (Certificate Transparency Logs).\n4) Quy tắc kiểm tra Webhook URL chống SSRF vào 169.254.169.254.',
    rubric: [
      '30% Cấu hình chính xác SPF, DKIM và lộ trình DMARC (`p=none` → `quarantine` → `reject`) cho `vpay.vn`, đồng thời khóa cứng `v=spf1 -all` + `p=reject` cho tên miền không gửi mail `vpay-promo.vn`',
      '25% Đề xuất chuyển sang Passkey / FIDO2 (Origin Binding) cho 100% nhân viên Admin và hỗ trợ Passkey + sinh trắc học trong app cho khách hàng thay vì chỉ dựa vào SMS OTP',
      '20% Nêu rõ cơ chế theo dõi Certificate Transparency (CT) Logs (crt.sh / Certstream) phát hiện chứng chỉ TLS giả sớm và chính sách không gửi link đăng nhập qua SMS',
      '25% Trình bày đủ biện pháp chống SSRF cho Webhook: dùng `new URL()`, cấm `@`, kiểm tra IP sau DNS lookup chặn `169.254.169.254` + IP private, tắt redirect mù và bật AWS IMDSv2',
    ],
    sampleSolution: '1) Bảo vệ Email qua DNS:\n- vpay.vn: SPF liệt kê đúng mail server hợp lệ (ví dụ Google Workspace + SES, kết thúc -all); bật ký DKIM 2048-bit; triển khai DMARC 3 bước: p=none (2–4 tuần thu báo cáo rua kiểm kê đủ hệ thống gửi mail) → p=quarantine → p=reject.\n- vpay-promo.vn (không gửi mail): khóa cứng ngay từ đầu với TXT "v=spf1 -all" và _dmarc TXT "v=DMARC1; p=reject;".\n\n2) Chống Evilginx AiTM:\n- Bắt buộc 100% nhân viên/Admin dùng Passkey hoặc YubiKey (FIDO2/WebAuthn có Origin Binding) — không dùng SMS/TOTP cho trang quản trị.\n- Hỗ trợ Passkey + sinh trắc học tích hợp trong ứng dụng cho khách hàng và tuyệt đối không gửi link đăng nhập qua SMS.\n\n3) Giám sát sớm thương hiệu:\n- Cắm cảnh báo theo dõi Certificate Transparency (CT) Logs (crt.sh / Certstream) cho từ khóa "vpay" để phát hiện tên miền giả vừa xin Let\'s Encrypt trong vài phút, gửi yêu cầu gỡ bỏ và đưa vào danh sách chặn Google Safe Browsing.\n\n4) Chống SSRF cho Webhook trên AWS:\n- Parse URL bằng new URL(), bắt buộc https:, cấm userinfo (@), resolve DNS chặn loopback/private/169.254.169.254 và kết nối đúng IP vừa resolve (chống DNS Rebinding), tắt auto-redirect, đồng thời bật AWS IMDSv2.',
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Tại sao việc theo dõi **Certificate Transparency (CT) Logs** lại giúp phát hiện nhanh website Phishing giả mạo thương hiệu của bạn trước cả khi tin nhắn lừa đảo được phát tán?',
      expectedPoints: 'Vì trình duyệt Chrome và Safari bắt buộc mọi chứng chỉ TLS hợp lệ phải được ghi công khai vào sổ cái Certificate Transparency. Do hơn 80% trang Phishing ngày nay đều xin chứng chỉ Let\'s Encrypt miễn phí để có ổ khóa HTTPS (`vpay-login.xyz`), hệ thống quét CT Logs của ta sẽ bắt được tên miền giả ngay trong vài phút sau khi chứng chỉ vừa phát hành — sớm hơn cả lúc kẻ xấu kịp gửi SMS!',
    },
    {
      role: 'Security Lead',
      question: 'Nếu công ty bạn có một tên miền phụ chỉ dùng làm thương hiệu/redirect (ví dụ `vpay-promo.vn`) và KHÔNG BAO GIỜ gửi email từ tên miền đó, có cần cấu hình SPF và DMARC cho nó không?',
      expectedPoints: 'CỰC KỲ CẦN! Kẻ lừa đảo rất thích tìm các tên miền phụ của công ty không gửi mail (parked domains) nhưng quên đặt SPF/DMARC để giả mạo gửi email từ `cskh@vpay-promo.vn` cực kỳ đáng tin! Phải khóa cứng ngay lập tức bằng SPF `v=spf1 -all` (cấm tuyệt đối mọi IP gửi mail) và DMARC `v=DMARC1; p=reject;`.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Khi chạy tính năng Webhook cho đối tác trên hạ tầng Cloud (AWS/GCP), ngoài việc kiểm tra URL ở tầng code, tầng hạ tầng/mạng cần làm gì để chặn đứng rủi ro SSRF đánh cắp metadata `169.254.169.254`?',
      expectedPoints: 'Áp dụng phòng thủ tầng hạ tầng: (1) Bật bắt buộc **IMDSv2** trên toàn bộ EC2 (tắt IMDSv1) và đặt `HttpPutResponseHopLimit=1` để container không gọi xuyên ra metadata host; (2) Chạy các worker gọi Webhook ra ngoài trong một **subnet/VPC tách biệt** có egress proxy (như Smokescreen/Envoy) chặn cứng mọi kết nối tới dải IP RFC1918 và `169.254.0.0/16`; (3) Áp dụng nguyên tắc đặc quyền tối thiểu (Least Privilege) cho IAM Role.',
    },
  ],
};
