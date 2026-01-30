import React from "react";
import { useAuth } from "../contexts/AuthContext";
import seedCartData from "../firebase/seedData";
import { connectCartToUser } from "../firebase/cartData";

const SeedDataButton = () => {
  const { currentUser } = useAuth();
  const cartId = localStorage.getItem("cartId");

  const handleSeedData = async () => {
    if (!currentUser || !cartId) {
      alert("로그인하고 카트 ID를 입력해주세요.");
      return;
    }

    // 카트 연결 시도
    const connectResult = await connectCartToUser(cartId, currentUser.uid);
    if (!connectResult) {
      alert(
        "카트 연결에 실패했습니다. 이미 다른 사용자가 사용 중일 수 있습니다."
      );
      return;
    }

    // 연결 성공 시 더미데이터 추가
    const success = await seedCartData(cartId, currentUser.uid);
    if (success) {
      alert("더미 데이터가 추가되었습니다.");
    } else {
      alert("더미 데이터 추가에 실패했습니다.");
    }
  };

  return <button onClick={handleSeedData}>더미 데이터 추가하기</button>;
};

export default SeedDataButton;
