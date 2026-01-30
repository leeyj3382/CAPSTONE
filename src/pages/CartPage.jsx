import React, { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { db } from "../firebase/config";
import { doc, onSnapshot } from "firebase/firestore";

const CartPage = () => {
  const { currentUser } = useAuth();
  const [cartData, setCartData] = useState(null);
  const [loading, setLoading] = useState(true);
  const cartId = localStorage.getItem("cartId");

  useEffect(() => {
    if (!currentUser || !cartId) return;

    const cartRef = doc(db, "carts", cartId);
    const unsubscribe = onSnapshot(cartRef, (docSnap) => {
      setLoading(false);
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.userId === currentUser.uid && data.isConnected === true) {
          setCartData(data);
        } else {
          setCartData(null);
        }
      } else {
        setCartData(null);
      }
    });

    return () => unsubscribe();
  }, [currentUser, cartId]);

  if (loading) return <div>로딩 중...</div>;
  if (!cartData) return <div>장바구니가 비어있거나 권한이 없습니다.</div>;

  return (
    <div className="cart-container">
      <h2>장바구니</h2>
      {cartData.items && cartData.items.length > 0 ? (
        cartData.items.map((item, idx) => (
          <div key={idx} className="item-card">
            <img
              src={`/images/${item.objectName}.jpg`}
              alt={item.objectName}
              className="item-image"
            />
            <div className="item-details">
              <h4>{item.objectName}</h4>
              {item.weight && <p>무게: {item.weight}kg</p>}
              <p>추가시각: {item.timestamp}</p>
            </div>
          </div>
        ))
      ) : (
        <div>장바구니가 비어있습니다.</div>
      )}
    </div>
  );
};

export default CartPage;
