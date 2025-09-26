import React, { useEffect, useState } from "react";
import Container from "react-bootstrap/Container";
import Nav from "react-bootstrap/Nav";
import Navbar from "react-bootstrap/Navbar";
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";

const Header = () => {
  const [, setCartCount] = useState(0);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const update = () => {
      try {
        const stored = localStorage.getItem("cart");
        const cart = stored ? JSON.parse(stored) : [];
        const count = cart.reduce((s, it) => s + (it.qty || 0), 0);
        setCartCount(count);

        const token = localStorage.getItem("token");
        setIsLoggedIn(!!token);

        // if logged in, try to refresh count from server (best-effort)
        if (token) {
          (async () => {
            try {
              const api = await import("../../api/cart");
              const items = await api.getCart(token);
              const c = items.reduce((s, it) => s + (it.qty || 0), 0);
              setCartCount(c);
              api.writeCartToLocalStorage(items);
            } catch {
              // ignore api errors, keep local count
            }
          })();
        }
      } catch {
        setCartCount(0);
        setIsLoggedIn(false);
      }
    };

    update();

    const onStorage = (e) => {
      if (!e.key || e.key === "cart") update();
    };

    const onCartUpdated = () => update();
    const onAuthUpdated = () => update();

    window.addEventListener("storage", onStorage);
    window.addEventListener("cartUpdated", onCartUpdated);
    window.addEventListener("authUpdated", onAuthUpdated);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("cartUpdated", onCartUpdated);
      window.removeEventListener("authUpdated", onAuthUpdated);
    };
  }, []);

  const logout = () => {
    localStorage.removeItem("token");
    window.dispatchEvent(new Event("authUpdated"));
    navigate("/");
  };

  return (
    <div>
      <Navbar bg="dark" data-bs-theme="dark">
        <Container>
          <Nav className="me-auto">
            <Link to="/" className="nav-link text-white">Home</Link>
            <Link to="/products" className="nav-link text-white">Products</Link>
            {isLoggedIn ? (
              <Link to="/cart" className="nav-link text-white">
                Cart
              </Link>
            ) : (
              <span
                className="nav-link text-white"
                role="button"
                style={{ cursor: "pointer" }}
                onClick={() => {
                  alert("Bạn cần đăng nhập trước khi vào giỏ hàng");
                  navigate("/login");
                }}
              >
                Cart
              </span>
            )}
            {isLoggedIn ? (
              <span
                onClick={logout}
                style={{ cursor: "pointer", color: "#fff", marginLeft: 10, marginTop: 8 }}>Logout</span>
            ) : (
              <Link to="/login" className="nav-link text-white">Login</Link>
            )}
          </Nav>
        </Container>
      </Navbar>
    </div>
  );
};

export default Header;
