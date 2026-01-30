// Checkout.jsx
import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { doc, updateDoc, deleteField } from "firebase/firestore";
import { db } from "../firebase/config";
import "../styles/Checkout.css";
import Popup from "./Popup";

const Checkout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    snackItems = [],
    vegetableItems = [],
    totalPrice = 0,
  } = location.state || {};
  const [loading, setLoading] = useState(false);
  const [showPopup, setShowPopup] = useState(false);
  const [popupMessage, setPopupMessage] = useState({ title: "", message: "" });

  // 채소 아이템 무게 합치기
  const combinedVegetableItems = vegetableItems.reduce((acc, item) => {
    const existingItem = acc.find((i) => i.name === item.name);
    if (existingItem) {
      existingItem.totalWeight += Number(item.weight) || 0;
    } else {
      acc.push({
        ...item,
        totalWeight: Number(item.weight) || 0,
      });
    }
    return acc;
  }, []);

  const handlePayment = async () => {
    setLoading(true);
    try {
      const cartId = localStorage.getItem("cartId");
      if (!cartId) throw new Error("카트 ID가 없습니다.");

      // 결제 처리 로직
      await new Promise((resolve) => setTimeout(resolve, 2000)); // 임시 지연

      // Firebase DB 업데이트
      const cartRef = doc(db, "carts", cartId);
      await updateDoc(cartRef, {
        items: [],
        userId: null,
        isConnected: false,
        connectedAt: null,
        lastUpdated: new Date().toISOString(),
        last_total_weight: deleteField(),
      });

      // 로컬 스토리지에서 cartId 제거
      localStorage.removeItem("cartId");

      setPopupMessage({
        title: "결제 완료",
        message: "결제가 성공적으로 완료되었습니다.",
      });
      setShowPopup(true);

      // 2초 후 로그인 페이지로 이동
      setTimeout(() => {
        navigate("/");
      }, 2000);
    } catch (error) {
      console.error("결제 처리 중 오류:", error);
      setPopupMessage({
        title: "결제 실패",
        message: error.message || "결제 처리 중 오류가 발생했습니다.",
      });
      setShowPopup(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="checkout-container">
      <h2>Thank you</h2>
      <div className="receipt">
        <div className="receipt-header">
          <h3>영수증</h3>
          <p>날짜: {new Date().toLocaleDateString()}</p>
          <p>시간: {new Date().toLocaleTimeString()}</p>
        </div>
        <div className="receipt-items">
          {/* {combinedVegetableItems.map((item) => (
            <div key={`veg-${item.name}`} className="receipt-item">
              <span className="item-name">{item.name}</span>
              <span className="item-details">
                {item.totalWeight}g x {item.price}원/g ={" "}
                {item.price * item.totalWeight}원
              </span>
            </div>
          ))} */}
          {combinedVegetableItems.map((item) => {
            const weightInG = Math.round(item.totalWeight);
            return (
              <div key={`veg-${item.name}`} className="receipt-item">
                <span className="item-name">{item.name}</span>
                <span className="item-details">
                  {weightInG}g x {item.price}원/g = {item.price * weightInG}원
                </span>
              </div>
            );
          })}
          {snackItems.map((item) => (
            <div key={`snack-${item.name}`} className="receipt-item">
              <span className="item-name">{item.name}</span>
              <span className="item-details">
                {item.count}개 x {item.price}원 = {item.price * item.count}원
              </span>
            </div>
          ))}
        </div>
        <div className="receipt-total">
          <h3>총 금액: {totalPrice}원</h3>
        </div>
        <button
          className="payment-button"
          onClick={handlePayment}
          disabled={loading}
        >
          {loading ? "결제 중..." : "결제하기"}
        </button>
      </div>
      <Popup
        isOpen={showPopup}
        onClose={() => setShowPopup(false)}
        title={popupMessage.title}
        message={popupMessage.message}
      />
    </div>
  );
};

export default Checkout;
