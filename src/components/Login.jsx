import React, { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../firebase/config";
import { useNavigate, Link } from "react-router-dom";
import "../styles/Login.css";
import { connectCartToUser } from "../firebase/cartData";
import Popup from "./Popup";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [cartId, setCartId] = useState("");
  const [error, setError] = useState("");
  const [showPopup, setShowPopup] = useState(false);
  const [popupMessage, setPopupMessage] = useState({ title: "", message: "" });
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );
      const user = userCredential.user;

      try {
        await connectCartToUser(cartId, user.uid);
        localStorage.setItem("cartId", cartId);
        navigate("/cart");
      } catch (error) {
        setPopupMessage({
          title: "카트 연결 실패",
          message: error.message || "카트 연결에 실패했습니다.",
        });
        setShowPopup(true);
      }
    } catch (error) {
      setPopupMessage({
        title: "로그인 실패",
        message: "로그인에 실패했습니다. 이메일과 비밀번호를 확인해주세요.",
      });
      setShowPopup(true);
    }
  };

  return (
    <div className="login-container">
      <div className="login-box">
        <h2>Smart Cart Login</h2>
        {error && <p className="error-message">{error}</p>}
        <form onSubmit={handleLogin}>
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
              placeholder="비밀번호"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <input
              type="text"
              placeholder="카트 ID"
              value={cartId}
              onChange={(e) => setCartId(e.target.value)}
              required
            />
          </div>
          <button type="submit">로그인</button>
        </form>
        <p className="register-link">
          계정이 없으신가요? <Link to="/register">회원가입</Link>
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

export default Login;
