const API_BASE = "http://localhost:8080/api";

const buildHeaders = (token) => ({
  "Content-Type": "application/json",
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
});

function getUserIdFromToken(token) {
  if (!token) return null;
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const payload = JSON.parse(atob(parts[1]));
    // prefer numeric id fields; if payload.sub is email/string, return null here
    const id = payload.id || payload.userId || payload.sub || null;
    if (id == null) return null;
    if (typeof id === "number") return id;
    if (typeof id === "string" && /^[0-9]+$/.test(id)) return Number(id);
    // string value (likely email) - caller can attempt to resolve it via users API
    return null;
  } catch {
    return null;
  }
}

async function resolveUserIdFromEmail(email, token) {
  if (!email) return null;
  try {
    // best-effort: fetch users list and find matching email
    const res = await fetch(`${API_BASE}/users`, {
      headers: buildHeaders(token),
    });
    if (!res.ok) {
      console.warn("resolveUserIdFromEmail: /api/users returned", res.status);
      return null;
    }
    const list = await res.json();
    if (!Array.isArray(list)) return null;
    const found = list.find((u) => u.email === email || u.username === email);
    return found ? found.id || found.userId || null : null;
  } catch (err) {
    console.error("resolveUserIdFromEmail error:", err);
    return null;
  }
}

function normalizeServerCartItem(obj) {
  // try several common field names to build UI item
  const id = obj.id || obj.cartId || obj.cart_id || obj._id || null; // server cart record id
  const productId =
    obj.productId || obj.product_id || obj.product?.id || obj.productId;
  const name =
    obj.productName ||
    obj.name ||
    (obj.product && (obj.product.name || obj.product.title)) ||
    "";
  const price = obj.price || obj.product?.price || obj.unitPrice || 0;
  const qty = obj.quantity || obj.qty || obj.count || 1;
  const stock = obj.stock || obj.product?.stock || 0;
  return { id, productId, name, price, qty, stock, raw: obj };
}

export async function getCart(token) {
  try {
    let userId = getUserIdFromToken(token) || localStorage.getItem("userId");
    // if userId is not numeric, try to extract email from token payload and resolve
    if (!userId && token) {
      try {
        const parts = token.split(".");
        const payload = JSON.parse(atob(parts[1]));
        const maybeEmail = payload.sub || payload.email || null;
        if (
          maybeEmail &&
          typeof maybeEmail === "string" &&
          maybeEmail.includes("@")
        ) {
          const resolved = await resolveUserIdFromEmail(maybeEmail, token);
          if (resolved) userId = resolved;
        }
      } catch {
        // ignore
      }
    }
    if (!userId) throw new Error("No userId available for getCart");
    const res = await fetch(`${API_BASE}/carts/user/${userId}`, {
      headers: buildHeaders(token),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      throw new Error(`getCart failed status=${res.status} body=${txt}`);
    }
    const data = await res.json();
    if (!Array.isArray(data)) return [];
    return data.map(normalizeServerCartItem);
  } catch (err) {
    console.error("getCart error:", err);
    throw err;
  }
}

export async function getCartRecordById(id, token) {
  try {
    const res = await fetch(`${API_BASE}/carts/${id}`, {
      headers: buildHeaders(token),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      throw new Error(
        `getCartRecordById failed status=${res.status} body=${txt}`
      );
    }
    return await res.json();
  } catch (err) {
    console.error("getCartRecordById error:", err);
    throw err;
  }
}

export async function replaceCart(items, token) {
  try {
    let userId = getUserIdFromToken(token) || localStorage.getItem("userId");
    if (!userId && token) {
      try {
        const parts = token.split(".");
        const payload = JSON.parse(atob(parts[1]));
        const maybeEmail = payload.sub || payload.email || null;
        if (
          maybeEmail &&
          typeof maybeEmail === "string" &&
          maybeEmail.includes("@")
        ) {
          const resolved = await resolveUserIdFromEmail(maybeEmail, token);
          if (resolved) userId = resolved;
        }
      } catch {
        // ignore
      }
    }
    if (!userId) throw new Error("No userId available for replaceCart");

    // delete existing carts for user
    try {
      const delRes = await fetch(`${API_BASE}/carts/user/${userId}`, {
        method: "DELETE",
        headers: buildHeaders(token),
      });
      if (!delRes.ok) {
        const txt = await delRes.text().catch(() => "");
        console.error(
          "replaceCart: delete existing carts failed",
          delRes.status,
          txt
        );
      }
    } catch (e) {
      console.error("replaceCart: delete request failed", e);
    }

    // recreate each item as a cart record
    const created = [];
    for (const it of items) {
      const pid = it.productId || it.id;
      const payload = {
        user: { id: Number(userId) },
        product: { id: pid ? Number(pid) : null },
        quantity: it.qty || 1,
      };
      console.log("replaceCart: creating item payload", payload);
      const res = await fetch(`${API_BASE}/carts`, {
        method: "POST",
        headers: buildHeaders(token),
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const obj = await res.json();
        created.push(normalizeServerCartItem(obj));
      } else {
        const txt = await res.text().catch(() => "");
        console.error("replaceCart: failed to create item", res.status, txt);
      }
    }
    return created;
  } catch (err) {
    console.error("replaceCart error:", err);
    throw err;
  }
}

export async function addCartItem(item, token) {
  try {
    let userId = getUserIdFromToken(token) || localStorage.getItem("userId");
    // try to resolve email -> numeric id if needed
    if (!userId && token) {
      try {
        const parts = token.split(".");
        const payload = JSON.parse(atob(parts[1]));
        const maybeEmail = payload.sub || payload.email || null;
        if (
          maybeEmail &&
          typeof maybeEmail === "string" &&
          maybeEmail.includes("@")
        ) {
          const resolved = await resolveUserIdFromEmail(maybeEmail, token);
          if (resolved) userId = resolved;
        }
      } catch {
        // ignore
      }
    }
    const pid = item.productId || item.id;
    const payload = {
      user: userId ? { id: Number(userId) } : undefined,
      product: pid ? { id: Number(pid) } : undefined,
      quantity: item.qty || 1,
    };
    console.log("addCartItem: payload", payload);
    const res = await fetch(`${API_BASE}/carts`, {
      method: "POST",
      headers: buildHeaders(token),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      console.error("addCartItem failed", res.status, txt);
      throw new Error(`addCartItem failed status=${res.status} body=${txt}`);
    }
    const obj = await res.json();
    console.log("addCartItem success", obj);
    return normalizeServerCartItem(obj);
  } catch (err) {
    console.error("addCartItem error:", err);
    throw err;
  }
}

export async function updateCartItemQty(id, qty, token) {
  try {
    // fetch existing record to preserve user/product relations
    const existing = await getCartRecordById(id, token);
    // build payload full ShoppingCart object expected by BE
    const payload = {
      id: existing.id || id,
      user:
        existing.user ||
        (existing.userId ? { id: existing.userId } : undefined),
      product:
        existing.product ||
        (existing.productId ? { id: existing.productId } : undefined),
      quantity: qty,
    };
    console.log("updateCartItemQty: id, payload", id, payload);
    const res = await fetch(`${API_BASE}/carts/${id}`, {
      method: "PUT",
      headers: buildHeaders(token),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      console.error("updateCartItemQty failed", res.status, txt);
      throw new Error(
        `updateCartItemQty failed status=${res.status} body=${txt}`
      );
    }
    const obj = await res.json();
    console.log("updateCartItemQty success", obj);
    return normalizeServerCartItem(obj);
  } catch (err) {
    console.error("updateCartItemQty error:", err);
    throw err;
  }
}

export async function removeCartItem(id, token) {
  try {
    console.log("removeCartItem id", id);
    const res = await fetch(`${API_BASE}/carts/${id}`, {
      method: "DELETE",
      headers: buildHeaders(token),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      console.error("removeCartItem failed", res.status, txt);
      throw new Error(`removeCartItem failed status=${res.status} body=${txt}`);
    }
    console.log("removeCartItem success", id);
    return true;
  } catch (err) {
    console.error("removeCartItem error:", err);
    throw err;
  }
}

// fallback helpers for environments where API is not available
export function readCartFromLocalStorage() {
  try {
    const stored = localStorage.getItem("cart");
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export function writeCartToLocalStorage(items) {
  try {
    localStorage.setItem("cart", JSON.stringify(items));
  } catch (err) {
    console.error("writeCartToLocalStorage error:", err);
  }
}
