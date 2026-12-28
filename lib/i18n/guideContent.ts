import type { Locale } from './messages'

export type GuideIconName =
  | 'rocket'
  | 'lock'
  | 'shield'
  | 'users'
  | 'folder'
  | 'user-plus'
  | 'git-merge'
  | 'network'
  | 'search'
  | 'list-ordered'
  | 'book-open'
  | 'calendar'
  | 'image'
  | 'pen'
  | 'share'
  | 'user-cog'
  | 'database'
  | 'lightbulb'

export type GuideBlock =
  | { kind: 'text'; heading?: string; paragraphs: string[] }
  | { kind: 'steps'; heading?: string; items: string[] }
  | { kind: 'bullets'; heading?: string; items: string[] }
  | {
      kind: 'table'
      heading?: string
      headers: [string, string]
      rows: { label: string; text: string }[]
    }
  | { kind: 'tip'; text: string }
  | { kind: 'note'; text: string }

export interface GuideSection {
  id: string
  icon: GuideIconName
  title: string
  intro: string
  blocks: GuideBlock[]
  link?: { href: string; label: string }
}

const vi: GuideSection[] = [
  {
    id: 'bat-dau',
    icon: 'rocket',
    title: 'Bắt đầu nhanh',
    intro: 'Đăng nhập, làm quen màn hình chính và tìm đúng việc bạn cần.',
    link: { href: '/dashboard', label: 'Mở trang tổng quan' },
    blocks: [
      {
        kind: 'steps',
        heading: 'Đăng nhập và vào ứng dụng',
        items: [
          'Mở trang đăng nhập, nhập email và mật khẩu, bấm Đăng nhập.',
          'Nếu chưa có tài khoản, chọn Đăng ký, nhập email và mật khẩu (ít nhất 8 ký tự). Tài khoản mới sẽ ở trạng thái chờ duyệt.',
          'Chờ quản trị viên duyệt và gán cây gia phả. Khi được duyệt, bạn chỉ thấy những cây được cấp quyền.',
          'Quên mật khẩu: bấm Quên mật khẩu ở trang đăng nhập, nhập email để nhận liên kết đặt lại mật khẩu.'
        ]
      },
      {
        kind: 'bullets',
        heading: 'Trên thanh đầu trang',
        items: [
          'Logo bên trái đưa về trang tổng quan.',
          'Nút tên cây cho phép chuyển nhanh giữa các cây bạn được xem.',
          'Ô tìm kiếm nhanh: bấm hoặc nhấn Ctrl + K (⌘ + K trên Mac) để tìm thành viên theo tên ở mọi màn hình, không phân biệt dấu.',
          'Nút ngôn ngữ đổi giữa Tiếng Việt và English.',
          'Nút tài khoản ở góc phải mở menu chứa các trang chức năng, Hướng dẫn, Ảnh nét vẽ, Tài khoản & bảo mật và Đăng xuất.'
        ]
      },
      {
        kind: 'text',
        heading: 'Trang tổng quan có gì',
        paragraphs: [
          'Thẻ ngày hiển thị ngày dương lịch và âm lịch hôm nay, kèm các sự kiện sắp tới trong 30 ngày (sinh nhật, ngày giỗ, sự kiện riêng). Bấm vào một thẻ sự kiện để mở hồ sơ thành viên, hoặc bấm vào khu vực sự kiện để tới trang Sự kiện.',
          'Các thẻ chức năng gồm: Cây gia phả, Danh xưng, Thống kê, Thư viện ảnh, Hướng dẫn và Ảnh nét vẽ. Quản trị viên còn thấy nhóm Quản trị: Người dùng, Thứ tự gia phả, Sao lưu & khôi phục.'
        ]
      },
      {
        kind: 'tip',
        text: 'Nếu không thấy một chức năng nào đó, có thể tài khoản của bạn chưa có quyền với cây đang mở — hãy chuyển cây hoặc hỏi quản trị viên.'
      }
    ]
  },
  {
    id: 'tai-khoan',
    icon: 'lock',
    title: 'Tài khoản và bảo mật',
    intro: 'Đổi mật khẩu, bật xác thực hai lớp và quản lý phiên đăng nhập.',
    link: { href: '/dashboard/account', label: 'Mở Tài khoản & bảo mật' },
    blocks: [
      {
        kind: 'steps',
        heading: 'Đổi mật khẩu',
        items: [
          'Mở menu tài khoản, chọn Tài khoản & bảo mật.',
          'Nhập mật khẩu hiện tại, mật khẩu mới (tối thiểu 8 ký tự) và xác nhận mật khẩu mới.',
          'Bấm lưu. Nếu quên mật khẩu hiện tại, hãy dùng Quên mật khẩu ở trang đăng nhập.'
        ]
      },
      {
        kind: 'steps',
        heading: 'Bật xác thực hai lớp (2FA)',
        items: [
          'Trong mục xác thực hai lớp, bấm bật và quét mã QR bằng ứng dụng xác thực (Google Authenticator, Microsoft Authenticator, Authy...).',
          'Nếu không quét được mã QR, nhập khoá thủ công hiển thị bên cạnh.',
          'Nhập mã 6 số từ ứng dụng để hoàn tất. Lần đăng nhập sau, sau mật khẩu bạn sẽ nhập thêm mã 6 số này.',
          'Muốn tắt 2FA, bấm tắt và xác nhận theo hướng dẫn trên màn hình.'
        ]
      },
      {
        kind: 'bullets',
        heading: 'Quản lý phiên đăng nhập',
        items: [
          'Đăng xuất khỏi tất cả thiết bị sẽ huỷ mọi phiên đăng nhập hiện tại, kể cả thiết bị bạn đang dùng; sau đó cần đăng nhập lại.',
          'Đăng xuất ở menu tài khoản chỉ thoát phiên trên trình duyệt hiện tại.'
        ]
      },
      {
        kind: 'tip',
        text: 'Dùng mật khẩu riêng cho gia phả, đừng dùng lại mật khẩu email hay mạng xã hội.'
      }
    ]
  },
  {
    id: 'vai-tro',
    icon: 'shield',
    title: 'Vai trò và quyền hạn',
    intro:
      'Mỗi tài khoản có vai trò riêng trong từng cây; cùng một người có thể là quản trị ở cây này nhưng chỉ xem ở cây khác.',
    blocks: [
      {
        kind: 'table',
        headers: ['Vai trò', 'Quyền chính'],
        rows: [
          {
            label: 'Quản trị hệ thống',
            text: 'Có quyền quản trị ở tất cả cây. Quản lý người dùng, tạo/xoá cây, tính thứ tự gia phả, sao lưu/khôi phục dữ liệu.'
          },
          {
            label: 'Quản trị cây',
            text: 'Quản lý cây đang mở: tạo, đổi tên, xoá cây; thêm thành viên vào cây và phân quyền; tạo, sửa, xoá ảnh thư viện; tạo, thu hồi liên kết chia sẻ; thêm, sửa, xoá thành viên và quan hệ; tạo, sửa, xoá sự kiện riêng.'
          },
          {
            label: 'Biên tập',
            text: 'Thêm, sửa, xoá thành viên và quan hệ trong cây; dùng ảnh nét vẽ làm ảnh đại diện; thêm sự kiện riêng và chỉ sửa/xoá sự kiện do mình tạo.'
          },
          {
            label: 'Thành viên (chỉ xem)',
            text: 'Xem cây, danh sách, tìm kiếm, danh xưng, thống kê, phả ký, thư viện ảnh, sự kiện. Không sửa dữ liệu hay đổi ảnh đại diện; vẫn tạo và tải ảnh nét vẽ, vẫn thêm sự kiện riêng của mình.'
          }
        ]
      },
      {
        kind: 'bullets',
        heading: 'Lưu ý về quyền',
        items: [
          'Quyền được tính theo cây đang mở. Hãy kiểm tra tên cây ở thanh đầu trang trước khi thao tác.',
          'Một số trang chỉ dành cho quản trị hệ thống (Người dùng, Thứ tự gia phả, Sao lưu & khôi phục) nên người không có quyền sẽ không thấy trong menu hoặc bị chuyển về tổng quan.',
          'Tài khoản mới đăng ký phải được quản trị viên kích hoạt và gán cây mới xem được dữ liệu.'
        ]
      }
    ]
  },
  {
    id: 'cay-gia-pha',
    icon: 'folder',
    title: 'Quản lý cây gia phả',
    intro:
      'Một hệ thống có thể chứa nhiều cây hoặc dòng họ tách biệt, mỗi cây có thành viên và phân quyền riêng.',
    link: { href: '/dashboard/trees', label: 'Mở Quản lý cây' },
    blocks: [
      {
        kind: 'steps',
        heading: 'Tạo cây mới',
        items: [
          'Vào menu tài khoản, chọn Quản lý cây (chỉ quản trị cây hoặc quản trị hệ thống thấy).',
          'Nhập tên cây, mô tả ngắn và bấm tạo.',
          'Cây mới xuất hiện trong danh sách và trong nút chọn cây trên thanh đầu trang.'
        ]
      },
      {
        kind: 'steps',
        heading: 'Chuyển, đổi tên và xoá cây',
        items: [
          'Bấm tên cây trên thanh đầu trang để chọn cây đang làm việc, hoặc bấm Chuyển trong danh sách cây.',
          'Đổi tên hoặc mô tả bằng nút chỉnh sửa ở từng cây.',
          'Xoá cây: bấm xoá và xác nhận. Toàn bộ thành viên, quan hệ, sự kiện và ảnh trong cây sẽ bị xoá và không khôi phục được. Hãy sao lưu trước nếu cần giữ dữ liệu.'
        ]
      },
      {
        kind: 'steps',
        heading: 'Thêm thành viên và phân quyền',
        items: [
          'Trong mục quản lý thành viên của một cây, bấm thêm thành viên.',
          'Chọn một tài khoản đã đăng ký và đã được duyệt (tài khoản còn chờ duyệt chưa xuất hiện).',
          'Chọn vai trò trong cây: Thành viên (chỉ xem), Biên tập hoặc Quản trị cây.',
          'Lưu lại. Người đó chỉ thấy những cây được gán khi đăng nhập.',
          'Bỏ thành viên khỏi cây bằng nút xoá cạnh người đó và xác nhận.'
        ]
      },
      {
        kind: 'note',
        text: 'Tạo tài khoản mới không tự thêm người đó vào cây nào. Hãy gán cây cho họ trong Quản lý cây để họ xem được dữ liệu.'
      }
    ]
  },
  {
    id: 'thanh-vien',
    icon: 'user-plus',
    title: 'Thêm, sửa và xoá thành viên',
    intro: 'Quản lý hồ sơ từng người trong cây đang mở.',
    link: { href: '/dashboard/members', label: 'Mở Cây gia phả' },
    blocks: [
      {
        kind: 'steps',
        heading: 'Thêm thành viên mới',
        items: [
          'Mở Cây gia phả, bấm nút Thêm thành viên (chỉ hiện khi bạn có quyền biên tập).',
          'Nhập họ tên (bắt buộc), có thể thêm tên gọi khác, chọn giới tính, đánh dấu dâu/rể nếu là người kết hôn vào dòng họ.',
          'Nhập thứ tự sinh (con thứ mấy), đời thứ mấy (có thể chọn cập nhật đời cho con cháu bên dưới), ngày sinh dương lịch, tình trạng còn sống hay đã mất.',
          'Nếu đã mất: nhập ngày giỗ âm lịch (có hỗ trợ tháng nhuận) hoặc ngày mất dương lịch, nơi an táng và ghi chú.',
          'Bấm Lưu. Ảnh đại diện có thể tải lên ngay trong biểu mẫu (JPG, PNG, WebP, GIF tối đa 10 MB), đổi ảnh mới hoặc xoá ảnh.'
        ]
      },
      {
        kind: 'bullets',
        heading: 'Thông tin riêng tư',
        items: [
          'Số điện thoại, nghề nghiệp và nơi ở hiện tại là thông tin riêng tư, chỉ quản trị viên thấy và sửa được. Người chỉ xem hoặc biên tập không thấy các ô này.',
          'Ghi chú và nơi an táng được ẩn trên trang chia sẻ công khai, trừ khi người tạo liên kết bật cho phép hiển thị.'
        ]
      },
      {
        kind: 'steps',
        heading: 'Xem và sửa hồ sơ',
        items: [
          'Bấm vào một thành viên trong danh sách hoặc trên cây để mở cửa sổ chi tiết, hoặc mở trang hồ sơ riêng để xem đầy đủ cha mẹ, vợ/chồng, con cái.',
          'Bấm Chỉnh sửa để sửa thông tin. Nếu đã thay đổi mà muốn bỏ, bấm Huỷ và xác nhận bỏ thay đổi.',
          'Trang hồ sơ có nút In để in hoặc lưu thành PDF bằng hộp thoại in của trình duyệt.'
        ]
      },
      {
        kind: 'steps',
        heading: 'Xoá thành viên',
        items: [
          'Mở hồ sơ thành viên, bấm Xoá.',
          'Nếu thành viên còn quan hệ cha mẹ, vợ/chồng hoặc con cái, ứng dụng sẽ không cho xoá — hãy xoá các quan hệ đó trước.',
          'Xác nhận xoá. Thao tác này không khôi phục được; nên sao lưu trước.'
        ]
      }
    ]
  },
  {
    id: 'quan-he',
    icon: 'git-merge',
    title: 'Quan hệ gia đình',
    intro: 'Nối cha mẹ – con cái và vợ/chồng để dựng cây đúng cấu trúc.',
    link: { href: '/dashboard/members', label: 'Mở Cây gia phả' },
    blocks: [
      {
        kind: 'steps',
        heading: 'Thêm quan hệ trong hồ sơ',
        items: [
          'Mở trang chỉnh sửa của một thành viên và tới phần Quan hệ.',
          'Chọn loại quan hệ: cha/mẹ, vợ/chồng hoặc con.',
          'Với con, chọn con ruột hay con nuôi, có thể ghi chú, rồi tìm và chọn thành viên đã có trong cây.',
          'Với vợ/chồng, có nút thêm nhanh để tạo người mới và nối quan hệ cùng lúc.',
          'Lưu lại. Quan hệ sẽ hiện ở cả hai hồ sơ.'
        ]
      },
      {
        kind: 'steps',
        heading: 'Thêm nhiều con cùng lúc',
        items: [
          'Trong phần Quan hệ, bấm thêm con hàng loạt.',
          'Chọn cha/mẹ còn lại nếu có (hoặc để trống nếu không rõ), rồi thêm từng dòng: thứ tự sinh, họ tên (bắt buộc), giới tính, năm sinh.',
          'Bấm lưu tất cả. Nếu có dòng lỗi, ứng dụng báo rõ để bạn sửa; các dòng hợp lệ vẫn được ghi nhận.',
          'Xoá quan hệ sai bằng nút xoá cạnh quan hệ và xác nhận.'
        ]
      },
      {
        kind: 'bullets',
        heading: 'Cảnh báo dữ liệu',
        items: [
          'Ứng dụng cảnh báo khi: mẹ mất trước ngày sinh của con, cha mất trước khi con ra đời quá 10 tháng, kết hôn với người họ hàng gần, hoặc kết hôn sau khi đã mất.',
          'Cảnh báo giúp phát hiện nhập nhầm ngày tháng; hãy kiểm tra lại trước khi bỏ qua.'
        ]
      }
    ]
  },
  {
    id: 'xem-cay',
    icon: 'network',
    title: 'Xem cây và danh sách',
    intro:
      'Bốn cách xem cùng một dữ liệu: danh sách, cây, sơ đồ tư duy và bong bóng.',
    link: { href: '/dashboard/members', label: 'Mở Cây gia phả' },
    blocks: [
      {
        kind: 'bullets',
        heading: 'Bốn chế độ xem',
        items: [
          'Danh sách: gọn nhất, có tìm kiếm, bộ lọc và sắp xếp; phù hợp để tra cứu thông tin.',
          'Cây: sơ đồ gia phả truyền thống, thấy rõ các đời, vợ/chồng và con cháu.',
          'Sơ đồ tư duy: gọn theo nhánh, có nút thu gọn hoặc mở rộng tất cả các nhánh.',
          'Bong bóng: các vòng tròn theo đời, có thanh thu phóng, nút đặt lại và toàn màn hình.'
        ]
      },
      {
        kind: 'bullets',
        heading: 'Tìm, lọc và sắp xếp',
        items: [
          'Trong danh sách, dùng ô tìm theo tên và bộ lọc: giới tính, dâu/rể, còn sống hay đã mất, con đầu, còn sống, thiếu năm sinh, theo đời...',
          'Sắp xếp theo năm sinh, tên, đời hoặc thời điểm cập nhật.',
          'Trên cây, bấm biểu tượng bộ lọc để ẩn hoặc hiện ảnh đại diện, ẩn nút mở rộng, tự thu gọn theo số đời, hoặc ẩn dâu/rể, con gái, con trai, nam, nữ.'
        ]
      },
      {
        kind: 'bullets',
        heading: 'Chọn gốc, thu phóng và xuất ảnh',
        items: [
          'Chọn gốc hiển thị để xem từ một tổ tiên bất kỳ; lựa chọn được ghi nhớ trên trình duyệt. Mặc định là tổ tiên cao nhất trong cây.',
          'Trên cây: nút thu nhỏ, phóng to, hiển thị phần trăm và nút căn giữa để đưa cây về giữa màn hình.',
          'Nút Xuất ảnh (khi có quyền biên tập) cho phép lưu cây thành ảnh PNG hoặc PDF khổ đơn, A4 hay A3.'
        ]
      },
      {
        kind: 'tip',
        text: 'Trên điện thoại, xoay ngang màn hình khi xem cây hoặc sơ đồ để thấy nhiều thành viên hơn.'
      }
    ]
  },
  {
    id: 'tim-kiem',
    icon: 'search',
    title: 'Tìm kiếm thành viên',
    intro:
      'Tìm nhanh trên thanh đầu trang hoặc tìm nâng cao theo nhiều điều kiện.',
    link: { href: '/dashboard/search', label: 'Mở Tìm kiếm nâng cao' },
    blocks: [
      {
        kind: 'steps',
        heading: 'Tìm nhanh ở mọi màn hình',
        items: [
          'Bấm vào ô tìm kiếm trên thanh đầu trang hoặc nhấn Ctrl + K (⌘ + K trên Mac).',
          'Gõ tên, không cần dấu. Chọn kết quả để mở nhanh hồ sơ.'
        ]
      },
      {
        kind: 'steps',
        heading: 'Tìm nâng cao',
        items: [
          'Vào Tìm kiếm nâng cao từ menu tài khoản hoặc trang Cây gia phả.',
          'Nhập từ khoá; lọc theo giới tính, đời, còn sống hay đã mất, khoảng năm sinh, khoảng năm mất, dâu/rể, có ảnh đại diện hay không.',
          'Chọn cách sắp xếp: theo tên, năm sinh, đời hoặc cập nhật gần nhất; bấm tìm và dùng Tải thêm nếu có nhiều kết quả.',
          'Bấm Đặt lại để xoá toàn bộ điều kiện.'
        ]
      }
    ]
  },
  {
    id: 'danh-xung',
    icon: 'git-merge',
    title: 'Tính danh xưng',
    intro: 'Xác định cách gọi giữa hai thành viên dựa trên quan hệ trong cây.',
    link: { href: '/dashboard/kinship', label: 'Mở Danh xưng' },
    blocks: [
      {
        kind: 'steps',
        items: [
          'Mở Danh xưng, chọn người thứ nhất và người thứ hai trong cây.',
          'Bấm đổi chỗ nếu muốn hỏi theo chiều ngược lại.',
          'Xem kết quả danh xưng, đường đi quan hệ (ví dụ ông → bố → con) và bảng tra các danh xưng liên quan.'
        ]
      },
      {
        kind: 'note',
        text: 'Kết quả phụ thuộc vào dữ liệu cha mẹ, vợ/chồng và con cái đã nhập. Nếu thiếu quan hệ, kết quả có thể chưa xác định; hãy bổ sung quan hệ rồi tính lại.'
      }
    ]
  },
  {
    id: 'thu-tu-gia-pha',
    icon: 'list-ordered',
    title: 'Tính thứ tự gia phả',
    intro:
      'Công cụ cho quản trị hệ thống: tự tính đời và thứ tự sinh cho cả cây đang mở.',
    link: { href: '/dashboard/lineage', label: 'Mở Thứ tự gia phả' },
    blocks: [
      {
        kind: 'steps',
        items: [
          'Chỉ quản trị hệ thống mở được mục này (từ menu tài khoản).',
          'Bấm tính để xem trước các thay đổi: đời được tính từ các tổ tiên gốc (vợ/chồng đi cùng đời), thứ tự sinh xếp theo năm sinh giữa các anh chị em cùng cha hoặc cùng mẹ.',
          'Xem kỹ bảng xem trước, sau đó bấm áp dụng để ghi vào dữ liệu. Nếu chưa hài lòng thì không áp dụng.'
        ]
      },
      {
        kind: 'bullets',
        heading: 'Cách tính',
        items: [
          'Người có vợ/chồng nhưng không có cha mẹ trong cây được xem là dâu/rể.',
          'Thao tác áp dụng cho toàn bộ cây đang mở; hãy kiểm tra tên cây trước khi chạy.'
        ]
      },
      {
        kind: 'note',
        text: 'Hãy sao lưu dữ liệu trước khi áp dụng thay đổi hàng loạt. Nếu ứng dụng báo cơ sở dữ liệu chưa nâng cấp, hãy nhờ quản trị kỹ thuật chạy công cụ nâng cấp.'
      }
    ]
  },
  {
    id: 'pha-ky',
    icon: 'book-open',
    title: 'Phả ký',
    intro: 'Sách gia phả trình bày theo từng đời, sẵn sàng để in.',
    link: { href: '/dashboard/lineage/book', label: 'Mở Phả ký' },
    blocks: [
      {
        kind: 'bullets',
        heading: 'Trang phả ký gồm',
        items: [
          'Trang bìa có tên dòng họ, ngày in và mục lục.',
          'Các chương theo từng đời; mỗi người ghi thứ tự, họ tên, tên gọi khác, ngày sinh, ngày mất (dương lịch và ngày giỗ âm lịch), nơi an táng, cha mẹ, vợ/chồng (chú thích dâu/rể) và con cái (chú thích con nuôi).'
        ]
      },
      {
        kind: 'steps',
        items: [
          'Mở Phả ký từ menu tài khoản.',
          'Kiểm tra thông tin trên các đời.',
          'Bấm In để in trực tiếp hoặc chọn Lưu thành PDF trong hộp thoại in; bật Background graphics nếu muốn giữ đường kẻ và trang trí.'
        ]
      },
      {
        kind: 'note',
        text: 'Phả ký lấy dữ liệu của cây đang mở. Hãy chuyển đúng cây trước khi in.'
      }
    ]
  },
  {
    id: 'su-kien',
    icon: 'calendar',
    title: 'Sự kiện và lịch âm',
    intro: 'Theo dõi sinh nhật, ngày giỗ và sự kiện riêng của dòng họ.',
    link: { href: '/dashboard/events', label: 'Mở Sự kiện' },
    blocks: [
      {
        kind: 'bullets',
        heading: 'Trang Sự kiện',
        items: [
          'Hiển thị ngày hôm nay (dương lịch và âm lịch), số sự kiện hôm nay và trong 7 ngày tới.',
          'Bộ lọc: tất cả, sinh nhật, ngày giỗ, sự kiện riêng, sự kiện đã qua; có tuỳ chọn hiện hoặc ẩn sinh nhật người đã mất.',
          'Bấm vào một sự kiện để mở hồ sơ thành viên liên quan.'
        ]
      },
      {
        kind: 'steps',
        heading: 'Thêm, sửa và xoá sự kiện riêng',
        items: [
          'Bấm Thêm sự kiện, nhập tên sự kiện.',
          'Chọn ngày dương lịch hoặc âm lịch; chọn lặp lại: không lặp, hàng năm theo dương lịch hoặc hàng năm theo âm lịch (ví dụ ngày giỗ).',
          'Có thể nhập địa điểm và mô tả, rồi lưu.',
          'Người tạo sự kiện hoặc quản trị cây được sửa/xoá sự kiện riêng (xoá cần xác nhận). Thành viên khác vẫn thêm được sự kiện của riêng mình.'
        ]
      },
      {
        kind: 'steps',
        heading: 'Thêm vào lịch (ICS)',
        items: [
          'Chọn số ngày nhắc trước (không nhắc hoặc vài ngày trước).',
          'Bấm Thêm vào lịch để tải tệp .ics gồm sinh nhật, ngày giỗ (năm nay và 4 năm sau) và sự kiện riêng.',
          'Mở tệp .ics để nhập vào Google Calendar, Apple Calendar hoặc Outlook.'
        ]
      },
      {
        kind: 'tip',
        text: 'Sinh nhật và ngày giỗ được tính theo ngày âm lịch nếu hồ sơ có ngày giỗ âm lịch, và tự cập nhật theo từng năm.'
      }
    ]
  },
  {
    id: 'thu-vien-anh',
    icon: 'image',
    title: 'Thư viện ảnh',
    intro: 'Lưu ảnh gia đình, kỷ niệm và gắn thẻ thành viên.',
    link: { href: '/dashboard/gallery', label: 'Mở Thư viện ảnh' },
    blocks: [
      {
        kind: 'bullets',
        heading: 'Xem ảnh',
        items: [
          'Chuyển giữa dạng lưới và dòng thời gian theo năm.',
          'Lọc theo thành viên; bấm ảnh để mở xem lớn và chuyển ảnh trước/sau bằng mũi tên.',
          'Trong hồ sơ thành viên có dải ảnh đã gắn thẻ, bấm để mở thư viện.'
        ]
      },
      {
        kind: 'steps',
        heading: 'Thêm và quản lý ảnh (quản trị cây)',
        items: [
          'Bấm Thêm ảnh, chọn hoặc kéo thả ảnh (JPG, PNG, WebP, GIF tối đa 10 MB; ảnh lớn được tự thu nhỏ).',
          'Nhập tiêu đề (bắt buộc), ngày sự kiện, mô tả và gắn thẻ thành viên liên quan.',
          'Lưu ảnh. Trong ảnh đang xem, quản trị cây có thể sửa thông tin hoặc xoá ảnh (có xác nhận).'
        ]
      },
      {
        kind: 'note',
        text: 'Ảnh thư viện không nằm trong tệp sao lưu JSON. Hãy tải ảnh gốc từ Supabase Storage (thư mục gallery) nếu cần sao lưu lâu dài.'
      }
    ]
  },
  {
    id: 'anh-net-ve',
    icon: 'pen',
    title: 'Ảnh nét vẽ',
    intro:
      'Biến ảnh chụp thành tranh nét vẽ đơn giản để làm ảnh đại diện thành viên.',
    link: { href: '/dashboard/sketch', label: 'Mở Ảnh nét vẽ' },
    blocks: [
      {
        kind: 'steps',
        heading: 'Thực hiện',
        items: [
          'Mở Ảnh nét vẽ, kéo ảnh chân dung vào khung hoặc bấm để chọn ảnh (JPG, PNG, WebP, GIF tối đa 20 MB).',
          'Ảnh được xử lý ngay trên trình duyệt; chờ vài giây để ra ảnh nét vẽ.',
          'Chọn độ chi tiết: Đơn giản, Cân bằng hoặc Chi tiết; chọn cách cắt: Ưu tiên khuôn mặt (cho ảnh dọc) hoặc Chính giữa. Ảnh cập nhật ngay.',
          'Xem thử ở cỡ ảnh đại diện (64px và 40px). Ưng ý thì bấm Tải ảnh PNG để lưu về máy.',
          'Để gắn vào thành viên: ở mục Dùng làm ảnh đại diện, chọn thành viên trong cây đang mở rồi bấm Đặt làm ảnh đại diện.'
        ]
      },
      {
        kind: 'bullets',
        heading: 'Quyền và dữ liệu',
        items: [
          'Chỉ quản trị cây và biên tập được đặt ảnh đại diện; người chỉ xem vẫn tạo, xem và tải ảnh nét vẽ được.',
          'Ảnh gốc không rời khỏi máy bạn. Chỉ ảnh PNG 512×512 sau khi vẽ được gửi lên khi bạn bấm áp dụng.',
          'Ảnh đại diện cũ của thành viên sẽ được thay và xoá khỏi kho lưu trữ.'
        ]
      },
      {
        kind: 'tip',
        text: 'Ảnh chân dung chính diện, ánh sáng đều, nền đơn giản và khuôn mặt chiếm phần lớn khung hình sẽ cho nét vẽ rõ nhất. Với ảnh dọc, chọn Ưu tiên khuôn mặt để không mất phần đầu.'
      }
    ]
  },
  {
    id: 'chia-se',
    icon: 'share',
    title: 'Chia sẻ cây công khai',
    intro: 'Tạo liên kết chỉ xem để gửi cho họ hàng không có tài khoản.',
    link: { href: '/dashboard/share', label: 'Mở Chia sẻ' },
    blocks: [
      {
        kind: 'steps',
        heading: 'Tạo liên kết chia sẻ (quản trị cây)',
        items: [
          'Mở Chia sẻ, nhập tên gợi nhớ cho liên kết.',
          'Chọn phạm vi: toàn bộ cây hoặc chỉ một nhánh từ một thành viên.',
          'Chọn ngày hết hạn nếu muốn; bật hoặc tắt Hiển thị ghi chú và nơi an táng.',
          'Lưu để tạo liên kết, rồi bấm Sao chép để gửi đi.'
        ]
      },
      {
        kind: 'bullets',
        heading: 'Quản lý liên kết',
        items: [
          'Danh sách hiện trạng thái (đang hoạt động, đã thu hồi, hết hạn), lượt xem và lần xem gần nhất.',
          'Có thể thu hồi (tắt ngay), bật lại hoặc xoá liên kết (có xác nhận).',
          'Người nhận mở liên kết sẽ thấy cây chỉ xem, tìm kiếm được thành viên, xem quan hệ và bấm chọn từng người; không thể sửa gì.'
        ]
      },
      {
        kind: 'note',
        text: 'Thông tin liên hệ, nghề nghiệp, nơi ở và ảnh đại diện luôn được ẩn trên trang công khai. Hãy kiểm tra kỹ phạm vi trước khi chia sẻ nhánh, vì ai có liên kết đều xem được nội dung trong phạm vi đó cho tới khi bạn thu hồi hoặc liên kết hết hạn.'
      }
    ]
  },
  {
    id: 'quan-tri-nguoi-dung',
    icon: 'user-cog',
    title: 'Quản trị người dùng',
    intro:
      'Quản trị hệ thống tạo tài khoản, duyệt, khoá và phân quyền toàn hệ thống.',
    link: { href: '/dashboard/users', label: 'Mở Quản trị người dùng' },
    blocks: [
      {
        kind: 'steps',
        heading: 'Duyệt tài khoản mới',
        items: [
          'Khi có người đăng ký, tài khoản ở trạng thái chờ và chưa đăng nhập được.',
          'Mở Người dùng, tìm tài khoản và kích hoạt để duyệt.',
          'Sau khi được duyệt, gán tài khoản đó vào cây trong Quản lý cây để họ xem được dữ liệu.'
        ]
      },
      {
        kind: 'steps',
        heading: 'Tạo và quản lý tài khoản',
        items: [
          'Bấm tạo người dùng, nhập email, mật khẩu (tối thiểu 8 ký tự), vai trò toàn hệ thống và trạng thái hoạt động.',
          'Đổi vai trò bằng nút đổi quyền cạnh người dùng (Thành viên, Biên tập, Quản trị).',
          'Khoá hoặc mở khoá tài khoản bằng nút trạng thái; tài khoản bị khoá không đăng nhập được.',
          'Xoá người dùng bằng nút xoá và xác nhận; thao tác không khôi phục được.'
        ]
      }
    ]
  },
  {
    id: 'sao-luu-du-lieu',
    icon: 'database',
    title: 'Sao lưu và khôi phục dữ liệu',
    intro: 'Dành cho quản trị hệ thống, áp dụng cho cây đang mở.',
    link: { href: '/dashboard/data', label: 'Mở Sao lưu & khôi phục' },
    blocks: [
      {
        kind: 'bullets',
        heading: 'Xuất dữ liệu và sao lưu',
        items: [
          'Xuất JSON: tệp sao lưu đầy đủ để khôi phục lại sau này.',
          'Xuất GEDCOM: để trao đổi với phần mềm gia phả khác.',
          'Xuất CSV (zip): để mở bằng Excel hoặc Google Sheets.',
          'Có thể xuất toàn bộ dữ liệu hoặc chỉ một nhánh từ một gốc.',
          'Tệp sao lưu không chứa ảnh đại diện và ảnh thư viện. Hãy tải riêng hai thư mục avatars và gallery trên Supabase Storage nếu cần giữ ảnh.'
        ]
      },
      {
        kind: 'steps',
        heading: 'Khôi phục dữ liệu',
        items: [
          'Chọn tệp .json, .ged hoặc .zip xuất từ ứng dụng (tối đa 25 MB; bản demo trên Vercel giới hạn khoảng 4,5 MB, tự host không giới hạn).',
          'Xem bản tóm tắt và cảnh báo (ví dụ GEDCOM bị thay ký tự hoặc dùng mã ANSEL, tên quá dài bị cắt, bỏ ghi chú và nguồn, người không có tên). Với GEDCOM, chọn thứ tự tên: họ trước hay giữ như trong tệp.',
          'Chọn một trong hai cách: Thay toàn bộ cây — xoá hết dữ liệu hiện tại rồi nhập lại (không khôi phục được, hãy sao lưu trước); hoặc Nối thêm vào cây hiện tại — giữ dữ liệu cũ, người trùng sẽ thành hồ sơ riêng (chạy Rà trùng ngay sau khi nhập; cần cơ sở dữ liệu đã nâng cấp).',
          'Xác nhận để khôi phục và chờ thông báo hoàn tất.'
        ]
      },
      {
        kind: 'bullets',
        heading: 'Tính lại ngày âm lịch',
        items: [
          'Công cụ so sánh ngày giỗ âm lịch đang lưu với ngày được tính lại theo lịch âm Việt Nam.',
          'Xem các dòng lệch, chọn dòng muốn cập nhật rồi áp dụng. Nên sao lưu trước; ngày âm do người dùng tự nhập sẽ được bỏ qua.'
        ]
      },
      {
        kind: 'steps',
        heading: 'Rà trùng và gộp hồ sơ',
        items: [
          'Bấm rà trùng để tìm các nhóm trùng tên và năm sinh.',
          'Mở nhóm trùng, chọn hồ sơ giữ lại và hồ sơ gộp vào; xem trước các quan hệ và thông tin sẽ được chuyển sang.',
          'Xác nhận gộp; nên sao lưu trước khi gộp.'
        ]
      },
      {
        kind: 'steps',
        heading: 'Kiểm tra dữ liệu',
        items: [
          'Bấm kiểm tra để quét các điểm bất thường (ngày tháng vô lý, quan hệ bất thường, thiếu thông tin).',
          'Đây là thao tác chỉ đọc; bấm vào từng mục để mở hồ sơ và sửa.'
        ]
      }
    ]
  },
  {
    id: 'meo-xu-ly-su-co',
    icon: 'lightbulb',
    title: 'Xử lý sự cố thường gặp',
    intro: 'Vài nguyên nhân phổ biến và cách xử lý nhanh.',
    blocks: [
      {
        kind: 'table',
        headers: ['Tình huống', 'Cách xử lý'],
        rows: [
          {
            label: 'Không thấy cây nào sau khi đăng nhập',
            text: 'Tài khoản đã được duyệt nhưng chưa được gán vào cây. Nhờ quản trị cây thêm bạn vào cây trong Quản lý cây.'
          },
          {
            label: 'Bị chuyển về trang tổng quan khi mở chức năng',
            text: 'Chức năng đó cần quyền cao hơn (Người dùng, Thứ tự gia phả, Sao lưu cần quản trị hệ thống; Quản lý cây và Chia sẻ cần quản trị cây). Hãy chuyển đúng cây hoặc nhờ quản trị viên.'
          },
          {
            label: 'Không thêm, sửa hay xoá được thành viên',
            text: 'Bạn đang ở vai trò chỉ xem hoặc đang mở nhầm cây. Kiểm tra tên cây trên thanh đầu trang và vai trò của bạn.'
          },
          {
            label: 'Không xoá được thành viên',
            text: 'Thành viên còn quan hệ cha mẹ, vợ/chồng hoặc con cái. Xoá các quan hệ đó trước rồi xoá thành viên.'
          },
          {
            label: 'Ảnh nét vẽ không giống người',
            text: 'Chọn ảnh chân dung rõ mặt, chính diện, ánh sáng đều; thử mức Cân bằng hoặc Chi tiết; với ảnh dọc chọn Ưu tiên khuôn mặt.'
          },
          {
            label: 'Không đặt được ảnh đại diện từ Ảnh nét vẽ',
            text: 'Bạn cần quyền biên tập và phải chọn thành viên trong cây đang mở. Người chỉ xem chỉ tải được ảnh PNG về máy.'
          },
          {
            label: 'Quên mật khẩu hoặc muốn đăng xuất mọi thiết bị',
            text: 'Dùng Quên mật khẩu ở trang đăng nhập, hoặc đăng nhập lại và dùng Đăng xuất khỏi tất cả thiết bị trong Tài khoản & bảo mật.'
          },
          {
            label: 'Liên kết chia sẻ không mở được',
            text: 'Liên kết đã bị thu hồi, hết hạn hoặc sai địa chỉ. Quản trị cây có thể tạo liên kết mới.'
          },
          {
            label: 'Khôi phục báo quá lớn hoặc thiếu chức năng',
            text: 'Tệp vượt giới hạn 25 MB (hoặc khoảng 4,5 MB trên bản demo Vercel). Chế độ Nối thêm cần cơ sở dữ liệu đã nâng cấp; hãy nhờ quản trị kỹ thuật.'
          },
          {
            label: 'Không thấy thông tin liên hệ trong hồ sơ',
            text: 'Số điện thoại, nghề nghiệp, nơi ở chỉ quản trị viên thấy. Đây là thiết kế bảo mật, không phải lỗi.'
          }
        ]
      }
    ]
  }
]

const en: GuideSection[] = [
  {
    id: 'bat-dau',
    icon: 'rocket',
    title: 'Quick start',
    intro: 'Sign in, get to know the main screen, and find the task you need.',
    link: { href: '/dashboard', label: 'Open the dashboard' },
    blocks: [
      {
        kind: 'steps',
        heading: 'Sign in and open the app',
        items: [
          'Open the sign-in page, enter your email and password, and select Sign in.',
          'If you do not have an account, select Sign up and enter an email and password (at least 8 characters). New accounts wait for approval.',
          'Wait for an administrator to approve the account and assign trees. Once approved, you only see the trees you have been given access to.',
          'Forgot your password: select Forgot password on the sign-in page and enter your email to receive a reset link.'
        ]
      },
      {
        kind: 'bullets',
        heading: 'On the top bar',
        items: [
          'The logo on the left returns to the dashboard.',
          'The tree button switches quickly between the trees you can view.',
          'The quick search field: click it or press Ctrl + K (⌘ + K on Mac) to find members by name from any screen, with or without diacritics.',
          'The language button switches between Vietnamese and English.',
          'The account button on the right opens a menu with every feature page, the Guide, Line sketch, Account & security, and Sign out.'
        ]
      },
      {
        kind: 'text',
        heading: 'What the dashboard shows',
        paragraphs: [
          'The date card shows today in the solar and lunar calendar, along with events in the next 30 days (birthdays, death anniversaries, custom events). Click an event card to open the member profile, or click the event area to open the Events page.',
          'The feature cards are Family tree, Kinship, Statistics, Gallery, Guide, and Line sketch. Administrators also see an Admin section: Users, Lineage order, and Backup & restore.'
        ]
      },
      {
        kind: 'tip',
        text: 'If a feature is missing, your account may not have permission in the open tree — switch trees or ask an administrator.'
      }
    ]
  },
  {
    id: 'tai-khoan',
    icon: 'lock',
    title: 'Account and security',
    intro:
      'Change your password, turn on two-factor authentication, and manage sessions.',
    link: { href: '/dashboard/account', label: 'Open Account & security' },
    blocks: [
      {
        kind: 'steps',
        heading: 'Change your password',
        items: [
          'Open the account menu and choose Account & security.',
          'Enter your current password, a new password (at least 8 characters), and confirm the new password.',
          'Save. If you forgot your current password, use Forgot password on the sign-in page.'
        ]
      },
      {
        kind: 'steps',
        heading: 'Turn on two-factor authentication (2FA)',
        items: [
          'In the two-factor section, select enable and scan the QR code with an authenticator app (Google Authenticator, Microsoft Authenticator, Authy...).',
          'If you cannot scan the QR code, enter the manual key shown beside it.',
          'Enter the 6-digit code from the app to finish. On later sign-ins you will enter this 6-digit code after your password.',
          'To turn 2FA off, select disable and confirm as instructed on screen.'
        ]
      },
      {
        kind: 'bullets',
        heading: 'Manage sessions',
        items: [
          'Sign out of all devices cancels every active session, including the device you are using; you will need to sign in again.',
          'Sign out in the account menu only ends the session in the current browser.'
        ]
      },
      {
        kind: 'tip',
        text: 'Use a password dedicated to the family tree, not one you reuse for email or social media.'
      }
    ]
  },
  {
    id: 'vai-tro',
    icon: 'shield',
    title: 'Roles and permissions',
    intro:
      'Each account has its own role in each tree; the same person can be an admin in one tree and view-only in another.',
    blocks: [
      {
        kind: 'table',
        headers: ['Role', 'Main permissions'],
        rows: [
          {
            label: 'System administrator',
            text: 'Admin in every tree. Manages users, creates and deletes trees, calculates lineage order, and backs up or restores data.'
          },
          {
            label: 'Tree administrator',
            text: 'Manages the open tree: create, rename, and delete trees; add tree members and set their roles; add, edit, and delete gallery photos; create and revoke share links; add, edit, and delete members and relationships; add, edit, and delete custom events.'
          },
          {
            label: 'Editor',
            text: 'Adds, edits, and deletes members and relationships in the tree; applies line-sketch avatars; adds custom events and can only edit or delete events they created.'
          },
          {
            label: 'Member (view only)',
            text: 'Views the tree, list, search, kinship, statistics, lineage book, gallery, and events. Cannot edit data or change avatars; can still create and download line sketches and add their own custom events.'
          }
        ]
      },
      {
        kind: 'bullets',
        heading: 'About permissions',
        items: [
          'Permissions follow the open tree. Check the tree name on the top bar before making changes.',
          'Some pages are for system administrators only (Users, Lineage order, Backup & restore), so people without access do not see them in the menu or are sent back to the dashboard.',
          'New sign-ups must be activated by an administrator and assigned to a tree before they can see any data.'
        ]
      }
    ]
  },
  {
    id: 'cay-gia-pha',
    icon: 'folder',
    title: 'Manage family trees',
    intro:
      'The system can hold several separate trees or families, each with its own members and permissions.',
    link: { href: '/dashboard/trees', label: 'Open Manage trees' },
    blocks: [
      {
        kind: 'steps',
        heading: 'Create a tree',
        items: [
          'In the account menu, choose Manage trees (visible to tree administrators and system administrators).',
          'Enter a tree name and a short description, then create it.',
          'The new tree appears in the list and in the tree button on the top bar.'
        ]
      },
      {
        kind: 'steps',
        heading: 'Switch, rename, and delete trees',
        items: [
          'Click the tree name on the top bar to choose the working tree, or select Switch in the tree list.',
          'Rename or edit the description with the edit button on each tree.',
          'Delete a tree: select delete and confirm. All members, relationships, events, and photos in that tree are deleted permanently. Back up first if you need to keep the data.'
        ]
      },
      {
        kind: 'steps',
        heading: 'Add members and assign roles',
        items: [
          "In a tree's member section, select add member.",
          'Choose a registered, approved account (accounts still pending approval do not appear).',
          'Pick the role in the tree: Member (view only), Editor, or Tree administrator.',
          'Save. That person only sees the trees they are assigned when they sign in.',
          'Remove someone from the tree with the remove button beside their name and confirm.'
        ]
      },
      {
        kind: 'note',
        text: 'Creating an account does not add that person to any tree. Assign them to a tree in Manage trees so they can see data.'
      }
    ]
  },
  {
    id: 'thanh-vien',
    icon: 'user-plus',
    title: 'Add, edit, and delete members',
    intro: 'Manage individual profiles in the open tree.',
    link: { href: '/dashboard/members', label: 'Open Family tree' },
    blocks: [
      {
        kind: 'steps',
        heading: 'Add a new member',
        items: [
          'Open Family tree and select Add member (shown only when you have editing permission).',
          'Enter the full name (required), optionally add other names, choose a gender, and mark in-law if they married into the family.',
          'Enter birth order, generation (you can choose to update generations of descendants below), solar birth date, and living or deceased status.',
          'If deceased: enter the lunar death anniversary date (leap months supported) or the solar death date, burial place, and notes.',
          'Save. You can also upload an avatar right in the form (JPG, PNG, WebP, GIF up to 10 MB), replace it, or remove it.'
        ]
      },
      {
        kind: 'bullets',
        heading: 'Private information',
        items: [
          'Phone number, occupation, and current residence are private; only administrators can see and edit them. Viewers and editors do not see these fields.',
          'Notes and burial place are hidden on public share pages unless the person creating the link allows them.'
        ]
      },
      {
        kind: 'steps',
        heading: 'View and edit a profile',
        items: [
          'Click a member in the list or tree to open the details dialog, or open their full profile page to see parents, spouses, and children.',
          'Select Edit to change details. If you have changes you want to discard, select Cancel and confirm.',
          'The profile page has a Print button to print or save as PDF through your browser print dialog.'
        ]
      },
      {
        kind: 'steps',
        heading: 'Delete a member',
        items: [
          'Open the member profile and select Delete.',
          'If the member still has parent, spouse, or child relationships, the app will not delete them — remove those relationships first.',
          'Confirm deletion. This cannot be undone; back up first.'
        ]
      }
    ]
  },
  {
    id: 'quan-he',
    icon: 'git-merge',
    title: 'Family relationships',
    intro:
      'Connect parents, children, and spouses to build the tree correctly.',
    link: { href: '/dashboard/members', label: 'Open Family tree' },
    blocks: [
      {
        kind: 'steps',
        heading: 'Add a relationship from a profile',
        items: [
          "Open a member's edit page and go to the Relationships section.",
          'Choose the relationship type: parent, spouse, or child.',
          'For a child, choose biological or adopted, optionally add a note, then find and pick an existing member.',
          'For a spouse, the quick-add button creates a new person and links the relationship at the same time.',
          'Save. The relationship appears on both profiles.'
        ]
      },
      {
        kind: 'steps',
        heading: 'Add several children at once',
        items: [
          'In the Relationships section, select bulk add children.',
          'Choose the other parent if known (or leave it empty), then add rows with birth order, full name (required), gender, and birth year.',
          'Select save all. If a row has an error, the app explains what to fix; valid rows are still saved.',
          'Remove a wrong relationship with the delete button beside it and confirm.'
        ]
      },
      {
        kind: 'bullets',
        heading: 'Data warnings',
        items: [
          'The app warns when: the mother died before the child was born, the father died more than 10 months before the birth, a marriage is between close relatives, or a marriage happened after death.',
          'Warnings catch mistyped dates; review them before ignoring.'
        ]
      }
    ]
  },
  {
    id: 'xem-cay',
    icon: 'network',
    title: 'Viewing the tree and list',
    intro:
      'Four ways to view the same data: list, tree, mind map, and bubbles.',
    link: { href: '/dashboard/members', label: 'Open Family tree' },
    blocks: [
      {
        kind: 'bullets',
        heading: 'Four view modes',
        items: [
          'List: the most compact, with search, filters, and sorting; best for looking up details.',
          'Tree: the traditional family tree showing generations, spouses, and descendants.',
          'Mind map: compact branches with collapse all and expand all buttons.',
          'Bubbles: circles grouped by generation, with a zoom slider, reset button, and fullscreen.'
        ]
      },
      {
        kind: 'bullets',
        heading: 'Search, filter, and sort',
        items: [
          'In the list, use name search and filters: gender, in-law, living or deceased, first child, alive, missing birth year, generation...',
          'Sort by birth year, name, generation, or last updated.',
          'On the tree, open the filter icon to show or hide avatars, hide expand/collapse buttons, auto-collapse by generation count, or hide in-laws, daughters, sons, males, and females.'
        ]
      },
      {
        kind: 'bullets',
        heading: 'Root, zoom, and image export',
        items: [
          'Choose the display root to view from any ancestor; your choice is remembered in the browser. The default is the earliest ancestor in the tree.',
          'On the tree: zoom out, zoom in, a percentage label, and a center button to bring the tree back to the middle of the screen.',
          'The Export button (with editing permission) saves the tree as a PNG image or a PDF in single-page, A4, or A3 size.'
        ]
      },
      {
        kind: 'tip',
        text: 'On a phone, rotate to landscape while viewing the tree or mind map to see more members.'
      }
    ]
  },
  {
    id: 'tim-kiem',
    icon: 'search',
    title: 'Search members',
    intro:
      'Search quickly from the top bar or use advanced search with several filters.',
    link: { href: '/dashboard/search', label: 'Open Advanced search' },
    blocks: [
      {
        kind: 'steps',
        heading: 'Quick search from any screen',
        items: [
          'Click the search field on the top bar or press Ctrl + K (⌘ + K on Mac).',
          'Type a name, with or without diacritics. Pick a result to open the profile quickly.'
        ]
      },
      {
        kind: 'steps',
        heading: 'Advanced search',
        items: [
          'Open Advanced search from the account menu or the Family tree page.',
          'Enter a keyword; filter by gender, generation, living or deceased, birth year range, death year range, in-law, and whether an avatar exists.',
          'Pick a sort order: name, birth year, generation, or last updated; search and select Load more if there are many results.',
          'Select Reset to clear every filter.'
        ]
      }
    ]
  },
  {
    id: 'danh-xung',
    icon: 'git-merge',
    title: 'Kinship terms',
    intro:
      'Find how two members should address each other based on their relationships in the tree.',
    link: { href: '/dashboard/kinship', label: 'Open Kinship' },
    blocks: [
      {
        kind: 'steps',
        items: [
          'Open Kinship and choose the first and second person in the tree.',
          'Use swap if you want to ask in the opposite direction.',
          'Read the kinship term, the relationship path (for example grandfather → father → child), and the reference table of related terms.'
        ]
      },
      {
        kind: 'note',
        text: 'The result depends on the parent, spouse, and child data entered. If relationships are missing, the result may be undetermined; add the relationships and calculate again.'
      }
    ]
  },
  {
    id: 'thu-tu-gia-pha',
    icon: 'list-ordered',
    title: 'Calculate lineage order',
    intro:
      'A system administrator tool that calculates generations and birth order for the open tree.',
    link: { href: '/dashboard/lineage', label: 'Open Lineage order' },
    blocks: [
      {
        kind: 'steps',
        items: [
          'Only system administrators can open this page (from the account menu).',
          'Select calculate to preview changes: generations are calculated from root ancestors (spouses share a generation), and birth order is sorted by birth year among siblings with the same father or mother.',
          'Review the preview table carefully, then select apply to save. If anything looks wrong, do not apply.'
        ]
      },
      {
        kind: 'bullets',
        heading: 'How it works',
        items: [
          'A person with a spouse but no parents in the tree is treated as an in-law.',
          'The change applies to the whole open tree; check the tree name before running it.'
        ]
      },
      {
        kind: 'note',
        text: 'Back up before applying bulk changes. If the app reports the database needs an upgrade, ask your technical administrator to run the upgrade tool.'
      }
    ]
  },
  {
    id: 'pha-ky',
    icon: 'book-open',
    title: 'Lineage book',
    intro: 'A printable family book laid out by generation.',
    link: { href: '/dashboard/lineage/book', label: 'Open Lineage book' },
    blocks: [
      {
        kind: 'bullets',
        heading: 'What the book contains',
        items: [
          'A cover with the family surname title, print date, and a table of contents.',
          'Chapters by generation; each person lists order, full name, other names, birth date, death date (solar and lunar death anniversary), burial place, parents, spouses (marked in-law), and children (marked adopted).'
        ]
      },
      {
        kind: 'steps',
        items: [
          'Open the Lineage book from the account menu.',
          'Check the information across generations.',
          'Select Print to print directly or choose Save as PDF in the print dialog; turn on Background graphics to keep rules and decorations.'
        ]
      },
      {
        kind: 'note',
        text: 'The book uses data from the open tree. Switch to the right tree before printing.'
      }
    ]
  },
  {
    id: 'su-kien',
    icon: 'calendar',
    title: 'Events and lunar calendar',
    intro: "Track birthdays, death anniversaries, and the family's own events.",
    link: { href: '/dashboard/events', label: 'Open Events' },
    blocks: [
      {
        kind: 'bullets',
        heading: 'The Events page',
        items: [
          'Shows today (solar and lunar), the number of events today, and events in the next 7 days.',
          'Filters: all, birthdays, death anniversaries, custom events, past events; there is a toggle to show or hide birthdays of deceased members.',
          'Click an event to open the related member profile.'
        ]
      },
      {
        kind: 'steps',
        heading: 'Add, edit, and delete custom events',
        items: [
          'Select Add event and enter the event name.',
          'Choose a solar or lunar date; choose recurrence: none, yearly solar, or yearly lunar (for example a death anniversary).',
          'You can add a location and description, then save.',
          'The creator or a tree administrator can edit or delete a custom event (deleting asks for confirmation). Other members can still add their own events.'
        ]
      },
      {
        kind: 'steps',
        heading: 'Add to calendar (ICS)',
        items: [
          'Choose how many days before to be reminded (no reminder or a few days).',
          'Select Add to calendar to download an .ics file with birthdays, death anniversaries (this year and the next 4), and custom events.',
          'Open the .ics file to import it into Google Calendar, Apple Calendar, or Outlook.'
        ]
      },
      {
        kind: 'tip',
        text: 'Birthdays and death anniversaries follow the lunar calendar when a lunar death date is stored, and update automatically each year.'
      }
    ]
  },
  {
    id: 'thu-vien-anh',
    icon: 'image',
    title: 'Photo gallery',
    intro: 'Keep family photos and memories, and tag members in them.',
    link: { href: '/dashboard/gallery', label: 'Open Gallery' },
    blocks: [
      {
        kind: 'bullets',
        heading: 'Viewing photos',
        items: [
          'Switch between the grid view and the timeline grouped by year.',
          'Filter by member; click a photo to open the lightbox and move between photos with the arrows.',
          'A member profile shows a strip of tagged photos; click one to open the gallery.'
        ]
      },
      {
        kind: 'steps',
        heading: 'Add and manage photos (tree administrator)',
        items: [
          'Select Add photo, then choose or drop an image (JPG, PNG, WebP, GIF up to 10 MB; large photos are resized automatically).',
          'Enter a title (required), event date, description, and tag related members.',
          'Save. In the lightbox, a tree administrator can edit the details or delete the photo (with confirmation).'
        ]
      },
      {
        kind: 'note',
        text: 'Gallery photos are not included in the JSON backup file. Download the originals from Supabase Storage (gallery folder) if you need a long-term backup.'
      }
    ]
  },
  {
    id: 'anh-net-ve',
    icon: 'pen',
    title: 'Line sketch',
    intro:
      'Turn a portrait photo into a simple line drawing to use as a member avatar.',
    link: { href: '/dashboard/sketch', label: 'Open Line sketch' },
    blocks: [
      {
        kind: 'steps',
        heading: 'How to do it',
        items: [
          'Open Line sketch, drop a portrait into the box or click to choose one (JPG, PNG, WebP, GIF up to 20 MB).',
          'The photo is processed right in your browser; wait a moment for the sketch.',
          'Choose a detail level: Simple, Balanced, or Detailed; choose the crop: Face first (for tall photos) or Centered. The sketch updates immediately.',
          'Preview it at avatar size (64px and 40px). When happy, select Download PNG to save it.',
          'To attach it to a member: under Use as member avatar, pick a member from the open tree and select Set as avatar.'
        ]
      },
      {
        kind: 'bullets',
        heading: 'Permissions and data',
        items: [
          'Only tree administrators and editors can set avatars; view-only members can still create, preview, and download line sketches.',
          'The original photo never leaves your device. Only the finished 512×512 PNG sketch is uploaded when you apply it.',
          "The member's previous avatar is replaced and removed from storage."
        ]
      },
      {
        kind: 'tip',
        text: 'A straight-on portrait with even lighting, a plain background, and the face filling most of the frame gives the clearest lines. For tall photos, choose Face first so the head is not cropped.'
      }
    ]
  },
  {
    id: 'chia-se',
    icon: 'share',
    title: 'Public tree sharing',
    intro: 'Create a view-only link to send to relatives without an account.',
    link: { href: '/dashboard/share', label: 'Open Share' },
    blocks: [
      {
        kind: 'steps',
        heading: 'Create a share link (tree administrator)',
        items: [
          'Open Share and enter a label for the link.',
          'Choose the scope: the whole tree or only a branch from one member.',
          'Choose an expiry date if needed; turn Show notes and burial place on or off.',
          'Save to create the link, then select Copy to send it.'
        ]
      },
      {
        kind: 'bullets',
        heading: 'Manage links',
        items: [
          'The list shows status (active, revoked, expired), views, and last viewed time.',
          'You can revoke a link (stops immediately), reactivate it, or delete it (with confirmation).',
          'Anyone opening the link sees a read-only tree, can search members, view relationships, and click each person; they cannot change anything.'
        ]
      },
      {
        kind: 'note',
        text: 'Contact details, occupation, residence, and avatars are always hidden on the public page. Check the scope carefully before sharing a branch, because anyone with the link can view everything inside that scope until you revoke it or it expires.'
      }
    ]
  },
  {
    id: 'quan-tri-nguoi-dung',
    icon: 'user-cog',
    title: 'User administration',
    intro:
      'System administrators create accounts, approve them, lock them, and set system-wide roles.',
    link: { href: '/dashboard/users', label: 'Open User administration' },
    blocks: [
      {
        kind: 'steps',
        heading: 'Approve new accounts',
        items: [
          'When someone signs up, the account waits and cannot sign in yet.',
          'Open Users, find the account, and activate it to approve it.',
          'Once approved, assign that account to a tree in Manage trees so they can see data.'
        ]
      },
      {
        kind: 'steps',
        heading: 'Create and manage accounts',
        items: [
          'Select create user and enter an email, password (at least 8 characters), system-wide role, and active status.',
          'Change a role with the role button beside the user (Member, Editor, Admin).',
          'Lock or unlock an account with the status button; a locked account cannot sign in.',
          'Delete a user with the delete button and confirm; this cannot be undone.'
        ]
      }
    ]
  },
  {
    id: 'sao-luu-du-lieu',
    icon: 'database',
    title: 'Backup and restore data',
    intro: 'For system administrators; applies to the open tree.',
    link: { href: '/dashboard/data', label: 'Open Backup & restore' },
    blocks: [
      {
        kind: 'bullets',
        heading: 'Export and back up',
        items: [
          'Export JSON: a complete backup file you can restore later.',
          'Export GEDCOM: for exchanging data with other family tree software.',
          'Export CSV (zip): to open in Excel or Google Sheets.',
          'You can export all data or only a branch from one root.',
          'Backup files do not contain avatars or gallery photos. Download the avatars and gallery folders from Supabase Storage separately if you need the images.'
        ]
      },
      {
        kind: 'steps',
        heading: 'Restore data',
        items: [
          'Choose a .json, .ged, or .zip file exported from this app (up to 25 MB; the Vercel demo is limited to about 4.5 MB, self-hosting is unlimited).',
          'Review the summary and warnings (for example GEDCOM with replaced characters or ANSEL encoding, truncated names, dropped notes and sources, unnamed people). For GEDCOM, choose name order: surname first or as in the file.',
          'Choose one of two modes: Replace the whole tree — deletes all current data and imports again (irreversible; back up first); or Append to the current tree — keeps existing data, duplicates become separate profiles (run Duplicate scan right after importing; requires an upgraded database).',
          'Confirm the restore and wait for the completion message.'
        ]
      },
      {
        kind: 'bullets',
        heading: 'Recompute lunar dates',
        items: [
          'The tool compares stored lunar death dates with dates recalculated by the Vietnamese lunar calendar.',
          'Review mismatched rows, select the ones to update, and apply. Back up first; lunar dates entered manually by users are skipped.'
        ]
      },
      {
        kind: 'steps',
        heading: 'Duplicate scan and merge',
        items: [
          'Select scan duplicates to find groups with the same name and birth year.',
          'Open a group, choose the profile to keep and the profile to merge into, and preview the relationships and details that will be moved.',
          'Confirm the merge; back up before merging.'
        ]
      },
      {
        kind: 'steps',
        heading: 'Data check',
        items: [
          'Select check to scan for anomalies (impossible dates, unusual relationships, missing details).',
          'This is read-only; click any item to open the profile and fix it.'
        ]
      }
    ]
  },
  {
    id: 'meo-xu-ly-su-co',
    icon: 'lightbulb',
    title: 'Troubleshooting common issues',
    intro: 'A few common causes and quick fixes.',
    blocks: [
      {
        kind: 'table',
        headers: ['Situation', 'What to do'],
        rows: [
          {
            label: 'No trees appear after signing in',
            text: 'Your account is approved but has not been assigned to a tree yet. Ask a tree administrator to add you in Manage trees.'
          },
          {
            label: 'Sent back to the dashboard when opening a feature',
            text: 'That feature needs a higher role (Users, Lineage order, and Backup need a system administrator; Manage trees and Share need a tree administrator). Switch to the right tree or ask an administrator.'
          },
          {
            label: 'Cannot add, edit, or delete members',
            text: 'You are in a view-only role or the wrong tree is open. Check the tree name on the top bar and your role.'
          },
          {
            label: 'Cannot delete a member',
            text: 'The member still has parent, spouse, or child relationships. Remove those relationships first, then delete the member.'
          },
          {
            label: 'The sketch does not look like the person',
            text: 'Choose a clear, straight-on portrait with even lighting; try Balanced or Detailed; for tall photos choose Face first.'
          },
          {
            label: 'Cannot set an avatar from Line sketch',
            text: 'You need editing permission and must choose a member in the open tree. View-only members can only download the PNG.'
          },
          {
            label: 'Forgot password or want to sign out everywhere',
            text: 'Use Forgot password on the sign-in page, or sign in again and use Sign out of all devices in Account & security.'
          },
          {
            label: 'A share link does not open',
            text: 'The link was revoked, expired, or is incorrect. A tree administrator can create a new link.'
          },
          {
            label: 'Restore reports too large or a missing feature',
            text: 'The file exceeds 25 MB (or about 4.5 MB on the Vercel demo). Append mode needs an upgraded database; ask your technical administrator.'
          },
          {
            label: 'Contact details are missing from a profile',
            text: 'Phone number, occupation, and residence are visible to administrators only. This is intentional security, not a bug.'
          }
        ]
      }
    ]
  }
]

export const guideContent: Record<Locale, GuideSection[]> = { vi, en }
