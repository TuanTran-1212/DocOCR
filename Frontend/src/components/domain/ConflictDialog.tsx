import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'

interface ConflictDialogProps {
  open: boolean
  onStay: () => void
  onReload: () => void
}

// hộp thoại khi API trả 409 (RowVersion lệch)
export function ConflictDialog({ open, onStay, onReload }: ConflictDialogProps) {
  return (
    <Modal
      open={open}
      title="Xung đột chỉnh sửa"
      onClose={onStay}
      footer={
        <>
          <Button variant="outline" onClick={onStay}>
            Ở lại, giữ nội dung
          </Button>
          <Button onClick={onReload}>Tải lại bản mới nhất</Button>
        </>
      }
    >
      <p className="m-0 leading-relaxed">
        Văn bản này vừa được người khác chỉnh sửa. “Ở lại” giữ nội dung bạn đang nhập (bạn có thể bấm lưu lại sau khi đối chiếu). “Tải lại” bỏ nội dung đang nhập và lấy
        bản mới nhất.
      </p>
    </Modal>
  )
}
