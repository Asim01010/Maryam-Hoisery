Maryam Garments - Cart page (visual frontend + working client-side cart)
Unzip over your project (paths are frontend/src/...). Apply AFTER the All Products zip.

NEW      src/Cart/**                         CartPage, CartProvider (state + localStorage), useCart, cartHelpers, components
MODIFIED src/main.jsx                        wraps <App/> in <CartProvider>
MODIFIED src/App.jsx                         + import and <Route path="/cart">  (also keeps /products)
MODIFIED src/navbar/components/Nav.jsx       cart icon -> /cart, live badge (was hardcoded "3"); keeps the All Products links
MODIFIED src/Products/AllProductsPage.jsx    Add to Cart now really adds to the cart; toast has "View cart"

No new npm packages.  Run: cd frontend && npm run dev  ->  http://localhost:5173/cart
