import React from "react";
import Button from "react-bootstrap/Button";
import "bootstrap/dist/css/bootstrap.min.css";
import ListProduct from "./component/products/ListProduct";
import Header from "./component/layout/Header";
import Login from "./component/auth/Login";
import Cart from "./component/products/Cart";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Home from "./component/layout/Home";

const App = () => {
  return (
    <>
      <BrowserRouter>
        <Header />
          <Routes>  
            <Route path="/" element={<Home />} />
            <Route path="/products" element={<ListProduct />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/login" element={<Login />} />
          </Routes>
        
      </BrowserRouter>
    </>
  );
};

export default App;
