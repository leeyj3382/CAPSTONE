import React from "react";
import "../styles/Popup.css";

const Popup = ({
  isOpen,
  onClose,
  title,
  message,
  onConfirm,
  showConfirmButtons,
}) => {
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <h3 className="modal-title">{title}</h3>
        <div className="modal-content">
          <p>{message}</p>
        </div>
        {showConfirmButtons ? (
          <div
            style={{ display: "flex", gap: "1rem", justifyContent: "center" }}
          >
            <button className="modal-button" onClick={onConfirm}>
              확인
            </button>
            <button className="modal-button" onClick={onClose}>
              취소
            </button>
          </div>
        ) : (
          <button className="modal-button" onClick={onClose}>
            확인
          </button>
        )}
      </div>
    </div>
  );
};

export default Popup;
