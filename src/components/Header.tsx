import { useState } from "react";
import "../Styles/Header.css";

export default function Header() {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <header className="header">
      <div className="header__logo">CINEMA</div>
    </header>
  );
}
