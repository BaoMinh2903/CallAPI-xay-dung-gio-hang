import React, { useEffect, useState } from "react";
import { Button, Table } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import * as cartApi from "../../api/cart";

function Cart() {
  const [cart, setCart] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      alert("Bạn cần đăng nhập trước khi vào giỏ hàng");
      navigate("/login");
      return;
    }

    // load cart from API; if API fails, fallback to localStorage
    (async () => {
      try {
        const items = await cartApi.getCart(token);
        setCart(items);
      } catch {
        const fallback = cartApi.readCartFromLocalStorage();
        setCart(fallback);
      }
    })();
  }, [navigate]);

  const save = (next) => {
    setCart(next);
    // try write to API, but don't block UI; always update local storage for offline
    cartApi.writeCartToLocalStorage(next);
    window.dispatchEvent(new Event("cartUpdated"));
    // NOTE: do not replace entire server cart here to avoid races with targeted updates
  };

  const inc = async (id) => {
    const next = cart.map((it) =>
      it.id === id && it.qty < it.stock ? { ...it, qty: it.qty + 1 } : it
    );
    save(next);
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      const qty = next.find((i) => i.id === id).qty;
      await cartApi.updateCartItemQty(id, qty, token);
    } catch {
      // if update failed (404 etc.), try add as new cart item
      try {
        const it = next.find((i) => i.id === id);
        await cartApi.addCartItem({ id: it.productId || it.id, name: it.name, price: it.price, qty: it.qty }, token);
      } catch (e) {
        console.error('inc fallback failed', e);
      }
    } finally {
      try {
        const server = await cartApi.getCart(token);
        setCart(server);
        cartApi.writeCartToLocalStorage(server);
        window.dispatchEvent(new Event('cartUpdated'));
      } catch (err) {
        console.debug('inc: refresh failed', err);
      }
    }
  };

  const dec = async (id) => {
    const next = cart
      .map((it) => (it.id === id ? { ...it, qty: Math.max(1, it.qty - 1) } : it))
      .filter((it) => it.qty > 0);
    save(next);
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const found = next.find((i) => i.id === id);
      if (found) {
        await cartApi.updateCartItemQty(id, found.qty, token);
      } else {
        await cartApi.removeCartItem(id, token);
      }
    } catch (err) {
      console.error('dec update failed', err);
    } finally {
      try {
        const server = await cartApi.getCart(token);
        setCart(server);
        cartApi.writeCartToLocalStorage(server);
        window.dispatchEvent(new Event('cartUpdated'));
      } catch (err) {
        console.debug('dec: refresh failed', err);
      }
    }
  };

  const remove = async (id) => {
    const next = cart.filter((it) => it.id !== id);
    save(next);
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      await cartApi.removeCartItem(id, token);
    } catch (err) {
      console.error('remove failed', err);
    } finally {
      try {
        const server = await cartApi.getCart(token);
        setCart(server);
        cartApi.writeCartToLocalStorage(server);
        window.dispatchEvent(new Event('cartUpdated'));
      } catch (err) {
        console.debug('remove: refresh failed', err);
      }
    }
  };

  const total = cart.reduce((s, it) => s + (it.price || 0) * it.qty, 0);

  if (!cart.length)
    return (
      <div className="container mt-4">
        <h2>Giỏ hàng của bạn rỗng</h2>
        <Button variant="primary" onClick={() => navigate("/products")}>
          Tiếp tục mua sắm
        </Button>
      </div>
    );

  return (
    <div className="container mt-4">
      <h2 className="text-center">Cart</h2>
      <Table striped bordered hover>
        <thead>
          <tr>
            <th>Stt</th>
            <th>Sản phẩm</th>
            <th>Giá</th>
            <th>Số lượng</th>
            <th>Thành tiền</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {cart.map((it, idx) => (
            <tr key={it.id}>
              <td>{idx + 1}</td>
              <td>{it.name}</td>
              <td>{(it.price || 0).toLocaleString()} VND</td>
              <td>
                <Button size="sm" onClick={() => dec(it.id)}>
                  -
                </Button>
                <span style={{ margin: "0 8px" }}>{it.qty}</span>
                <Button size="sm" onClick={() => inc(it.id)}>
                  +
                </Button>
              </td>
              <td>{((it.price || 0) * it.qty).toLocaleString()} VND</td>
              <td>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => remove(it.id)}
                >
                  Xóa
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>

      <h4>Tổng: {total.toLocaleString()} VND</h4>
      <div style={{ marginTop: 12 }}>
        <Button variant="secondary" onClick={() => navigate("/products")}>
          Tiếp tục mua sắm
        </Button>{" "}
        <Button
          variant="success"
          style={{ marginLeft: 8 }}
          onClick={() => alert("Checkout not implemented")}
        >
          Thanh toán
        </Button>
      </div>
    </div>
  );
}

export default Cart;
