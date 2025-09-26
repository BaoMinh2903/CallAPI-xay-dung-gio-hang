import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Col, Row } from "react-bootstrap";
import Button from "react-bootstrap/Button";
import Card from "react-bootstrap/Card";

const ListProduct = () => {
  const [products, setProducts] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const token = localStorage.getItem("token");

        const res = await fetch("http://localhost:8080/api/products", {
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });

        if (!res.ok) {
          const text = await res.text();
          console.error("Products fetch failed:", res.status, text);
          setProducts([]);
          return;
        }

        const data = await res.json();
        console.log("Products response:", data);
        if (Array.isArray(data)) setProducts(data);
        else if (data && Array.isArray(data.data)) setProducts(data.data);
        else setProducts([]);
      } catch (err) {
        console.error("Fetch error:", err);
        setProducts([]);
      }
    };

    fetchProducts();
  }, []);

  return (
    <div className="container mt-4">
      <h1 className="text-center">List Product</h1>
      <Row className="mt-4">
        {products.map((product) => (
          <Col key={product.id || product._id} md={3} className="mb-4">
            <Card style={{ width: "18rem" }}>
              <Card.Img
                variant="top"
                src="https://genz.com.vn/wp-content/uploads/2025/09/xiaomi-17-pro-max-bat-ngo-lo-gia-truoc-ngay-ra-mat-1.webp"
              />
              <Card.Body>
                <Card.Title>{product.name}</Card.Title>
                <Card.Text>
                  <strong>Giá:</strong> {product.price.toLocaleString()} VND{" "}
                  <br />
                  <strong>Tồn kho:</strong> {product.stock} <br />
                  <strong>Danh mục:</strong>{" "}
                  {product.category ? product.category.name : "Chưa có"}
                </Card.Text>
                <Button
                  variant="primary"
                  disabled={product.stock === 0 || product.status !== "ACTIVE"}
                  onClick={async () => {
                      const token = localStorage.getItem("token");
                      if (!token) {
                        alert(
                          "Bạn cần đăng nhập trước khi thêm sản phẩm vào giỏ hàng"
                        );
                        navigate("/login");
                        return;
                      }
                      try {
                        const id = product.id || product._id;
                        const item = {
                          id,
                          name: product.name,
                          price: product.price || 0,
                          qty: 1,
                          stock: product.stock || 0,
                        };

                        // try to add via API; if it fails, fallback to localStorage
                        try {
                          await (await import("../../api/cart")).addCartItem(item, token);
                          // refresh cart from server (best-effort)
                          const updated = await (await import("../../api/cart")).getCart(token);
                          (await import("../../api/cart")).writeCartToLocalStorage(updated);
                          window.dispatchEvent(new Event("cartUpdated"));
                        } catch {
                          const stored = localStorage.getItem("cart");
                          const cart = stored ? JSON.parse(stored) : [];
                          const existing = cart.find((it) => it.id === id);
                          if (existing) {
                            if (existing.qty < (product.stock || 0)) existing.qty += 1;
                          } else {
                            cart.push(item);
                          }
                          localStorage.setItem("cart", JSON.stringify(cart));
                          window.dispatchEvent(new Event("cartUpdated"));
                        }

                        alert(`${product.name} đã được thêm vào giỏ hàng`);
                      } catch (err) {
                        console.error("Add to cart error:", err);
                      }
                    }}
                >
                  {product.stock === 0 ? "Sold out" : "Add to Cart"}
                </Button>
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>
    </div>
  );
};

export default ListProduct;
