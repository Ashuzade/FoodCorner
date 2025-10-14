// frontend/src/pages/MyOrders/MyOrders.jsx
import React, { useContext, useEffect, useState, useCallback } from 'react';
import './MyOrders.css';
import { StoreContext } from '../../context/StoreContext';
import axios from 'axios';
import { assets } from '../../assets/assets';
import { FiPackage, FiClock, FiCheckCircle, FiTruck, FiXCircle, FiMapPin, FiDollarSign } from 'react-icons/fi';
import { BsArrowRepeat } from 'react-icons/bs';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';

const statusIcons = {
  pending: <FiClock className="status-icon" />,
  'food-processing': <FiPackage className="status-icon" />,
  'out-for-delivery': <FiTruck className="status-icon" />,
  delivered: <FiCheckCircle className="status-icon" />,
  cancelled: <FiXCircle className="status-icon" />,
  default: <FiPackage className="status-icon" />
};

const MyOrders = () => {
  const { url, token, food_list } = useContext(StoreContext);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const fetchOrders = useCallback(async () => {
    const controller = new AbortController();
    const signal = controller.signal;
    
    try {
      setRefreshing(true);
      setError('');
      const response = await axios.post(`${url}/api/order/myorders`, {}, { 
        headers: { token },
        signal
      });
      
      if (response.data.success) {
        setOrders(response.data.data);
      } else {
        setError(response.data.message || "Failed to fetch orders.");
      }
    } catch (err) {
      if (!axios.isCancel(err)) {
        console.error("Error fetching orders:", err);
        setError(err.response?.data?.message || "Could not fetch orders. Please try again later.");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }

    return () => controller.abort();
  }, [url, token]);

  useEffect(() => {
    if (token) {
      fetchOrders();
    } else {
      setError("Please login to view your orders.");
      setLoading(false);
    }
  }, [token, fetchOrders]);

  const getFoodItemDetails = (id) => {
    if (!Array.isArray(food_list)) {
      return null;
    }
    return food_list.find(food => food._id === id) || null;
  };

  const handleRefresh = () => {
    if (!refreshing) {
      fetchOrders();
    }
  };

  const formatDate = (dateString) => {
    const options = { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true
    };
    return new Date(dateString).toLocaleDateString('en-IN', options);
  };

  const getStatusIcon = (status) => {
    const normalizedStatus = status ? status.toLowerCase().replace(/[\s()]/g, '-') : 'pending';
    return statusIcons[normalizedStatus] || statusIcons.default;
  };

  return (
    <div className='my-orders-page'>
      <div className="page-header">
        <h2 className="page-title">My Orders</h2>
        <button 
          className="refresh-button"
          onClick={handleRefresh}
          disabled={refreshing}
          aria-label="Refresh orders"
        >
          <BsArrowRepeat className={`refresh-icon ${refreshing ? 'spin' : ''}`} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {loading ? (
        <div className="skeleton-container">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="order-card-skeleton">
              <Skeleton height={40} style={{ marginBottom: '20px' }} />
              <div className="skeleton-grid">
                <Skeleton count={3} height={80} style={{ marginBottom: '10px' }} />
                <Skeleton count={3} height={20} style={{ marginBottom: '5px' }} />
                <Skeleton count={4} height={15} />
              </div>
              <Skeleton height={40} width={150} style={{ float: 'right', marginTop: '20px' }} />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="status-message error">
          <div className="message-content">
            <FiXCircle className="message-icon" />
            <p>{error}</p>
            {error.includes("login") ? (
              <a href="/login" className="action-button">Login Now</a>
            ) : (
              <button onClick={fetchOrders} className="action-button">Retry</button>
            )}
          </div>
        </div>
      ) : orders.length === 0 ? (
        <div className="status-message info">
          <div className="message-content">
            <FiPackage className="message-icon" />
            <p>You haven't placed any orders yet.</p>
            <p className="sub-message">Start ordering delicious food from our menu!</p>
            <a href="/" className="action-button">Browse Menu</a>
          </div>
        </div>
      ) : (
        <div className="orders-list-container">
          {orders.map((order) => (
            <div key={order._id} className='order-card'>
              <div className="order-card-header">
                <div className="order-meta">
                  <div className="order-icon-container">
                    <FiPackage className="order-icon" />
                  </div>
                  <div className="order-id-date">
                    <h3>
                      Order <span>#{order._id?.substring(0, 8).toUpperCase()}</span>
                    </h3>
                    <p>
                      <FiClock className="meta-icon" />
                      <span>{formatDate(order.orderDate)}</span>
                    </p>
                  </div>
                </div>

                <div className="order-status-badges">
                  <div className={`status-badge payment-status ${order.paymentStatus?.toLowerCase().replace(/[\s()]/g, '-') || 'unknown'}`}>
                    <FiDollarSign className="badge-icon" />
                    <span>{order.paymentStatus || 'Unknown'}</span>
                  </div>
                  <div className={`status-badge delivery-status ${order.status ? order.status.toLowerCase().replace(/[\s()]/g, '-') : 'pending'}`}>
                    {getStatusIcon(order.status)}
                    <span>{order.status || 'Pending'}</span>
                  </div>
                </div>
              </div>

              <div className="order-card-body">
                <div className="order-items-section">
                  <h4>Order Items</h4>
                  <ul className="items-list">
                    {order.cartItems.map((item, index) => {
                      const foodDetail = getFoodItemDetails(item._id);
                      return (
                        <li key={index} className="order-item-row">
                          <div className="item-image-container">
                            {foodDetail?.image ? (
                              <img
                                src={`${url}/images/${foodDetail.image}`}
                                alt={foodDetail.name || 'Food Item'}
                                className="item-thumbnail"
                                onError={(e) => { e.target.onerror = null; e.target.src = assets.placeholder_image; }}
                              />
                            ) : (
                              <div className="item-thumbnail placeholder">
                                <FiPackage className="placeholder-icon" />
                              </div>
                            )}
                          </div>
                          <div className="item-info">
                            <p className="item-name">{foodDetail?.name || 'Unknown Item'}</p>
                            <p className="item-quantity">Quantity: {item.quantity}</p>
                          </div>
                          <p className="item-price">₹{(foodDetail?.price * item.quantity) || (item.price * item.quantity)}</p>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="order-summary-section">
                  <h4>Order Summary</h4>
                  <div className="summary-grid">
                    <div className="summary-row">
                      <span>Subtotal:</span>
                      <span>₹{order.totalAmount - (order.totalAmount > 0 ? 2 : 0)}</span>
                    </div>
                    <div className="summary-row">
                      <span>Delivery Fee:</span>
                      <span>₹{order.totalAmount > 0 ? 2 : 0}</span>
                    </div>
                    <div className="summary-row total">
                      <span>Total Paid:</span>
                      <span>₹{order.totalAmount}</span>
                    </div>
                  </div>
                </div>

                <div className="order-address-section">
                  <h4>
                    <FiMapPin className="section-icon" />
                    Delivery Address
                  </h4>
                  <div className="address-details">
                    <p>{order.shippingAddress?.street}</p>
                    <p>{order.shippingAddress?.city}, {order.shippingAddress?.state}</p>
                    <p>{order.shippingAddress?.zipcode}</p>
                    <p>{order.shippingAddress?.country}</p>
                    <p className="contact">Phone: {order.shippingAddress?.phone}</p>
                  </div>
                </div>
              </div>

              <div className="order-card-footer">
                <button className="track-order-button">
                  Track Order
                </button>
                <button className="reorder-button">
                  Reorder
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyOrders;