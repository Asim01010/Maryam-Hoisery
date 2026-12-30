import { Link } from "react-router-dom";
export default function Brand() {
  return (
    <Link
      to="/"
      aria-label="Maryam Hosiery home"
      className="relative inline-block pb-3 shrink-0"
    >
      <span
        className="block text-[32px] sm:text-5xl font-bold"
        style={{
          fontFamily: "'Dancing Script',cursive",
          backgroundImage: 'url("/logo2.gif")',
          backgroundColor: "#14675f",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundClip: "text",
          WebkitBackgroundClip: "text",
          color: "transparent",
          lineHeight: 1,
        }}
      >
        Maryam
      </span>
      <span
        className="absolute -bottom-0.5 right-1 text-[12px] sm:text-[15px] text-gray-500"
        style={{ fontFamily: "'Fjalla One',sans-serif" }}
      >
        Hosiery
      </span>
    </Link>
  );
}
