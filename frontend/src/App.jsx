import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useLocation,
} from "react-router-dom";
import "./App.css";

const API_URL = "http://localhost:1337";

function App() {
  return (
    <BrowserRouter>
      <StoreApp />
    </BrowserRouter>
  );
}

function StoreApp() {
 const [products, setProducts] = useState([]);
const [orders, setOrders] = useState([]);
const [tokenStatus, setTokenStatus] = useState("");
const [authStatus, setAuthStatus] = useState("demo");

  const [cart, setCart] = useState(() => {
    const savedCart = localStorage.getItem("ravesonaCart");
    return savedCart ? JSON.parse(savedCart) : [];
  });

  const [wishlist, setWishlist] = useState(() => {
    const savedWishlist = localStorage.getItem("ravesonaWishlist");
    return savedWishlist ? JSON.parse(savedWishlist) : [];
  });

  // Demo logged-in user from game.ravesona.com
const demoUsers = [
  {
    id: "user_123",
    name: "Jose / user_123",
  },
  {
    id: "user_456",
    name: "John Hardy / user_456",
  },
];

const [currentUserId, setCurrentUserId] = useState(() => {
  return localStorage.getItem("ravesonaCurrentUserId") || "user_123";
});

const currentUser = demoUsers.find((user) => user.id === currentUserId);
  useEffect(() => {
    localStorage.setItem("ravesonaCart", JSON.stringify(cart));
  }, [cart]);
useEffect(() => {
  const params = new URLSearchParams(window.location.search);
  const token = params.get("token");

  if (!token) {
    return;
  }

  async function verifyHandoffToken() {
    try {
      setTokenStatus("Checking login handoff...");

      const res = await fetch(`${API_URL}/api/auth-handoff/verify`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (!res.ok || !data.valid) {
        setTokenStatus("Invalid or expired handoff token.");
        return;
      }

      setCurrentUserId(data.userId);

      setCart([]);
      setWishlist([]);
      localStorage.removeItem("ravesonaCart");
      localStorage.removeItem("ravesonaWishlist");

      setTokenStatus(`Viewing store as ${data.name || data.userId}`);
    } catch (error) {
      console.error("Token verification failed:", error);
      setTokenStatus("Could not verify handoff token.");
    }
  }

  verifyHandoffToken();
}, []);

  useEffect(() => {
    localStorage.setItem("ravesonaWishlist", JSON.stringify(wishlist));
  }, [wishlist]);
useEffect(() => {
  localStorage.setItem("ravesonaCurrentUserId", currentUserId);
}, [currentUserId]);
  useEffect(() => {
  fetchProducts();
  fetchOrders();
}, [currentUserId]);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const success = params.get("success");

    if (success === "true") {
      setCart([]);
      localStorage.removeItem("ravesonaCart");
      fetchOrders();
    }
  }, []);

  async function fetchProducts() {
    try {
      const res = await fetch(`${API_URL}/api/products`);
      const json = await res.json();

      const allProducts = json.data || [];

      const visibleProducts = allProducts.filter((product) => {
        if (!product.active) return false;

        if (product.productType === "universal") {
          return true;
        }

        if (product.productType === "personalized_card") {
          return product.userId === currentUserId && product.finalized === true;
        }

        return false;
      });

      setProducts(visibleProducts);
    } catch (error) {
      console.error("Error loading products:", error);
    }
  }

  async function fetchOrders() {
    try {
      const res = await fetch(
        `${API_URL}/api/customer-orders/my-orders?userId=${currentUserId}`
      );
      const json = await res.json();

      setOrders(json.data || []);
    } catch (error) {
      console.error("Error loading orders:", error);
    }
  }

  function getProductImage(product) {
    return (
      product.displayImageUrl ||
      product.imageUrl ||
      "https://placehold.co/500x700?text=Ravesona"
    );
  }

  function formatPrice(priceCents) {
    return `$${(Number(priceCents) / 100).toFixed(2)}`;
  }

  function formatDate(dateValue) {
    if (!dateValue) return "Not available";

    return new Date(dateValue).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  function addToCart(product) {
    setCart((prevCart) => {
      const existingItem = prevCart.find((item) => item.id === product.id);

      if (existingItem) {
        return prevCart.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...prevCart, { ...product, quantity: 1 }];
    });
  }

  function removeFromCart(productId) {
    setCart((prevCart) => prevCart.filter((item) => item.id !== productId));
  }

  function decreaseQuantity(productId) {
    setCart((prevCart) =>
      prevCart
        .map((item) =>
          item.id === productId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function clearCart() {
    setCart([]);
  }

  function addToWishlist(product) {
    setWishlist((prevWishlist) => {
      const alreadyExists = prevWishlist.find((item) => item.id === product.id);

      if (alreadyExists) {
        return prevWishlist;
      }

      return [...prevWishlist, product];
    });
  }

  function removeFromWishlist(productId) {
    setWishlist((prevWishlist) =>
      prevWishlist.filter((item) => item.id !== productId)
    );
  }

function switchUser(newUserId) {
  setCurrentUserId(newUserId);
  setCart([]);
  setWishlist([]);
  localStorage.removeItem("ravesonaCart");
  localStorage.removeItem("ravesonaWishlist");
}
async function handleCheckout() {
    try {
      if (cart.length === 0) {
        alert("Your cart is empty.");
        return;
      }

      const checkoutItems = cart.map((item) => ({
        id: item.id,
        quantity: item.quantity,
      }));

      const res = await fetch(`${API_URL}/api/checkout/create-session`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: currentUserId,
          items: checkoutItems,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.error || "Checkout failed.");
        return;
      }

      window.location.href = data.url;
    } catch (error) {
      console.error("Checkout error:", error);
      alert("Something went wrong with checkout.");
    }
  }

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);

  return (
    <div className="store-shell">
      <BannerMessages />
<Navbar
  cartCount={cartCount}
  wishlistCount={wishlist.length}
  demoUsers={demoUsers}
  currentUserId={currentUserId}
  currentUser={currentUser}
  switchUser={switchUser}
  tokenStatus={tokenStatus}
/>
      <Routes>
       <Route
  path="/"
  element={
    <ProductsPage
      products={products}
      wishlist={wishlist}
      addToCart={addToCart}
      addToWishlist={addToWishlist}
      getProductImage={getProductImage}
      formatPrice={formatPrice}
    />
  }
/>

<Route
  path="/cart"
  element={
    <CartPage
      cart={cart}
      addToCart={addToCart}
      decreaseQuantity={decreaseQuantity}
      removeFromCart={removeFromCart}
      clearCart={clearCart}
      handleCheckout={handleCheckout}
      formatPrice={formatPrice}
    />
  }
/>

        <Route
          path="/orders"
          element={
            <OrdersPage
              orders={orders}
              fetchOrders={fetchOrders}
              formatDate={formatDate}
              formatPrice={formatPrice}
            />
          }
        />

        <Route
          path="/wishlist"
          element={
            <WishlistPage
              wishlist={wishlist}
              removeFromWishlist={removeFromWishlist}
              addToCart={addToCart}
              formatPrice={formatPrice}
              getProductImage={getProductImage}
            />
          }
        />
      </Routes>
    </div>
  );
}

function BannerMessages() {
  const location = useLocation();
  const params = new URLSearchParams(location.search);

  return (
    <>
      {params.get("success") === "true" && (
        <div className="success-banner">
          Payment successful! Your Ravesona order was received.
        </div>
      )}

      {params.get("canceled") === "true" && (
        <div className="cancel-banner">
          Checkout was canceled. Your cart is still saved.
        </div>
      )}
    </>
  );
}

function Navbar({ cartCount, wishlistCount }) {
  return (
    <nav className="top-nav">
      <Link to="/" className="brand-wrap">
        <img
          src="/ravesona-logo.png"
          alt="Ravesona Logo"
          className="brand-logo-image"
        />
        <span className="brand-name">Ravesona</span>
      </Link>

      <div className="nav-center">
        <Link className="nav-btn" to="/">
          Dashboard
        </Link>
      </div>

      <div className="nav-right">
        <Link className="nav-btn cart-nav-btn" to="/wishlist">
          Wishlist
          <span className="cart-badge">{wishlistCount}</span>
        </Link>

        <Link className="nav-btn" to="/orders">
          My Orders
        </Link>

        <Link className="nav-btn cart-nav-btn" to="/cart">
          Cart
          <span className="cart-badge">{cartCount}</span>
        </Link>
      </div>
    </nav>
  );
}

function ProductsPage({
  products,
  wishlist,
  addToCart,
  addToWishlist,
  getProductImage,
  formatPrice,
}) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (products.length === 0) {
    return (
      <>
        <header className="hero-header">
          <h1>Available Products</h1>
          <p>No products are available right now.</p>
        </header>
      </>
    );
  }

  const safeIndex = Math.min(activeIndex, products.length - 1);
  const product = products[safeIndex];
  const isWishlisted = wishlist.some((item) => item.id === product.id);

  function goPrevious() {
    setActiveIndex((currentIndex) =>
      currentIndex === 0 ? products.length - 1 : currentIndex - 1
    );
  }

  function goNext() {
    setActiveIndex((currentIndex) =>
      currentIndex === products.length - 1 ? 0 : currentIndex + 1
    );
  }

  return (
    <>
      <header className="hero-header">
        <h1>Featured Product</h1>
        <p>
          Showing {safeIndex + 1} of {products.length}. Browse one Ravesona
          product at a time.
        </p>
      </header>

      <div className="featured-product-controls">
        <button onClick={goPrevious}>Previous</button>

        <div className="featured-product-tabs">
          {products.map((item, index) => (
            <button
              key={item.id}
              className={index === safeIndex ? "active-product-tab" : ""}
              onClick={() => setActiveIndex(index)}
            >
              {item.name}
            </button>
          ))}
        </div>

        <button onClick={goNext}>Next</button>
      </div>

      <section className="showcase-list one-featured-list">
        <article
          className={`showcase-card ${
            product.productType === "personalized_card"
              ? "featured-card"
              : "standard-card"
          }`}
          key={product.id}
        >
          <div className="showcase-image-wrap">
            <img
              src={getProductImage(product)}
              alt={product.name}
              className="showcase-image"
            />
          </div>

          <div className="showcase-content">
            <span className="showcase-tag">
              {product.productType === "personalized_card"
                ? "Approved Ravesona Card"
                : "Official Store Item"}
            </span>

            <h2>{product.name}</h2>

            <p className="showcase-description">
              {typeof product.description === "string" &&
              product.description.trim() !== ""
                ? product.description
                : "Official Ravesona product."}
            </p>

            <div className="details-table">
              <div className="detail-row">
                <span>Product Type</span>
                <strong>
                  {product.productType === "personalized_card"
                    ? "1 Deck - 50 Cards"
                    : "Store Item"}
                </strong>
              </div>

              <div className="detail-row">
                <span>Deck count</span>
                <strong>
                  {product.productType === "personalized_card" ? "1" : "-"}
                </strong>
              </div>

              <div className="detail-row">
                <span>Cards per deck</span>
                <strong>
                  {product.productType === "personalized_card" ? "50" : "-"}
                </strong>
              </div>

              {product.cardName && (
                <div className="detail-row">
                  <span>Card Name</span>
                  <strong>{product.cardName}</strong>
                </div>
              )}

              {product.season && (
                <div className="detail-row">
                  <span>Season</span>
                  <strong>{product.season}</strong>
                </div>
              )}

              {product.publicSlug && (
                <div className="detail-row">
                  <span>Public Profile</span>
                  <strong>{product.publicSlug}</strong>
                </div>
              )}
            </div>

            <div className="price-block">
              <div className="price">{formatPrice(product.priceCents)}</div>

              <p className="shipping-note">
                Flat-rate shipping is $15.00 for orders under $199.00. Orders
                at or above $199.00 receive free shipping. Tax will be
                calculated through Stripe at checkout.
              </p>
            </div>

            <div className="showcase-actions">
              <button
                className="cta-btn cta-checkout"
                onClick={() => addToCart(product)}
              >
                Add to Cart
              </button>

              <button
  className={`cta-btn ${isWishlisted ? "wishlist-active-btn" : "cta-secondary"}`}
  onClick={() => addToWishlist(product)}
  disabled={isWishlisted}
>
  {isWishlisted ? "Wishlisted" : "Add to Wishlist"}
</button>

              <Link className="cta-btn cta-secondary" to="/cart">
                Go to Cart
              </Link>
            </div>

            <div className="test-note">
              Test checkout is active. Payment is processed by Stripe using
              your current Stripe test key.
            </div>
          </div>
        </article>
      </section>
    </>
  );
}

function CartPage({
  cart,
  addToCart,
  decreaseQuantity,
  removeFromCart,
  clearCart,
  handleCheckout,
  formatPrice,
}) {
  const cartTotal = cart.reduce((total, item) => {
    return total + Number(item.priceCents) * item.quantity;
  }, 0);

  return (
    <section className="page-panel">
      <div className="page-title-row">
        <div className="page-title-text">
          <h1>Cart</h1>
          <p>Review your selected Ravesona products before checkout.</p>
        </div>

        <Link className="outline-link" to="/">
          Back to Store
        </Link>
      </div>

      {cart.length > 0 && (
        <button className="outline-btn clear-cart-top" onClick={clearCart}>
          Clear Cart
        </button>
      )}

      {cart.length === 0 ? (
        <div className="empty-page-box">
          <h2>Your cart is empty.</h2>
          <p>Add a Ravesona product before checking out.</p>

          <Link className="cta-btn cta-checkout" to="/">
            Browse Products
          </Link>
        </div>
      ) : (
        <>
          <div className="cart-list">
            {cart.map((item) => (
              <div className="cart-row" key={item.id}>
                <div className="cart-left">
                  <strong>{item.name}</strong>
                  <span>{formatPrice(item.priceCents)} each</span>
                </div>

                <div className="cart-controls">
                  <button onClick={() => decreaseQuantity(item.id)}>-</button>
                  <span>{item.quantity}</span>
                  <button onClick={() => addToCart(item)}>+</button>
                  <button
                    className="remove-cart-btn"
                    onClick={() => removeFromCart(item.id)}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="cart-footer">
            <div className="cart-total-box">
              <span>Total</span>
              <strong>{formatPrice(cartTotal)}</strong>
            </div>

            <button className="checkout-main-btn" onClick={handleCheckout}>
              Checkout with Stripe
            </button>
          </div>
        </>
      )}
    </section>
  );
}
function OrdersPage({ orders, fetchOrders, formatDate, formatPrice }) {
  return (
    <section className="page-panel">
      <div className="page-title-row">
        <div className="page-title-text">
          <h1>My Orders</h1>
          <p>Track your recent paid and pending Ravesona purchases.</p>
        </div>

        <div className="page-actions">
          <button className="outline-btn" onClick={fetchOrders}>
            Refresh Orders
          </button>

          <Link className="outline-link" to="/">
            Back to Store
          </Link>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="empty-page-box">
          <h2>No orders yet.</h2>
          <p>Your completed purchases will appear here.</p>

          <Link className="cta-btn cta-checkout" to="/">
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => (
            <div className="order-card" key={order.documentId || order.id}>
              <div className="order-left">
                <h3>{order.cardName || "Ravesona Store Order"}</h3>
                <p>Order #{order.id}</p>
                <p>{formatDate(order.purchaseTimestamp)}</p>

                {order.ravesonaId && (
                  <p className="order-meta">
                    Ravesona ID: {order.ravesonaId} | Season {order.season}
                  </p>
                )}
              </div>

              <div className="order-right">
                <span
                  className={
                    order.orderStatus === "paid"
                      ? "status-badge paid"
                      : "status-badge pending"
                  }
                >
                  {order.orderStatus}
                </span>

                <strong>{formatPrice(order.totalCents)}</strong>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function WishlistPage({
  wishlist,
  removeFromWishlist,
  addToCart,
  formatPrice,
  getProductImage,
}) {
  return (
    <section className="wishlist-page">
      <div className="wishlist-header">
        <div>
          <span className="wishlist-eyebrow">Ravesona</span>
          <h1>My Wishlist</h1>
        </div>

        <Link className="wishlist-continue-btn" to="/">
          Continue Shopping
        </Link>
      </div>

      {wishlist.length === 0 ? (
        <div className="empty-page-box">
          <h2>Your wishlist is empty.</h2>
          <p>Save products here so you can come back to them later.</p>

          <Link className="cta-btn cta-checkout" to="/">
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="wishlist-grid">
          {wishlist.map((item) => (
            <article className="wishlist-card" key={item.id}>
              <div className="wishlist-image-wrap">
                <img
                  src={getProductImage(item)}
                  alt={item.name}
                  className="wishlist-image"
                />
              </div>

              <div className="wishlist-card-content">
                <span className="wishlist-card-tag">Saved Product</span>

                <h2>{item.name}</h2>

                <p>
                  {typeof item.description === "string" &&
                  item.description.trim() !== ""
                    ? item.description
                    : "No description available."}
                </p>

                <div className="wishlist-price">
                  {formatPrice(item.priceCents)}
                </div>

                <div className="wishlist-actions">
                  <button
                    className="wishlist-add-cart-btn"
                    onClick={() => addToCart(item)}
                  >
                    Add to Cart
                  </button>

                  <button
                    className="wishlist-remove-btn"
                    onClick={() => removeFromWishlist(item.id)}
                  >
                    Remove
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default App;