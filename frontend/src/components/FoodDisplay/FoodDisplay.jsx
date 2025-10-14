import React, { useContext, useState } from 'react';
import './FoodDisplay.css';
import { StoreContext } from '../../context/StoreContext';
import FoodItem from '../FoodItem/FoodItem';

const FoodDisplay = () => {
    const { food_list } = useContext(StoreContext);
    const [selectedCategory, setSelectedCategory] = useState('All');

    const categories = ['All', ...new Set(food_list.map(item => item.category))];

    const filteredFoodList =
        selectedCategory === 'All'
            ? food_list
            : food_list.filter(item => item.category === selectedCategory);

    return (
        <div className='food-display' id='food-display'>
            <h2>Top Dishes Near You</h2>

            <div className="category-buttons">
                {categories.map((category, index) => (
                    <button
                        key={index}
                        className={`category-button ${selectedCategory === category ? 'active' : ''}`}
                        onClick={() => setSelectedCategory(category)}
                    >
                        {category}
                    </button>
                ))}
            </div>

            <div className="food-display-list">
                {filteredFoodList.map((item, index) => (
                    <FoodItem
                        key={index}
                        id={item._id || item.id}  // use your actual ID field
                        name={item.name}
                        price={item.price}
                        description={item.description}
                        image={`http://localhost:4000/images/${item.image}`}  // <-- updated here
                        category={item.category}
                    />
                ))}
            </div>
        </div>
    );
};

export default FoodDisplay;
