import React from 'react';
import './Footer.css';
import { assets } from '../../assets/assets';

const Footer = () => {
  return (
    <footer className="footer" id="footer">
      <div className="footer-container">
        <div className="footer-brand">
          <img src={assets.logo} alt="FoodCorner Logo" className="logo" />
          <p>
            <strong>FoodCorner</strong> is a food delivery app that allows you to order food from your favorite restaurants and have it delivered to your doorstep.
          </p>
          <div className="social-icons">
            <a href="#"><img src={assets.facebook_icon} alt="Facebook" /></a>
            <a href="#"><img src={assets.twitter_icon} alt="Twitter" /></a>
            <a href="#"><img src={assets.linkedin_icon} alt="LinkedIn" /></a>
          </div>
        </div>

        <div className="footer-links">
          <h3>COMPANY</h3>
          <ul>
            <li><a href="#">Home</a></li>
            <li><a href="#">About us</a></li>
            <li><a href="#">Delivery</a></li>
            <li><a href="#">Privacy Policy</a></li>
          </ul>
        </div>

        <div className="footer-contact">
          <h3>GET IN TOUCH</h3>
          <p>📞 +712-223-455-34</p>
          <p>✉️ <a href="mailto:contact@foodcorner.com">contact@foodcorner.com</a></p>
        </div>
      </div>

      <hr />
      <div className="footer-bottom">
        <p>© 2025 <strong>FoodCorner</strong>. All rights reserved.</p>
      </div>
    </footer>
  );
};

export default Footer;
