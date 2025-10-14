import React, { useState, useEffect } from 'react';
import './List.css';
import axios from 'axios';
import { toast } from 'react-toastify';

const List = ({ url }) => {
    const [list, setList] = useState([]);

    const fetchList = React.useCallback(async () => {
        try {
            const response = await axios.get(`${url}/api/food/list`);
            if (response.data?.data) {
                setList(response.data.data);
            } else {
                toast.error(response.data?.message || "Error fetching list");
            }
        } catch {
            toast.error("Failed to fetch food list");
        }
    }, [url]);

    const removeFood = async (foodId) => {
        try {
            const response = await axios.delete(`${url}/api/food/remove/${foodId}`);
            if (response.data?.success) {
                toast.success(response.data.message || "Deleted");
                await fetchList(); // Refresh after deletion
            } else {
                toast.error(response.data?.message || "Delete failed");
            }
        } catch {
            toast.error("Failed to delete food item");
        }
    };

    useEffect(() => {
        fetchList();
    }, [fetchList]);

    return (
        <div className='list add flex-col'>
            <p>All Food List</p>
            <div className="list-table">
                <div className="list-table-format">
                    <b>Image</b>
                    <b>Name</b>
                    <b>Category</b>
                    <b>Price</b>
                    <b>Action</b>
                </div>
                {list.map((item, index) => (
                    <div key={index} className="list-table-format">
                        <img src={`${url}/images/${item.image}`} alt={item.name} />
                        <p>{item.name}</p>
                        <p>{item.category}</p>
                        <p>₹{item.price}</p>
                        <p onClick={() => removeFood(item._id)} className='cursor'>❌</p>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default List;
