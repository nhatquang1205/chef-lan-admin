import { ApiError } from './client'

const MESSAGES: Record<string, string> = {
  'identity.invalid_credentials': 'Email hoặc mật khẩu không đúng.',
  'identity.account_locked': 'Tài khoản đang bị khóa tạm thời do nhập sai nhiều lần. Vui lòng thử lại sau.',
  'identity.account_inactive': 'Tài khoản đã bị vô hiệu hóa.',
  'bff.not_signed_in': 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  'bff.session_expired': 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  'bff.upstream_unavailable': 'Máy chủ đang tạm thời không phản hồi. Vui lòng thử lại.',
  'identity.current_password_incorrect': 'Mật khẩu hiện tại không đúng.',
  'identity.email_taken': 'Email này đã có tài khoản nhân viên.',
  'identity.group_name_taken': 'Đã có nhóm quyền tên này.',
  'identity.unknown_group': 'Nhóm quyền không tồn tại (có thể vừa bị xoá). Tải lại trang.',
  'identity.unknown_permission': 'Quyền không hợp lệ. Tải lại trang.',
  'identity.admin_only': 'Chỉ Admin mới thao tác được với tài khoản Admin.',
  'identity.cannot_change_self': 'Bạn không thể tự khoá tài khoản hoặc đổi vai trò của chính mình.',
  'identity.default_password_not_set': 'Máy chủ chưa cấu hình mật khẩu tạm mặc định. Liên hệ quản trị hệ thống.',
  'identity.user_not_found': 'Không tìm thấy tài khoản nhân viên. Tải lại trang.',
  'identity.group_not_found': 'Không tìm thấy nhóm quyền (có thể vừa bị xoá). Tải lại trang.',
  'category.not_found': 'Không tìm thấy danh mục.',
  'category.in_use': 'Danh mục đang được dùng bởi khóa học. Hãy ẩn danh mục thay vì xóa.',
  'customer.not_found': 'Không tìm thấy khách hàng.',
  'customer.email_already_used': 'Email này đã được dùng cho khách hàng khác.',
  'customer.no_email': 'Khách hàng chưa có email để gửi lời mời.',
  'customer.already_active': 'Khách đã kích hoạt tài khoản.',
  'customer.account_inactive': 'Tài khoản đang bị khóa. Hãy mở khóa trước khi gửi lời mời.',
  'enrollment.already_active': 'Khách đã có quyền này rồi.',
  'enrollment.customer_inactive': 'Tài khoản khách đang bị khóa. Hãy mở khóa trước khi cấp quyền.',
  'enrollment.customer_not_found': 'Không tìm thấy khách hàng.',
  'enrollment.not_found': 'Không tìm thấy quyền học này.',
  'email.send_failed': 'Không gửi được email. Kiểm tra cấu hình email của máy chủ rồi thử lại.',
  'course.not_found': 'Không tìm thấy khóa học.',
  'course.no_published_lesson': 'Khóa học cần ít nhất một bài học (nằm trong khóa học) đã xuất bản.',
  'course.no_playable_video': 'Khóa học cần ít nhất một video có thể phát.',
  'course.thumbnail_conflict': 'Chỉ chọn một trong hai: tải ảnh lên hoặc nhập đường dẫn ảnh.',
  'course.too_many_images': 'Mỗi khóa học chỉ có tối đa 20 ảnh.',
  'course.image_not_found': 'Không tìm thấy ảnh này.',
  'course.unknown_categories': 'Có danh mục không tồn tại.',
  'course.include_self': 'Không thể thêm chính khóa học này làm học phần.',
  'course.include_nested': 'Chỉ hỗ trợ một cấp: khóa đã là học phần của khóa khác không thể chứa học phần, và khóa đang chứa học phần không thể được thêm làm học phần.',
  'course.include_discount_too_high': 'Số tiền giảm không được lớn hơn giá của khóa học này.',
  'course.include_not_found': 'Học phần này không còn trong khóa học.',
  'course.shared_in_use': 'Khóa này đang là học phần của khóa khác. Hãy gỡ khỏi các khóa đó trước khi bỏ đánh dấu học phần chung.',
  'course.shared_cannot_include': 'Khóa đang chứa học phần không thể là học phần chung. Hãy gỡ các học phần của khóa này trước.',
  'course.include_not_shared': 'Chỉ khóa được đánh dấu là học phần chung mới thêm được làm học phần.',
  'course.has_includes': 'Khóa học đang chứa học phần hoặc là học phần của khóa khác. Hãy gỡ liên kết trước khi xóa.',
  'lesson.not_found': 'Không tìm thấy bài học.',
  'lesson_video.not_found': 'Không tìm thấy video.',
  'order.already_paid': 'Đơn hàng này đã được thanh toán.',
  'order.not_pending': 'Chỉ hủy được đơn đang chờ thanh toán.',
  'order.not_found': 'Không tìm thấy đơn hàng.',
  'order.mismatch': 'Danh sách sắp xếp không khớp với dữ liệu hiện tại. Vui lòng tải lại trang.',
  'order.already_owned': 'Khách đã có quyền học một khóa trong đơn. Bảng giá đã được tính lại, hãy bỏ khóa đó khỏi đơn.',
  'order.total_not_positive': 'Thành tiền phải lớn hơn 0. Muốn tặng khóa học, hãy cấp quyền thủ công ở trang khách hàng.',
  'order.discount_too_large': 'Giảm thêm cho cả đơn không được lớn hơn tạm tính.',
  'order.price_out_of_range': 'Giá một khóa phải là số tiền nguyên từ 0 đến giá gốc của khóa đó.',
  'upload.no_file': 'Chưa chọn tệp.',
  'upload.empty_file': 'Tệp rỗng.',
  'upload.not_multipart': 'Yêu cầu tải lên không hợp lệ.',
  'upload.unsupported_image': 'Chỉ hỗ trợ ảnh JPEG, PNG hoặc WebP.',
  'upload.image_too_large': 'Ảnh quá lớn (tối đa 15 MB).',
  'upload.image_storage_not_configured': 'Máy chủ chưa cấu hình nơi lưu ảnh.',
  'upload.storage_failed': 'Không lưu được ảnh. Vui lòng thử lại.',
  'upload.video_host_not_configured': 'Máy chủ chưa cấu hình Bunny.',
  'upload.video_host_failed': 'Tải video lên thất bại. Vui lòng thử lại.',
  'stock.import_no_file': 'Chưa chọn file.',
  'stock.import_too_large': 'File quá lớn (tối đa 5 MB và 5000 dòng).',
  'stock.import_invalid_file': 'Không đọc được file. Hãy chọn file Excel (.xlsx) xuất từ KiotViet.',
  'stock.import_missing_columns':
    'File thiếu cột bắt buộc. Cần có các cột: Item code, Dish name, Dish Group (3 Levels), Selling price (file xuất từ KiotViet bằng tiếng Anh).',
  'stock.product_code_taken': 'Mã sản phẩm đã được dùng.',
  'stock.category_name_taken': 'Đã có danh mục tên này.',
  'stock.category_in_use': 'Danh mục còn sản phẩm. Hãy chuyển sản phẩm sang danh mục khác trước.',
  'stock.unknown_category': 'Danh mục không tồn tại (có thể vừa bị xoá).',
  'stock.shift_name_taken': 'Đã có ca tên này.',
  'stock.shift_overlap': 'Giờ của ca này trùng với một ca khác.',
  'stock.unknown_product': 'Sản phẩm không tồn tại (có thể vừa bị xoá). Tải lại trang.',
  'stock.product_not_tracked': 'Sản phẩm này không quản lý số lượng tồn.',
  'stock.unknown_shift': 'Ca không tồn tại (có thể vừa bị xoá).',
  'stock.batch_not_pending': 'Mẻ này đã được duyệt, không sửa được nữa.',
  'stock.batch_not_yours': 'Bạn chỉ sửa được mẻ do mình nhập.',
  'stock.no_open_session': 'Chưa có ca nào đang mở. Người bán cần nhận ca trước khi duyệt.',
  'stock.batches_pending': 'Còn mẻ bánh chờ duyệt. Duyệt hết trước khi kết ca.',
  'stock.count_missing': 'Còn sản phẩm chưa đếm.',
  'stock.session_locked': 'Ca này đã được nhận bàn giao, không sửa được nữa.',
  'stock.session_still_open': 'Ca trước chưa kết ca.',
  'stock.shift_order': 'Ca này không thể mở: phải sau ca gần nhất (cùng ngày, giờ bắt đầu muộn hơn) và chưa mở trong hôm nay.',
  'stock.batch_not_found': 'Không tìm thấy dữ liệu. Tải lại trang.',
  'stock.session_not_found': 'Không tìm thấy dữ liệu. Tải lại trang.',
  'stock.product_not_found': 'Không tìm thấy dữ liệu. Tải lại trang.',
  'stock.category_not_found': 'Không tìm thấy dữ liệu. Tải lại trang.',
  'stock.shift_not_found': 'Không tìm thấy dữ liệu. Tải lại trang.',
}

const IMPORT_ROW_MESSAGES: Record<string, string> = {
  missing_code: 'Thiếu mã hàng.',
  invalid_code: 'Mã hàng không hợp lệ (1-40 ký tự: chữ không dấu, số, dấu . _ -).',
  duplicate_code: 'Mã hàng bị trùng trong file.',
  missing_name: 'Thiếu tên.',
  name_too_long: 'Tên quá dài (tối đa 200 ký tự).',
  group_too_long: 'Tên nhóm hàng quá dài (tối đa 200 ký tự).',
  invalid_price: 'Giá bán không hợp lệ (phải là số nguyên không âm).',
}

export const importRowMessage = (code: string) => IMPORT_ROW_MESSAGES[code] ?? 'Dòng không hợp lệ.'

const FALLBACK = 'Đã có lỗi xảy ra. Vui lòng thử lại.'

// The only place the product codes are: "Count these products: A, B."
export function missingCountCodes(error: unknown): string[] {
  if (!(error instanceof ApiError) || error.code !== 'stock.count_missing') return []
  const list = /:\s*(.+?)\.?$/.exec(error.problem.detail ?? '')?.[1]
  return list ? list.split(', ') : []
}

export function messageFor(error: unknown): string {
  if (!(error instanceof ApiError)) return FALLBACK
  if (error.status === 0) return 'Không kết nối được máy chủ.'
  if (error.status === 429) return 'Thử quá nhiều lần, vui lòng đợi một phút.'
  const missing = missingCountCodes(error)
  if (missing.length > 0) return `Còn sản phẩm chưa đếm: ${missing.join(', ')}.`
  if (error.code && MESSAGES[error.code]) return MESSAGES[error.code]
  if (error.status === 403) return 'Bạn không có quyền thực hiện thao tác này.'
  if (error.status === 409) return 'Dữ liệu vừa được người khác thay đổi. Vui lòng tải lại trang.'
  return error.problem.detail ?? error.problem.title ?? FALLBACK
}

const camelCase = (key: string) => key.charAt(0).toLowerCase() + key.slice(1)

export function fieldErrors(error: unknown): Record<string, string> {
  const result: Record<string, string> = {}
  if (!(error instanceof ApiError) || !error.problem.errors) return result
  for (const [key, messages] of Object.entries(error.problem.errors)) {
    if (messages.length > 0) result[camelCase(key)] = messages[0]
  }
  return result
}
