import React, { useState } from "react";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "../firebase/config";
import { useNavigate, Link } from "react-router-dom";
import "../styles/Register.css";
import Popup from "./Popup";

const Register = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPopup, setShowPopup] = useState(false);
  const [popupMessage, setPopupMessage] = useState({ title: "", message: "" });
  const navigate = useNavigate();

  const validateEmail = (email) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  };

  const handleRegister = async (e) => {
    e.preventDefault();

    // 이메일 유효성 검사
    if (!validateEmail(email)) {
      setPopupMessage({
        title: "입력 오류",
        message: "올바른 이메일 형식이 아닙니다.",
      });
      setShowPopup(true);
      return;
    }

    // 비밀번호 유효성 검사
    if (password.length < 6) {
      setPopupMessage({
        title: "입력 오류",
        message: "비밀번호는 6자 이상이어야 합니다.",
      });
      setShowPopup(true);
      return;
    }

    // 비밀번호 확인
    if (password !== confirmPassword) {
      setPopupMessage({
        title: "입력 오류",
        message: "비밀번호가 일치하지 않습니다.",
      });
      setShowPopup(true);
      return;
    }

    try {
      await createUserWithEmailAndPassword(auth, email, password);
      navigate("/");
    } catch (error) {
      console.error("회원가입 에러:", error);
      let errorMessage = "회원가입에 실패했습니다. 다시 시도해주세요.";

      if (error.code === "auth/email-already-in-use") {
        errorMessage = "이미 사용 중인 이메일입니다.";
      } else if (error.code === "auth/invalid-email") {
        errorMessage = "유효하지 않은 이메일입니다.";
      } else if (error.code === "auth/weak-password") {
        errorMessage = "비밀번호가 너무 약합니다.";
      }

      setPopupMessage({
        title: "회원가입 실패",
        message: errorMessage,
      });
      setShowPopup(true);
    }
  };

  return (
    <div className="register-container">
      <div className="register-box">
        <h2>회원가입</h2>
        <form onSubmit={handleRegister}>
          <div className="form-group">
            <input
              type="email"
              placeholder="이메일"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <input
              type="password"
              placeholder="비밀번호 (6자 이상)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>
          <div className="form-group">
            <input
              type="password"
              placeholder="비밀번호 확인"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>
          <button type="submit">회원가입</button>
        </form>
        <p className="login-link">
          이미 계정이 있으신가요? <Link to="/">로그인</Link>
        </p>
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

export default Register;
