import React, { useState, useContext } from 'react';
import './Navbar.css';
import { Link, useNavigate } from 'react-router-dom';
import { StoreContext } from '../../context/StoreContext';
import { FaBars, FaTimes } from 'react-icons/fa';
import {
  FiShoppingBag,
  FiLogOut,
  FiSettings,
  FiUser,
  FiSearch,
  FiShoppingCart
} from 'react-icons/fi';
import { assets } from '../../assets/assets';

const Navbar = () => {
  const [menu, setMenu] = useState("home");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const {
    getTotalCartAmount,
    token,
    setToken,
    setShowLogin // ✅ directly from context
  } = useContext(StoreContext);

  const navigate = useNavigate();

  const logout = () => {
    localStorage.removeItem("token");
    setToken("");
    navigate("/");
  };

  const toggleMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen);
  };

  const handleMenuClick = (name) => {
    setMenu(name);
    setMobileMenuOpen(false);
  };

  const handleCartClick = () => {
    if (!token) {
      setShowLogin(true);
    } else {
      navigate('/cart');
    }
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to='/' className="logo-container">
          <img src={assets.logo} alt="Logo" className='logo' />
        </Link>

        <ul className={`navbar-menu ${mobileMenuOpen ? 'open' : ''}`}>
          <li><Link to='/' onClick={() => handleMenuClick("home")} className={menu === "home" ? "active" : ""}>Home</Link></li>
          <li><a href='#explore-menu' onClick={() => handleMenuClick("menu")} className={menu === "menu" ? "active" : ""}>Menu</a></li>
          <li><a href='#app-download' onClick={() => handleMenuClick("mobile-app")} className={menu === "mobile-app" ? "active" : ""}>Mobile App</a></li>
          <li><a href='#footer' onClick={() => handleMenuClick("contact")} className={menu === "contact" ? "active" : ""}>Contact</a></li>
        </ul>

        <div className="navbar-right">
          {/* Search */}
          <div className="search-container">
            <FiSearch className="search-icon" />
            <input type="text" placeholder="Search dishes..." className="search-input" />
          </div>

          {/* Cart */}
          <div className="cart-icon-container styled-icon-container" onClick={handleCartClick}>
            <FiShoppingCart className="cart-icon" />
            {getTotalCartAmount() > 0 && <div className="cart-dot"></div>}
          </div>

          {/* Auth Section */}
          {!token ? (
            <button className="signin-btn" onClick={() => setShowLogin(true)}>Sign In</button>
          ) : (
            <div className='navbar-profile'>
              <div className="profile-icon-container styled-icon-container">
                <FiUser className="profile-icon" />
              </div>
              <div className="navbar-profile-dropdown">
                <div className="dropdown-item" onClick={() => navigate('/myorders')}>
                  <FiShoppingBag className="dropdown-icon" />
                  <span>Orders</span>
                </div>
                <hr className="dropdown-divider" />
                <div className="dropdown-item" onClick={() => navigate('/settings')}>
                  <FiSettings className="dropdown-icon" />
                  <span>Settings</span>
                </div>
                <hr className="dropdown-divider" />
                <div className="dropdown-item" onClick={logout}>
                  <FiLogOut className="dropdown-icon" />
                  <span>Logout</span>
                </div>
              </div>
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <div className="hamburger" onClick={toggleMenu}>
            {mobileMenuOpen ? <FaTimes /> : <FaBars />}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
