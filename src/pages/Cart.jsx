import React, { useState, useEffect } from "react";
import {
  doc,
  onSnapshot,
  updateDoc,
  FieldValue,
  deleteField,
} from "firebase/firestore";
import { db } from "../firebase/config";
import { products } from "../data/products";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import SeedDataButton from "../components/SeedDataButton";
import Popup from "../components/Popup";
import { deleteCartItem } from "../firebase/cartData";
import "../styles/CartButton.css";

const Cart = () => {
  const [snackItems, setSnackItems] = useState([]);
  const [vegetableItems, setVegetableItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalPrice, setTotalPrice] = useState(0);
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const cartId = localStorage.getItem("cartId");
  const [showPopup, setShowPopup] = useState(false);
  const [popupMessage, setPopupMessage] = useState({ title: "", message: "" });
  const [confirmDelete, setConfirmDelete] = useState({
    open: false,
    type: null,
    name: null,
    weight: null,
  });

  useEffect(() => {
    if (!currentUser || !cartId) {
      navigate("/");
      return;
    }

    const cartRef = doc(db, "carts", cartId);
    const unsubscribe = onSnapshot(cartRef, (docSnap) => {
      setLoading(false);
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.userId === currentUser.uid && data.isConnected === true) {
          if (data.error) {
            setPopupMessage({
              title: "인식 오류",
              message: "다시 인식해주세요.",
            });
            setShowPopup(true);
          }
          processCartItems(data.items || []);
        } else {
          // 카트가 다른 사용자에게 연결되어 있거나 연결이 끊어진 경우
          setSnackItems([]);
          setVegetableItems([]);
          setTotalPrice(0);
          alert("이 카트는 현재 사용할 수 없습니다.");
          navigate("/");
        }
      } else {
        setSnackItems([]);
        setVegetableItems([]);
        setTotalPrice(0);
        alert("카트를 찾을 수 없습니다.");
        navigate("/");
      }
    });

    return () => unsubscribe();
  }, [currentUser, cartId, navigate]);

  const findProduct = (name) => {
    for (const category in products) {
      for (const productId in products[category]) {
        if (
          products[category][productId].name.toLowerCase() ===
          name.toLowerCase()
        ) {
          return products[category][productId];
        }
      }
    }
    return null;
  };

  const processCartItems = (items) => {
    const snackMap = {};
    const vegetables = [];
    let total = 0;
    items.forEach((item) => {
      const product = findProduct(item.objectName);
      if (!product) return;
      if (product.type === "snack") {
        if (!snackMap[item.objectName.toLowerCase()]) {
          snackMap[item.objectName.toLowerCase()] = { ...product, count: 1 };
        } else {
          snackMap[item.objectName.toLowerCase()].count += 1;
        }
      } else if (product.type === "vegetable") {
        vegetables.push({
          ...product,
          weight: item.weight,
          real_weight: item.real_weight,
        });
      }
    });
    const snackArr = Object.values(snackMap).map((snack) => {
      total += snack.price * snack.count;
      return snack;
    });
    vegetables.forEach((veg) => {
      const weight = veg.weight || 0;
      total += veg.price * weight;
    });
    setSnackItems(snackArr);
    setVegetableItems(vegetables);
    setTotalPrice(total);
  };

  const handleCheckout = () => {
    if (snackItems.length === 0 && vegetableItems.length === 0) {
      setPopupMessage({
        title: "장바구니 비어있음",
        message: "장바구니가 비어있습니다. 상품을 추가해주세요.",
      });
      setShowPopup(true);
      return;
    }
    navigate("/checkout", {
      state: { snackItems, vegetableItems, totalPrice },
    });
  };

  //
  //
  // 여기>>>
  // 스낵 삭제
  const handleDeleteSnack = async (name) => {
    if (!currentUser || !cartId) return;
    await deleteCartItem(cartId, currentUser.uid, name, null);
  };
  // 채소 삭제
  const handleDeleteVegetable = async (name, weight) => {
    if (!currentUser || !cartId) return;
    await deleteCartItem(cartId, currentUser.uid, name, weight);
  };

  //여기 <<<
  //
  //
  //

  // 삭제 버튼 클릭 시 팝업
  const onDeleteClick = (type, name, weight = null) => {
    setConfirmDelete({ open: true, type, name, weight });
  };
  // 삭제 팝업 확인
  const onConfirmDelete = async () => {
    if (confirmDelete.type === "snack") {
      await handleDeleteSnack(confirmDelete.name);
    } else if (confirmDelete.type === "vegetable") {
      await handleDeleteVegetable(confirmDelete.name, confirmDelete.weight);
    }
    setConfirmDelete({ open: false, type: null, name: null, weight: null });
  };
  // 삭제 팝업 취소
  const onCancelDelete = () => {
    setConfirmDelete({ open: false, type: null, name: null, weight: null });
  };

  // 팝업 닫기 함수 수정
  const handleClosePopup = async () => {
    setShowPopup(false);
    if (cartId) {
      const cartRef = doc(db, "carts", cartId);
      await updateDoc(cartRef, {
        error: deleteField(),
        errorTimestamp: deleteField(),
      });
    }
  };

  if (loading) {
    return (
      <div className="loading-overlay">
        <p>로딩 중...</p>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="header">
        <h2>장바구니</h2>
        <p>현재 담긴 상품 목록입니다.</p>
      </div>
      <div className="grid-container">
        {snackItems.length === 0 && vegetableItems.length === 0 ? (
          <p>장바구니가 비어있습니다.</p>
        ) : (
          <>
            <div className="grid-layout">
              {vegetableItems.map((item, i) => (
                <div
                  key={`veg-${item.name}-${item.weight}-${i}`}
                  className="card"
                >
                  <img
                    src={`/${item.image}`}
                    alt={item.name}
                    style={{
                      width: "100px",
                      height: "100px",
                      objectFit: "cover",
                    }}
                  />
                  <h3>{item.name}</h3>
                  <p>가격: {item.price}원/g</p>
                  <p>무게: {item.weight ? `${Number(item.weight)}g` : "-"}</p>
                  {/* <p>
                    실제 무게:{" "}
                    {item.real_weight ? `${Number(item.real_weight)}g` : "-"}
                  </p> */}
                  <p>
                    총 가격:{" "}
                    {item.weight ? item.price * Number(item.weight) : 0}원
                  </p>
                  <button
                    style={{ marginTop: "10px" }}
                    className="cart-btn delete-btn"
                    onClick={() =>
                      onDeleteClick("vegetable", item.name, item.weight)
                    }
                  >
                    삭제
                  </button>
                </div>
              ))}
              {snackItems.map((item) => (
                <div key={`snack-${item.name}`} className="card">
                  <img
                    src={`/${item.image}`}
                    alt={item.name}
                    style={{
                      width: "100px",
                      height: "100px",
                      objectFit: "cover",
                    }}
                  />
                  <h3>{item.name}</h3>
                  <p>가격: {item.price}원</p>
                  <p>수량: {item.count}개</p>
                  <p>총 가격: {item.price * item.count}원</p>
                  <button
                    style={{ marginTop: "10px" }}
                    className="cart-btn delete-btn"
                    onClick={() => onDeleteClick("snack", item.name)}
                  >
                    삭제
                  </button>
                </div>
              ))}
            </div>
            <div className="cart-summary">
              <h3>총 결제 금액: {totalPrice}원</h3>
              <button
                onClick={handleCheckout}
                className="cart-btn checkout-btn"
                style={{
                  padding: "10px 20px",
                  marginTop: "20px",
                }}
              >
                결제하기
              </button>
            </div>
          </>
        )}
      </div>
      {/* <SeedDataButton /> */}
      <Popup
        isOpen={showPopup}
        onClose={handleClosePopup}
        title={popupMessage.title}
        message={popupMessage.message}
      />
      {/* 삭제 확인 팝업 */}
      <Popup
        isOpen={confirmDelete.open}
        onClose={onCancelDelete}
        title="삭제 확인"
        message={"정말 삭제하시겠습니까?"}
        onConfirm={onConfirmDelete}
        showConfirmButtons={true}
      />
    </div>
  );
};

export default Cart;
