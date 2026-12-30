import { Link } from "@/navigation";
import { shopLinks } from "./links";
import { useUser } from "../shop";
export default function Footer() {
  const user = useUser();
  return (
    <footer className="bg-neutral-950 text-white px-6 py-12 pb-28 sm:pb-12">
      <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
        <div className="col-span-2">
          <Link to="/" className="uppercase text-2xl font-black">
            Maryam Undergarments
          </Link>
          <p className="text-neutral-400 text-sm mt-3">
            © {new Date().getFullYear()} Maryam Undergarments
          </p>
        </div>
        {[
          ["Shop", shopLinks],
          [
            "Account",
            [
              ...(user ? [] : [["Sign in", "/login"], ["Create account", "/register"]]),
              ["Shopping cart", "/cart"],
              ["My orders", "/account"],
              ...(user?.role === "admin" ? [["Admin dashboard", "/admin"]] : []),
            ],
          ],
        ].map(([title, links]) => (
          <div key={title}>
            <h2 className="font-semibold mb-4">{title}</h2>
            {links.map(([name, to]) => (
              <Link
                key={to}
                className="block text-sm py-1.5 text-neutral-300 hover:underline"
                to={to}
              >
                {name}
              </Link>
            ))}
          </div>
        ))}
      </div>
    </footer>
  );
}
