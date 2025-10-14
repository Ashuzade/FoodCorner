// admin/src/pages/Order/Orders.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import './Orders.css'; // You'll need to create/update this CSS file

const Orders = ({ url }) => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAllOrders = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      // Note: In a real admin panel, you'd send an admin token here
      const response = await axios.get(`${url}/api/order/admin/list`);
      if (response.data.success) {
        setOrders(response.data.data);
        console.log("Admin fetched orders:", response.data.data);
      } else {
        setError(response.data.message || "Failed to fetch orders.");
        toast.error(response.data.message || "Failed to fetch orders.");
      }
    } catch (err) {
      console.error("Error fetching all orders for admin:", err);
      setError("Could not fetch orders. Server error.");
      toast.error("Error fetching orders: " + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  }, [url]);

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      // In a real admin panel, you'd send an admin token here
      const response = await axios.post(`${url}/api/order/admin/status`, { orderId, status: newStatus });
      if (response.data.success) {
        toast.success(`Order ${orderId.substring(0, 8)} status updated to ${newStatus}`);
        // Update the state to reflect the change immediately
        setOrders(prevOrders =>
          prevOrders.map(order =>
            order._id === orderId ? { ...order, status: newStatus } : order
          )
        );
      } else {
        toast.error(response.data.message || "Failed to update status.");
      }
    } catch (err) {
      console.error("Error updating order status:", err);
      toast.error("Error updating status: " + (err.response?.data?.message || err.message));
    }
  };

  useEffect(() => {
    fetchAllOrders();
  }, [fetchAllOrders]); // Fetch orders when component mounts or dependencies change

  return (
    <div className='admin-orders-page'>
      <h2>All Orders</h2>
      {loading ? (
        <p className="loading-message">Loading orders...</p>
      ) : error ? (
        <p className="error-message">{error}</p>
      ) : orders.length === 0 ? (
        <p className="no-orders-message">No orders found.</p>
      ) : (
        <div className="orders-table-container">
          <table className="orders-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Items</th>
                <th>Amount</th>
                <th>Payment Status</th>
                <th>Delivery Address</th>
                <th>Order Date</th>
                <th>Current Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order._id}>
                  <td>#{order._id.substring(0, 8)}...</td>
                  <td>
                    <ul className="order-items-list">
                      {order.cartItems.map((item, idx) => (
                        <li key={idx}>
                          {item.name} x {item.quantity}
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td>₹{order.totalAmount}</td>
                  <td>
                    <span className={`payment-status-badge ${order.paymentStatus?.toLowerCase().replace(/[\s()]/g, '-') || 'unknown'}`}>
                      {order.paymentStatus}
                    </span>
                  </td>
                  <td>
                    <p>{order.shippingAddress?.street}, {order.shippingAddress?.city}</p>
                    <p>{order.shippingAddress?.state}, {order.shippingAddress?.zipcode}</p>
                    <p>{order.shippingAddress?.country}, Ph: {order.shippingAddress?.phone}</p>
                  </td>
                  <td>{new Date(order.orderDate).toLocaleDateString()}</td>
                  <td>
                    <span className={`delivery-status-badge ${order.status?.toLowerCase().replace(/[\s()]/g, '-') || 'pending'}`}>
                      {order.status}
                    </span>
                  </td>
                  <td>
                    <select
                      value={order.status}
                      onChange={(e) => handleStatusChange(order._id, e.target.value)}
                      className="status-dropdown"
                    >
                      <option value="Pending">Pending</option>
                      <option value="Food Processing">Food Processing</option>
                      <option value="Out for Delivery">Out for Delivery</option>
                      <option value="Delivered">Delivered</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default Orders;