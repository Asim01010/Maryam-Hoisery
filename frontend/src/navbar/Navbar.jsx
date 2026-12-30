import Ad from "./components/Ad";
import Nav from "./components/Nav";
import { useLocation } from "@/navigation";
export default function Navbar() {
  const location = useLocation();
  return (
    <>
      <Ad />
      <Nav key={location.key} />
    </>
  );
}
