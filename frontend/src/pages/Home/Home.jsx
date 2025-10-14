import React,{useState} from 'react'
import './Home.css'
import Header from '../../components/Header/Header'
import ExploreMenu from '../../components/ExploreMenu/ExploreMenu'
import FoodDisplay from '../../components/FoodDisplay/FoodDisplay'
import FoodItem from '../../components/FoodItem/FoodItem'
import AppDownload from '../../components/AppDownload/AppDownload'

const Home = () => {

  // eslint-disable-next-line no-undef
  const [category, setCategory] = useState("All");

  return (
    <div>
      <Header/>
      <ExploreMenu category={category} setCategory={setCategory}/>
      <FoodDisplay category={category}/>
      <FoodItem category={category}/>
      <AppDownload/>
    </div>
  )
}

export default Home;
