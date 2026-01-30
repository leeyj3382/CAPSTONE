const functions = require("firebase-functions");
const admin = require("firebase-admin");
admin.initializeApp();

exports.receiveCartData = functions.https.onRequest(async (req, res) => {
  // CORS 허용 (필요시)
  res.set("Access-Control-Allow-Origin", "*");
  res.set("Access-Control-Allow-Methods", "POST");
  res.set("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") {
    res.status(204).send("");
    return;
  }

  try {
    const { cartId, data } = req.body;
    if (!cartId || !data) {
      return res.status(400).send("Missing cartId or data");
    }

    const cartRef = admin.firestore().collection("carts").doc(cartId);
    const cartDoc = await cartRef.get();

    if (!cartDoc.exists) {
      // 카트가 없으면 userId 없이 생성 (추후 프론트에서 연결)
      await cartRef.set({
        userId: null,
        isConnected: false,
        connectedAt: null,
        items: [data],
        lastUpdated: new Date().toISOString(),
      });
    } else {
      // 기존 카트가 있으면 userId 등 기존 정보 유지
      const cartData = cartDoc.data();

      // error 메시지 처리
      if (data.error) {
        await cartRef.update({
          error: data.error,
          errorTimestamp: new Date().toISOString(),
          lastUpdated: new Date().toISOString(),
        });
        console.error("Error message received from device:", data.error);
        return res.status(200).send("Error message received");
      }

      if (!cartData.isConnected) {
        // 연결되지 않은 카트에는 데이터 저장 금지
        return res.status(403).send("Cart is not connected");
      }

      // 이전 카트 전체 무게값 가져오기 (없으면 로그인 직후이므로 0)
      const lastTotalWeight = cartData.last_total_weight || 0;
      const currentTotalWeight = data.weight; // 라즈베리파이가 보내준 현재 카트 전체 무게

      // 현재 받은 무게값 (전체 무게)과 이전 전체 무게값의 차이 계산 (변화량)
      const weightChange = currentTotalWeight - lastTotalWeight;

      const currentItems = cartData.items || [];
      let updatedItems = [...currentItems]; // 업데이트될 아이템 목록 복사
      let itemProcessed = false; // 객체 추가/제거 처리 여부 플래그

      // 음수 변화량인 경우 처리 (객체 제거)
      if (weightChange < 0) {
        const removedWeight = Math.abs(weightChange);
        console.log(
          `Weight decreased by ${removedWeight}g. Attempting to remove item.`
        );

        // 제거된 무게와 가장 유사한 실제 무게(real_weight)를 가진 항목 찾기
        // 동일한 이름의 여러 항목이 있을 수 있으므로, 가장 유사한 하나를 찾습니다.
        const itemsToPotentiallyRemove = currentItems
          .filter(
            (item) =>
              // data.objectName은 제거된 객체의 이름으로 가정
              item.objectName === data.objectName &&
              item.real_weight !== undefined &&
              item.real_weight > 0 // 실제 무게가 0보다 큰 항목만 고려
          )
          .sort(
            (a, b) =>
              Math.abs(a.real_weight - removedWeight) -
              Math.abs(b.real_weight - removedWeight)
          ); // 변화량과 실제 무게 차이가 가장 적은 순으로 정렬

        if (itemsToPotentiallyRemove.length > 0) {
          // 가장 유사한 항목 1개 제거
          const itemToRemove = itemsToPotentiallyRemove[0];
          updatedItems = currentItems.filter(
            (item) =>
              !(
                item.objectName === itemToRemove.objectName &&
                item.real_weight === itemToRemove.real_weight &&
                // 타임스탬프까지 일치해야 완전히 동일한 객체로 판단 (동일 무게/이름 여러 개일 경우)
                item.timestamp === itemToRemove.timestamp
              )
          );
          console.log("Removed item:", itemToRemove);
          itemProcessed = true;
        } else {
          // 유사한 항목을 찾지 못한 경우 (오류 상황)
          console.warn(
            "Removal failed: Could not find a similar item to remove for",
            data.objectName,
            "with weight change",
            weightChange,
            "in current items:",
            currentItems
          );
          // 에러 상태를 DB에 저장하여 프론트에서 사용자에게 알림
          await cartRef.update({
            error: `제거 실패: ${data.objectName} (${removedWeight}g) 와 일치하는 항목을 찾을 수 없습니다.`,
            errorTimestamp: new Date().toISOString(),
            lastUpdated: new Date().toISOString(),
          });
          // last_total_weight는 에러 발생 시 업데이트하지 않거나, 정책 결정 필요
          // 여기서는 일단 업데이트하지 않도록 합니다.
          return res.status(200).send("Removal failed, no similar item found");
        }
      } else if (weightChange > 0) {
        // 양수 변화량인 경우 처리 (객체 추가)
        // 새로 추가된 객체의 이름이 data.objectName이라고 가정합니다.
        // 만약 여러 객체가 동시에 추가될 수 있다면 로직 수정 필요
        console.log(
          `Weight increased by ${weightChange}g. Attempting to add item.`
        );

        const newItem = {
          objectName: data.objectName, // 라즈베리파이가 보내준 객체 이름
          weight: weightChange, // 변화량 저장
          real_weight: currentTotalWeight, // 현재 전체 무게값 저장 (이 항목이 추가된 후의 전체 무게)
          timestamp: new Date().toISOString(),
        };
        updatedItems = [...currentItems, newItem];
        console.log("Added item:", newItem);
        itemProcessed = true;
      } else {
        // 무게 변화가 0인 경우 (아무것도 하지 않음, last_total_weight만 갱신)
        console.log("Weight change is 0. Updating total weight.");
        // last_total_weight만 현재 무게로 갱신하고 items는 변경 없음
        await cartRef.update({
          last_total_weight: currentTotalWeight,
          lastUpdated: new Date().toISOString(),
        });
        return res.status(200).send("No weight change");
      }

      // 변화가 발생하고 처리가 성공적으로 이루어진 경우에만 DB 업데이트
      if (itemProcessed) {
        await cartRef.update({
          items: updatedItems,
          last_total_weight: currentTotalWeight, // 전체 무게 갱신
          lastUpdated: new Date().toISOString(),
        });
        return res
          .status(200)
          .send("Cart updated successfully based on weight change");
      } else {
        // weightChange가 0이 아니었으나 itemProcessed가 false인 경우 (예: 음수 변화량인데 유사 항목 못 찾은 경우 등)
        // 이미 위에서 에러 처리 및 응답을 보냈으므로 여기에 도달하지 않아야 함.
        console.error(
          "Unexpected state: weightChange non-zero but itemProcessed false"
        );
        // 혹시 모를 상황에 대비해 에러 응답 추가
        // await cartRef.update({ // 필요하다면 에러 상태 업데이트
        //   error: "알 수 없는 처리 오류",
        //   errorTimestamp: new Date().toISOString(),
        //   lastUpdated: new Date().toISOString(),
        // });
        // return res.status(500).send("Unexpected processing error");
      }
    }
    res.status(200).send("Success");
  } catch (error) {
    console.error(error);
    res.status(500).send("Server Error");
  }
});
