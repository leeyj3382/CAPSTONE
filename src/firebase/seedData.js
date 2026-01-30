import { doc, setDoc, getDoc } from "firebase/firestore";
import { db } from "./config";

const seedCartData = async (cartId, userId) => {
  const cartItems = [
    {
      objectName: "귤",
      weight: 0.5,
      timestamp: new Date().toISOString(),
    },
    {
      objectName: "사과",
      weight: 0.7,
      timestamp: new Date().toISOString(),
    },

    {
      objectName: "오레오",
      weight: 0.5,
      timestamp: new Date().toISOString(),
    },
  ];

  try {
    const cartRef = doc(db, "carts", cartId);
    const cartDoc = await getDoc(cartRef);

    if (!cartDoc.exists()) {
      // 카트가 없으면 새로 생성
      await setDoc(cartRef, {
        userId,
        items: cartItems,
        isConnected: true,
        connectedAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
      });
    } else {
      // 기존 카트가 있으면 기존 items에 새 더미데이터를 추가
      const cartData = cartDoc.data();
      if (cartData.userId !== userId) {
        throw new Error("This cart is not connected to the current user");
      }
      const newItems = [...(cartData.items || []), ...cartItems];
      await setDoc(
        cartRef,
        {
          ...cartData,
          items: newItems,
          lastUpdated: new Date().toISOString(),
        },
        { merge: true }
      );
    }

    console.log("더미 데이터가 성공적으로 추가되었습니다.");
    return true;
  } catch (error) {
    console.error("더미 데이터 추가 중 오류 발생:", error);
    return false;
  }
};

export default seedCartData;
