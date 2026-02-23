export default function Modal({ isOpen, onClose, title, children, large }) {
    if (!isOpen) return null

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className={`modal ${large ? 'modal-lg' : ''}`} onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{title}</h2>
                    <button className="btn-icon" onClick={onClose}>✕</button>
                </div>
                {children}
            </div>
        </div>
    )
}
