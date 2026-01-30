import { db } from "./config";
import {
  collection,
  doc,
  setDoc,
  updateDoc,
  onSnapshot,
  query,
  where,
  getDoc,
} from "firebase/firestore";

// 카트와 사용자를 연결하는 함수
export const connectCartToUser = async (cartId, userId) => {
  try {
    const cartRef = doc(db, "carts", cartId);
    const cartDoc = await getDoc(cartRef);

    if (cartDoc.exists()) {
      const cartData = cartDoc.data();
      if (cartData.isConnected && cartData.userId !== userId) {
        throw new Error("이미 다른 사용자가 사용 중인 카트입니다.");
      }
    }

    await setDoc(
      cartRef,
      {
        userId,
        isConnected: true,
        connectedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    return true;
  } catch (error) {
    console.error("Error connecting cart to user:", error);
    throw error;
  }
};

// 카트 연결 해제 함수
export const disconnectCartFromUser = async (cartId) => {
  try {
    const cartRef = doc(db, "carts", cartId);
    await updateDoc(cartRef, {
      userId: null,
      isConnected: false,
      connectedAt: null,
    });
    return true;
  } catch (error) {
    console.error("Error disconnecting cart from user:", error);
    return false;
  }
};

// 카트 데이터를 저장하는 함수
export const saveCartData = async (cartId, userId, itemData) => {
  try {
    const cartRef = doc(db, "carts", cartId);
    const cartDoc = await getDoc(cartRef);

    if (!cartDoc.exists()) {
      throw new Error("Cart not found");
    }

    const cartData = cartDoc.data();
    if (cartData.userId !== userId) {
      throw new Error("This cart is not connected to the current user");
    }

    await setDoc(
      cartRef,
      {
        userId,
        items: [itemData],
        lastUpdated: new Date().toISOString(),
      },
      { merge: true }
    );
    return true;
  } catch (error) {
    console.error("Error saving cart data:", error);
    return false;
  }
};

// 카트 데이터를 업데이트하는 함수
export const updateCartData = async (cartId, userId, itemData) => {
  try {
    const cartRef = doc(db, "carts", cartId);
    const cartDoc = await getDoc(cartRef);

    if (!cartDoc.exists()) {
      throw new Error("Cart not found");
    }

    const cartData = cartDoc.data();
    if (cartData.userId !== userId) {
      throw new Error("This cart is not connected to the current user");
    }

    await updateDoc(cartRef, {
      items: itemData,
      lastUpdated: new Date().toISOString(),
    });
    return true;
  } catch (error) {
    console.error("Error updating cart data:", error);
    return false;
  }
};

// 특정 사용자의 카트 데이터를 실시간으로 구독하는 함수
export const subscribeToCartData = (userId, callback) => {
  const cartsRef = collection(db, "carts");
  const q = query(
    cartsRef,
    where("userId", "==", userId),
    where("isConnected", "==", true)
  );

  return onSnapshot(q, (snapshot) => {
    const cartData = [];
    snapshot.forEach((doc) => {
      cartData.push({ id: doc.id, ...doc.data() });
    });
    callback(cartData);
  });
};

// 카트에서 특정 아이템(과자/채소) 삭제
export const deleteCartItem = async (
  cartId,
  userId,
  objectName,
  weight = null
) => {
  try {
    const cartRef = doc(db, "carts", cartId);
    const cartDoc = await getDoc(cartRef);
    if (!cartDoc.exists()) throw new Error("Cart not found");
    const cartData = cartDoc.data();
    if (cartData.userId !== userId)
      throw new Error("This cart is not connected to the current user");
    let newItems;
    if (weight === null) {
      // snacks: objectName만 일치하는 모든 항목 삭제
      newItems = (cartData.items || []).filter(
        (item) => item.objectName !== objectName
      );
    } else {
      // vegetables: objectName+weight 모두 일치하는 항목만 삭제
      newItems = (cartData.items || []).filter(
        (item) =>
          !(
            item.objectName === objectName &&
            Number(item.weight) === Number(weight)
          )
      );
    }
    await updateDoc(cartRef, {
      items: newItems,
      lastUpdated: new Date().toISOString(),
    });
    return true;
  } catch (error) {
    console.error("Error deleting cart item:", error);
    return false;
  }
};

// 카트에서 과자 1개 추가
export const addSnackItem = async (cartId, userId, objectName) => {
  try {
    const cartRef = doc(db, "carts", cartId);
    const cartDoc = await getDoc(cartRef);
    if (!cartDoc.exists()) throw new Error("Cart not found");
    const cartData = cartDoc.data();
    if (cartData.userId !== userId)
      throw new Error("This cart is not connected to the current user");
    const newItem = { objectName, timestamp: new Date().toISOString() };
    const newItems = [...(cartData.items || []), newItem];
    await updateDoc(cartRef, {
      items: newItems,
      lastUpdated: new Date().toISOString(),
    });
    return true;
  } catch (error) {
    console.error("Error adding snack item:", error);
    return false;
  }
};

// 카트에서 과자 1개 제거
export const removeOneSnackItem = async (cartId, userId, objectName) => {
  try {
    const cartRef = doc(db, "carts", cartId);
    const cartDoc = await getDoc(cartRef);
    if (!cartDoc.exists()) throw new Error("Cart not found");
    const cartData = cartDoc.data();
    if (cartData.userId !== userId)
      throw new Error("This cart is not connected to the current user");
    let removed = false;
    const newItems = (cartData.items || []).filter((item) => {
      if (!removed && item.objectName === objectName) {
        removed = true;
        return false;
      }
      return true;
    });
    await updateDoc(cartRef, {
      items: newItems,
      lastUpdated: new Date().toISOString(),
    });
    return true;
  } catch (error) {
    console.error("Error removing one snack item:", error);
    return false;
  }
};
