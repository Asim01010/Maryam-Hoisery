import Ad from "./components/Ad";
import Nav from "./components/Nav";
import { useLocation } from "react-router-dom";
export default function Navbar() {
  const location = useLocation();
  return (
    <>
      <Ad />
      <Nav key={location.key} />
    </>
  );
}
