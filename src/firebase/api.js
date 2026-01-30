import { db } from "./config";
import { doc, setDoc, getDoc } from "firebase/firestore";

// 라즈베리파이로부터 데이터를 수신하는 함수
export const receiveCartData = async (cartId, data) => {
  try {
    const cartRef = doc(db, "carts", cartId);
    const cartDoc = await getDoc(cartRef);

    if (!cartDoc.exists()) {
      throw new Error("Cart not found");
    }

    const cartData = cartDoc.data();

    if (!cartData.isConnected) {
      // 연결되지 않은 카트에는 데이터 저장 금지
      throw new Error("Cart is not connected");
    }

    // 이전 무게값 찾기
    const previousItems = cartData.items || [];
    const previousItem = previousItems
      .filter((item) => item.objectName === data.objectName)
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))[0];

    // 변화량 계산
    const previousWeight = previousItem ? previousItem.real_weight || 0 : 0;
    const weightChange = data.weight - previousWeight;

    const newItem = {
      objectName: data.objectName,
      weight: weightChange, // 변화량 저장
      real_weight: data.weight, // 실제 무게값 저장
      timestamp: new Date().toISOString(),
    };

    // 음수 변화량인 경우 처리
    if (weightChange < 0) {
      // 가장 유사한 무게의 항목 찾기
      const similarItems = previousItems
        .filter(
          (item) =>
            item.objectName === data.objectName &&
            item.real_weight &&
            Math.abs(item.real_weight - previousWeight) < 10 // 10g 이내의 차이
        )
        .sort(
          (a, b) =>
            Math.abs(a.real_weight - previousWeight) -
            Math.abs(b.real_weight - previousWeight)
        );

      if (similarItems.length > 0) {
        // 가장 유사한 항목 제거
        const updatedItems = previousItems.filter(
          (item) =>
            !(
              item.objectName === similarItems[0].objectName &&
              item.real_weight === similarItems[0].real_weight &&
              item.timestamp === similarItems[0].timestamp
            )
        );
        await setDoc(
          cartRef,
          {
            ...cartData,
            items: updatedItems,
            lastUpdated: new Date().toISOString(),
          },
          { merge: true }
        );
        return true;
      }
    }

    // 기존 아이템 배열에 새 아이템 추가
    const updatedItems = [...previousItems, newItem];

    await setDoc(
      cartRef,
      {
        ...cartData,
        items: updatedItems,
        lastUpdated: new Date().toISOString(),
      },
      { merge: true }
    );

    return true;
  } catch (error) {
    console.error("Error receiving cart data:", error);
    return false;
  }
};

// 카트 ID로 카트 정보를 조회하는 함수
export const getCartById = async (cartId) => {
  try {
    const cartRef = doc(db, "carts", cartId);
    const cartDoc = await getDoc(cartRef);

    if (!cartDoc.exists()) {
      return null;
    }

    return {
      id: cartDoc.id,
      ...cartDoc.data(),
    };
  } catch (error) {
    console.error("Error getting cart:", error);
    return null;
  }
};
