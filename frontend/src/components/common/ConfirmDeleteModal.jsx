import { AlertTriangle } from 'lucide-react';
import Modal from './Modal';
import Button from './Button';

const ConfirmDeleteModal = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Delete',
  itemName = 'this item',
  description = 'This action cannot be undone and will permanently remove the record and linked movement history from MongoDB Atlas.',
  deleting = false,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={deleting}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm} disabled={deleting}>
            {deleting ? 'Deleting...' : 'Delete Permanently'}
          </Button>
        </>
      }
    >
      <div className="confirm-delete-body">
        <div className="confirm-delete-icon" aria-hidden="true">
          <AlertTriangle size={20} />
        </div>
        <div>
          <p>
            Are you sure you want to delete <strong>{itemName}</strong>?
          </p>
          <small>{description}</small>
        </div>
      </div>
    </Modal>
  );
};

export default ConfirmDeleteModal;

