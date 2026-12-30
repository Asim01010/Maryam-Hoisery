import { Link } from "react-router-dom";
import DrawerShell from "./DrawerShell";

const U = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=600&q=70`;
// Links use the query params AllProductsPage reads (collection / gender).
const COLLECTIONS = [
  { title: "New Arrivals", note: "Fresh this month", to: "/products?collection=New%20Arrivals", img: "photo-1445205170230-053b83016050" },
  { title: "Best Sellers", note: "Most loved styles", to: "/products?collection=Best%20Sellers", img: "photo-1556821840-3a63f95609a7" },
  { title: "Sale Products", note: "Save on selected styles", to: "/products?collection=Sale%20Products", img: "photo-1558769132-cb1a40ed0ada" },
  { title: "Women", note: "Dresses, kurtas & more", to: "/products?gender=Women", img: "photo-1469334031218-e382a71b716b" },
  { title: "Men", note: "Shirts, hoodies & more", to: "/products?gender=Men", img: "photo-1489987707025-afc232f7ea0f" },
  { title: "Unisex", note: "Made for everyone", to: "/products?gender=Unisex", img: "photo-1552902865-b72c031ac5ea" },
];

const CollectionsDrawer = ({ open, onClose }) => (
  <DrawerShell open={open} onClose={onClose} title="Collections" subtitle="Explore by collection"
    footer={<Link to="/products" onClick={onClose} className="block w-full py-3.5 text-center font-semibold bg-[#48CAB2] hover:bg-[#3da890] text-white transition-colors">Shop All Products</Link>}>
    <ul className="p-6 space-y-4">
      {COLLECTIONS.map((c) => (
        <li key={c.title}>
          <Link to={c.to} onClick={onClose} className="group relative block h-28 overflow-hidden bg-gray-200">
            <img src={U(c.img)} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/30 to-transparent" />
            <div className="absolute inset-0 p-5 flex flex-col justify-center text-white">
              <h3 className="text-xl font-bold">{c.title}</h3><p className="text-sm text-white/80">{c.note}</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  </DrawerShell>
);

export default CollectionsDrawer;
